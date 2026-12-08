const getAiProviderConfig = () => {
  const apiKey = process.env.AI_PROVIDER_API_KEY || process.env.OPENAI_API_KEY || "";
  const apiUrl = process.env.AI_PROVIDER_API_URL || "https://api.openai.com/v1/chat/completions";
  const model = process.env.AI_PROVIDER_MODEL || "gpt-4o-mini";
  const providerName = process.env.AI_PROVIDER_NAME || (apiKey ? "External AI Provider" : "StockGo Smart Rules");
  return { apiKey, apiUrl, model, providerName, configured: Boolean(apiKey) };
};

const getAiProviderStatus = () => {
  const config = getAiProviderConfig();
  return {
    providerName: config.providerName,
    configured: config.configured,
    model: config.configured ? config.model : "stockgo-smart-rules",
    mode: config.configured ? "external_ai_api" : "smart_rules_fallback",
    note: config.configured
      ? "AI provider API backend env se connected hai."
      : "AI provider key env mein nahi hai, is liye StockGo smart rules se advice de raha hai.",
  };
};

const askAiProvider = async ({ systemPrompt, userPrompt, fallbackText }) => {
  const config = getAiProviderConfig();
  if (!config.configured || typeof fetch !== "function") {
    return { text: fallbackText, provider: getAiProviderStatus(), usedExternalAi: false };
  }
  try {
    const response = await fetch(config.apiUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${config.apiKey}`,
      },
      body: JSON.stringify({
        model: config.model,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
        temperature: 0.35,
      }),
    });
    const data = await response.json().catch(() => ({}));
    const text = data?.choices?.[0]?.message?.content || data?.output_text || "";
    if (!response.ok || !text) throw new Error(data?.error?.message || "AI provider response empty");
    return { text, provider: getAiProviderStatus(), usedExternalAi: true };
  } catch (error) {
    return { text: fallbackText, provider: getAiProviderStatus(), usedExternalAi: false, providerError: error.message };
  }
};

module.exports = { askAiProvider, getAiProviderStatus };
