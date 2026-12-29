// Server-side Gemini model registry for BLADE.
// Never expose API keys to browser code.

export const GEMINI_MODELS = Object.freeze([
  {
    id: "gemini-3.8-flash",
    name: "Gemini 3.8 Flash",
    description: "Main model for everyday chat",
  },
  {
    id: "gemini-3.5-flash-lite",
    name: "Gemini 3.5 Flash-Lite",
    description: "Lightweight fallback model",
  },
]);

export const DEFAULT_MODEL =
  process.env.GEMINI_DEFAULT_MODEL || "gemini-3.8-flash";

export function getGeminiModel(modelId) {
  return GEMINI_MODELS.find((model) => model.id === modelId) ?? null;
}

export function isAllowedGeminiModel(modelId) {
  return GEMINI_MODELS.some((model) => model.id === modelId);
}
