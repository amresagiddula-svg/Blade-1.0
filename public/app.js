const form = document.querySelector("#chatForm");
const input = document.querySelector("#message");
const conversation = document.querySelector("#conversation");
const welcome = document.querySelector("#welcome");
const history = document.querySelector("#history");
const voicePanel = document.querySelector("#voicePanel");
const sidebar = document.querySelector(".sidebar");
const menuToggle = document.querySelector("#menuToggle");
const backdrop = document.querySelector("#sidebarBackdrop");
let messages = [];
let busy = false;

function addMessage(text, kind, sources = []) {
  const item = document.createElement("div");
  item.className = `message ${kind}`;
  item.textContent = text;
  if (sources.length) {
    const list = document.createElement("div");
    list.className = "source-list";
    for (const source of sources) {
      if (!source?.uri || !/^https?:\/\//i.test(source.uri)) continue;
      const link = document.createElement("a");
      link.className = "source-chip";
      link.href = source.uri;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      const site = new URL(source.uri);
      const favicon = document.createElement("img");
      favicon.className = "source-favicon";
      favicon.alt = "";
      favicon.width = 16;
      favicon.height = 16;
      favicon.loading = "lazy";
      favicon.referrerPolicy = "no-referrer";
      favicon.src = `https://www.google.com/s2/favicons?domain=${encodeURIComponent(site.hostname)}&sz=32`;
      favicon.onerror = () => { favicon.hidden = true; };
      const label = document.createElement("span");
      label.className = "source-label";
      label.textContent = source.title || site.hostname;
      const domain = document.createElement("small");
      domain.className = "source-domain";
      domain.textContent = site.hostname.replace(/^www\\./, "");
      link.append(favicon, label, domain);
      list.append(link);
    }
    if (list.childElementCount) item.append(list);
  }
  conversation.append(item);
  conversation.scrollTop = conversation.scrollHeight;
  return item;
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
  const waiting = addMessage("BLADE формирует ответ…", "notice");
  waiting.classList.add("loading");
  try {
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages })
    });
    const data = await response.json();
    waiting.remove();
    if (!response.ok) throw new Error(data.error || "Ошибка запроса.");
    messages.push({ role: "assistant", text: data.reply });
    addMessage(data.reply, "notice", data.sources || []);
  } catch (error) {
    waiting.classList.remove("loading");
    waiting.textContent = error.message || "Не удалось связаться с BLADE.";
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
