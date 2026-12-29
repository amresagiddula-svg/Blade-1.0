// Central model catalogue for BLADE.
// API keys must stay on the server and must never be committed to GitHub.

export const GEMINI_MODELS = [
  {
    id: "gemini-4-hydrogen",
    name: "Gemini 4 Hydrogen",
    description: "Fast everyday chat",
    tier: "standard",
  },
  {
    id: "gemini-4-neon",
    name: "Gemini 4 Neon",
    description: "Advanced reasoning",
    tier: "frontier",
  },
  {
    id: "gemini-4-carbon",
    name: "Gemini 4 Carbon",
    description: "Deep reasoning and complex tasks",
    tier: "frontier",
  },
  {
    id: "gemini-3.8-flash",
    name: "Gemini 3.8 Flash",
    description: "Fallback model",
    tier: "standard",
  },
  {
    id: "gemini-3.5-flash-lite",
    name: "Gemini 3.5 Flash-Lite",
    description: "Lightweight fallback",
    tier: "standard",
  },
];

export const DEFAULT_MODEL =
  process.env.GEMINI_DEFAULT_MODEL || "gemini-4-hydrogen";

export function getModelById(modelId) {
  return GEMINI_MODELS.find((model) => model.id === modelId) ?? null;
}

export function isSupportedModel(modelId) {
  return GEMINI_MODELS.some((model) => model.id === modelId);
}
