const KEYS = {
  groq: import.meta.env.VITE_GROQ_API_KEY,
  openrouter: import.meta.env.VITE_OPENROUTER_API_KEY,
};

async function callOpenAICompatible({
  url,
  apiKey,
  model,
  messages,
  jsonMode = false,
  extraHeaders = {},
  timeoutMs = 16000,
}) {
  const body = {
    model,
    messages,
    temperature: jsonMode ? 0.35 : 0.65,
    max_tokens: jsonMode ? 4800 : 2048,
  };
  if (jsonMode) {
    body.response_format = { type: "json_object" };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const resp = await fetch(url, {
      method: "POST",
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
        ...extraHeaders,
      },
      body: JSON.stringify(body),
    });

    if (!resp.ok) {
      const errText = await resp.text().catch(() => "");
      throw new Error(`HTTP ${resp.status} ${errText.slice(0, 100)}`);
    }
    const data = await resp.json();
    const content = data?.choices?.[0]?.message?.content;
    if (!content) throw new Error("Empty completion");
    return content;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Verified High-Speed Multi-Provider AI Router:
 * - Text / JSON Planning: Fast Groq models first (Llama 3.3 70B -> Llama 4 Scout -> GPT-OSS-120B) -> OpenRouter (GPT-4o-mini)
 * - Multimodal Image Vision: OpenRouter (GPT-4o-mini -> openrouter/auto) -> Groq Llama 4 Scout Vision
 */
export async function invokeMultiProviderAI({
  messages,
  systemInstruction = "",
  jsonMode = false,
  hasImage = false,
}) {
  const fullMessages = systemInstruction
    ? [{ role: "system", content: systemInstruction }, ...messages]
    : messages;

  const openRouterHeaders = {
    "HTTP-Referer": typeof window !== "undefined" ? window.location.origin : "http://localhost:5173",
    "X-Title": "TripGo Travel Companion",
  };

  const providers = hasImage
    ? [
        KEYS.openrouter && {
          name: "OpenRouter Vision (GPT-4o-mini)",
          run: () =>
            callOpenAICompatible({
              url: "https://openrouter.ai/api/v1/chat/completions",
              apiKey: KEYS.openrouter,
              model: "openai/gpt-4o-mini",
              messages: fullMessages,
              extraHeaders: openRouterHeaders,
              timeoutMs: 22000,
            }),
        },
        KEYS.groq && {
          name: "Groq Vision (Llama 4 Scout)",
          run: () =>
            callOpenAICompatible({
              url: "https://api.groq.com/openai/v1/chat/completions",
              apiKey: KEYS.groq,
              model: "meta-llama/llama-4-scout-17b-16e-instruct",
              messages: fullMessages,
              timeoutMs: 20000,
            }),
        },
        KEYS.openrouter && {
          name: "OpenRouter Auto Vision",
          run: () =>
            callOpenAICompatible({
              url: "https://openrouter.ai/api/v1/chat/completions",
              apiKey: KEYS.openrouter,
              model: "openrouter/auto",
              messages: fullMessages,
              extraHeaders: openRouterHeaders,
              timeoutMs: 22000,
            }),
        },
      ].filter(Boolean)
    : [
        KEYS.groq && {
          name: "Groq Fast (Llama 3.3 70B)",
          run: () =>
            callOpenAICompatible({
              url: "https://api.groq.com/openai/v1/chat/completions",
              apiKey: KEYS.groq,
              model: "llama-3.3-70b-versatile",
              messages: fullMessages,
              jsonMode,
              timeoutMs: 14000,
            }),
        },
        KEYS.groq && {
          name: "Groq (Llama 4 Scout)",
          run: () =>
            callOpenAICompatible({
              url: "https://api.groq.com/openai/v1/chat/completions",
              apiKey: KEYS.groq,
              model: "meta-llama/llama-4-scout-17b-16e-instruct",
              messages: fullMessages,
              jsonMode,
              timeoutMs: 14000,
            }),
        },
        KEYS.openrouter && {
          name: "OpenRouter (GPT-4o-mini)",
          run: () =>
            callOpenAICompatible({
              url: "https://openrouter.ai/api/v1/chat/completions",
              apiKey: KEYS.openrouter,
              model: "openai/gpt-4o-mini",
              messages: fullMessages,
              jsonMode,
              extraHeaders: openRouterHeaders,
              timeoutMs: 18000,
            }),
        },
        KEYS.groq && {
          name: "Groq (GPT-OSS-120B)",
          run: () =>
            callOpenAICompatible({
              url: "https://api.groq.com/openai/v1/chat/completions",
              apiKey: KEYS.groq,
              model: "openai/gpt-oss-120b",
              messages: fullMessages,
              jsonMode,
              timeoutMs: 20000,
            }),
        },
      ].filter(Boolean);

  for (const p of providers) {
    try {
      const text = await p.run();
      if (text) {
        return { text, provider: p.name };
      }
    } catch (err) {
      console.warn(`AI provider ${p.name} skipped:`, err?.message || err);
    }
  }

  throw new Error("All live AI providers failed. Check network or API keys in .env.local.");
}
