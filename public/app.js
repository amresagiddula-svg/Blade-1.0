const form = document.querySelector("#chatForm");
const input = document.querySelector("#message");
const conversation = document.querySelector("#conversation");
const welcome = document.querySelector("#welcome");
const history = document.querySelector("#history");
const voicePanel = document.querySelector("#voicePanel");
const sidebar = document.querySelector(".sidebar");
const menuToggle = document.querySelector("#menuToggle");
const backdrop = document.querySelector("#sidebarBackdrop");
const modelSelect = document.querySelector("#modelSelect");
let messages = [];
let busy = false;

async function loadModels() {
  if (!modelSelect) return;
  try {
    const response = await fetch("/api/models");
    if (!response.ok) return;
    const data = await response.json();
    if (!Array.isArray(data.models) || data.models.length === 0) return;
    modelSelect.replaceChildren();
    for (const model of data.models) {
      const option = document.createElement("option");
      option.value = model.id;
      option.textContent = model.name;
      modelSelect.append(option);
    }
    modelSelect.value = data.defaultModel || data.models[0].id;
  } catch {
    // Keep the built-in options if the model list endpoint is unavailable.
  }
}

loadModels();

function addMessage(text, kind) {
  const item = document.createElement("div");
  item.className = `message ${kind}`;
  item.textContent = text;
  conversation.append(item);
  conversation.scrollTop = conversation.scrollHeight;
  return item;
}

function addAssistantMessage(text, { loading = false, sources = [] } = {}) {
  const row = document.createElement("div");
  row.className = "assistant-row";
  const avatar = document.createElement("div");
  avatar.className = "assistant-avatar" + (loading ? " is-thinking" : "");
  avatar.setAttribute("aria-label", "BLADE");
  avatar.innerHTML = '<span></span>';
  const body = document.createElement("div");
  body.className = "assistant-body";
  const label = document.createElement("div");
  label.className = "assistant-name";
  label.textContent = "BLADE";
  const item = document.createElement("div");
  item.className = "message assistant-message" + (loading ? " loading" : "");
  item.textContent = text;
  body.append(label, item);
  const validSources = sources.filter(source => {
    try { return source?.uri && ["http:", "https:"].includes(new URL(source.uri).protocol); }
    catch { return false; }
  });
  if (validSources.length) {
    const section = document.createElement("div");
    section.className = "sources-section";
    const heading = document.createElement("div");
    heading.className = "sources-heading";
    const google = document.createElement("span");
    google.className = "google-g";
    google.textContent = "G";
    const caption = document.createElement("span");
    caption.textContent = "Источники · Google Search";
    heading.append(google, caption);
    const list = document.createElement("div");
    list.className = "source-list";
    for (const source of validSources) {
      const site = new URL(source.uri);
      const link = document.createElement("a");
      link.className = "source-chip";
      link.href = source.uri;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      const favicon = document.createElement("img");
      favicon.className = "source-favicon";
      favicon.alt = "";
      favicon.width = 16;
      favicon.height = 16;
      favicon.loading = "lazy";
      favicon.referrerPolicy = "no-referrer";
      favicon.src = `https://www.google.com/s2/favicons?domain=${encodeURIComponent(site.hostname)}&sz=32`;
      favicon.onerror = () => { favicon.hidden = true; };
      const title = document.createElement("span");
      title.className = "source-label";
      title.textContent = source.title || site.hostname;
      const domain = document.createElement("small");
      domain.className = "source-domain";
      domain.textContent = site.hostname.replace(/^www\\./, "");
      link.append(favicon, title, domain);
      list.append(link);
    }
    section.append(heading, list);
    body.append(section);
  }
  row.append(avatar, body);
  conversation.append(row);
  conversation.scrollTop = conversation.scrollHeight;
  return { row, item, avatar };
}

async function submitMessage(text) {
  const value = (text || input.value).trim();
  if (!value || busy) return;
  welcome?.remove();
  messages.push({ role: "user", text: value });
  addMessage(value, "user");
  input.value = "";
  input.style.height = "34px";
  const empty = history.querySelector(".history-empty");
  if (empty) empty.remove();
  const entry = document.createElement("div");
  entry.textContent = value.length > 28 ? value.slice(0, 28) + "…" : value;
  entry.style.cssText = "padding:9px 8px;border-radius:8px;color:#bcb4cc;font-size:12px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis";
  history.prepend(entry);

  busy = true;
  const send = form.querySelector(".send");
  send.disabled = true;
  const waiting = addAssistantMessage("Формирую ответ…", { loading: true });
  try {
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages, model: modelSelect?.value || "gemini-3.8-flash" })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Ошибка запроса.");
    if (typeof data.reply !== "string" || !data.reply.trim()) throw new Error("BLADE получил пустой ответ. Попробуй ещё раз.");
    messages.push({ role: "assistant", text: data.reply });
    addAssistantMessage(data.reply, { sources: data.sources || [] });
    waiting.row.remove();
  } catch (error) {
    waiting.item.classList.remove("loading");
    waiting.avatar.classList.remove("is-thinking");
    waiting.item.textContent = error.message || "Не удалось связаться с BLADE.";
  } finally {
    busy = false;
    send.disabled = false;
    input.focus();
  }
}

form.addEventListener("submit", event => {
  event.preventDefault();
  submitMessage();
});
input.addEventListener("input", () => {
  input.style.height = "auto";
  input.style.height = Math.min(input.scrollHeight, 150) + "px";
});
document.querySelector("#newChat").addEventListener("click", () => location.reload());
menuToggle?.addEventListener("click", () => { const open = sidebar.classList.toggle("open"); menuToggle.setAttribute("aria-expanded", String(open)); if (backdrop) backdrop.hidden = !open; });
backdrop?.addEventListener("click", () => { sidebar.classList.remove("open"); backdrop.hidden = true; menuToggle?.setAttribute("aria-expanded", "false"); });
document.querySelectorAll("[data-prompt]").forEach(button => {
  button.addEventListener("click", () => submitMessage(button.dataset.prompt));
});
document.querySelector("#voiceButton").addEventListener("click", () => {
  voicePanel.hidden = false;
});
document.querySelector("#closeVoice").addEventListener("click", () => {
  voicePanel.hidden = true;
});
