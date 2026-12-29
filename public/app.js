const form = document.querySelector("#chatForm");
const input = document.querySelector("#message");
const conversation = document.querySelector("#conversation");
const welcome = document.querySelector("#welcome");
const history = document.querySelector("#history");

function addMessage(text, kind) {
  const item = document.createElement("div");
  item.className = `message ${kind}`;
  item.textContent = text;
  conversation.append(item);
  conversation.scrollTop = conversation.scrollHeight;
}

function submitMessage(text) {
  const value = (text || input.value).trim();
  if (!value) return;
  welcome?.remove();
  addMessage(value, "user");
  addMessage("Интерфейс BLADE запущен. Подключение Gemini API будет следующим этапом.", "notice");
  const empty = history.querySelector(".history-empty");
  if (empty) empty.remove();
  const entry = document.createElement("div");
  entry.className = "history-entry";
  entry.textContent = value.length > 28 ? value.slice(0, 28) + "…" : value;
  entry.style.cssText = "padding:9px 8px;border-radius:8px;color:#bcb4cc;font-size:12px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis";
  history.prepend(entry);
  input.value = "";
  input.style.height = "34px";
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
