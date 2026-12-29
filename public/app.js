const form = document.querySelector("#chatForm");
const input = document.querySelector("#message");
const conversation = document.querySelector("#conversation");
const welcome = document.querySelector("#welcome");
const history = document.querySelector("#history");
const voicePanel = document.querySelector("#voicePanel");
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
      link.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.8"></circle><path d="m16 16 5 5"></path></svg>';
      link.append(document.createTextNode(source.title || "Источник"));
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
document.querySelectorAll("[data-prompt]").forEach(button => {
  button.addEventListener("click", () => submitMessage(button.dataset.prompt));
});
document.querySelector("#voiceButton").addEventListener("click", () => {
  voicePanel.hidden = false;
});
document.querySelector("#closeVoice").addEventListener("click", () => {
  voicePanel.hidden = true;
});
