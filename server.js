import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { BLADE_IDENTITY } from "./src/config/identity.js";
import { DEFAULT_MODEL, GEMINI_MODELS, isAllowedGeminiModel } from "./src/config/models.js";

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

app.disable("x-powered-by");
app.use(express.json({ limit: "1mb" }));

app.get("/healthz", (_req, res) => {
  res.status(200).json({ status: "ok", app: "BLADE" });
});

const FALLBACK_MODEL = isAllowedGeminiModel(DEFAULT_MODEL)
  ? DEFAULT_MODEL
  : "gemini-3.8-flash";

app.get("/api/models", (_req, res) => {
  res.json({ models: GEMINI_MODELS, defaultModel: FALLBACK_MODEL });
});

app.post("/api/chat", async (req, res) => {
  const messages = req.body?.messages;
  if (!Array.isArray(messages) || messages.length === 0) {
    return res.status(400).json({ error: "Добавь сообщение для BLADE." });
  }

  const keys = [
    process.env.GEMINI_API_KEY_1,
    process.env.GEMINI_API_KEY_2,
    process.env.GEMINI_API_KEY_3,
    process.env.GEMINI_API_KEY_4,
    process.env.GEMINI_API_KEY_5,
    process.env.GEMINI_API_KEY_6,
    process.env.GEMINI_API_KEY
  ].filter(Boolean);

  if (keys.length === 0) {
    return res.status(503).json({ error: "Gemini API key не настроен в Render Environment." });
  }

  const requestedModel = req.body?.model;
  if (requestedModel && !isAllowedGeminiModel(requestedModel)) {
    return res.status(400).json({ error: "Выбрана неизвестная модель Gemini." });
  }
  const model = requestedModel || FALLBACK_MODEL;
  const contents = messages.slice(-20).map((message) => ({
    role: message.role === "assistant" ? "model" : "user",
    parts: [{ text: String(message.text || "").slice(0, 12000) }]
  })).filter((message) => message.parts[0].text.trim());

  if (contents.length === 0) {
    return res.status(400).json({ error: "Сообщение пустое." });
  }

  // Round-robin: use exactly one configured key per request.
  const keyIndex = app.locals.geminiKeyIndex || 0;
  const key = keys[keyIndex % keys.length];
  app.locals.geminiKeyIndex = (keyIndex + 1) % keys.length;

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": key
        },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: BLADE_IDENTITY }] },
          contents,
          tools: [{ google_search: {} }],
          generationConfig: { maxOutputTokens: 2048 }
        }),
        signal: AbortSignal.timeout(45000)
      }
    );

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const detail = data.error?.message || `Gemini API error ${response.status}`;
      console.error(`Gemini key slot ${keyIndex % keys.length + 1} failed (${response.status}):`, detail);
      return res.status(502).json({ error: detail });
    }

    const answer = data.candidates?.[0]?.content?.parts
      ?.map((part) => part.text || "")
      .join("").trim();
    if (!answer) return res.status(502).json({ error: "Gemini вернул пустой ответ. Попробуй ещё раз." });
    const chunks = data.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
    const sources = chunks.map((chunk) => chunk.web).filter((web) => web?.uri).map((web) => ({
      title: String(web.title || "Источник").slice(0, 160),
      uri: web.uri
    }));
    return res.json({ reply: answer, model, sources });
  } catch (error) {
    const detail = error.name === "TimeoutError" ? "Превышено время ожидания Gemini." : error.message;
    console.error(`Gemini key slot ${keyIndex % keys.length + 1} request failed:`, detail);
    return res.status(502).json({ error: detail });
  }

});

app.use(express.static(path.join(__dirname, "public")));

app.get("*path", (_req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`BLADE server listening on port ${PORT}`);
});
