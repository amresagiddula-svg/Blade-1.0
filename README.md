# BLADE

## Gemini model configuration

The server-side model registry is in `src/config/models.js`:

- `gemini-3.8-flash` — default chat model.
- `gemini-3.5-flash-lite` — lightweight fallback model.

Model availability and quotas depend on the Gemini API project. Check the current model list in Google AI Studio before production use.

## API keys

Add `GEMINI_API_KEY_1` through `GEMINI_API_KEY_6` and `GEMINI_DEFAULT_MODEL` in your hosting provider's Environment settings. Never put real API keys in GitHub, frontend code, screenshots, or chat messages.

`.env.example` contains variable names only. The backend chat endpoint and safe key rotation are the next implementation steps.
