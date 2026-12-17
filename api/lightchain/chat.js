const API_BASE = "https://chat-api.mainnet.lightchain.ai/v1";
const MAX_MESSAGES = 12;
const MAX_MESSAGE_CHARS = 8000;
const MAX_TOTAL_CHARS = 24000;

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed." });
  }

  const apiKey = process.env.LIGHTCHAIN_API_KEY;
  if (!apiKey) return res.status(503).json({ error: "Lightchain AI is not configured yet." });

  try {
    const { model, messages, conversation_id } = req.body || {};
    if (typeof model !== "string" || !model.trim() || !Array.isArray(messages) || messages.length < 1 || messages.length > MAX_MESSAGES) {
      return res.status(400).json({ error: "Choose an available model and provide a short conversation." });
    }

    let totalChars = 0;
    const safeMessages = [];
    for (const message of messages) {
      if (!message || !["system", "developer", "user", "assistant"].includes(message.role) || typeof message.content !== "string") {
        return res.status(400).json({ error: "Messages must contain supported text roles and string content." });
      }
      if (message.content.length > MAX_MESSAGE_CHARS) {
        return res.status(400).json({ error: "One message is too long. Please shorten it." });
      }
      totalChars += message.content.length;
      safeMessages.push({ role: message.role, content: message.content });
    }
    if (totalChars > MAX_TOTAL_CHARS || safeMessages[safeMessages.length - 1]?.role !== "user") {
      return res.status(400).json({ error: "Conversation is too long or does not end with a user message." });
    }

    // Only use model IDs returned by the provider's authenticated model list.
    const modelResponse = await fetch(`${API_BASE}/models`, {
      headers: { Authorization: `Bearer ${apiKey}` },
      signal: AbortSignal.timeout(15000),
    });
    if (!modelResponse.ok) {
      return res.status(modelResponse.status === 401 ? 503 : 502).json({
        error: modelResponse.status === 401 ? "The configured Lightchain Mainnet API key was rejected." : "Could not verify available Lightchain models.",
      });
    }
    const modelPayload = await modelResponse.json();
    const available = Array.isArray(modelPayload.data) ? modelPayload.data : [];
    if (!available.some((item) => item.id === model)) {
      return res.status(400).json({ error: "That model is not currently available for this API key. Refresh the model list." });
    }

    const response = await fetch(`${API_BASE}/chat/completions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ model, messages: safeMessages, ...(typeof conversation_id === "string" && conversation_id.length <= 64 ? { conversation_id } : {}) }),
      signal: AbortSignal.timeout(120000),
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      const status = [400, 401, 402, 404, 429, 503].includes(response.status) ? response.status : 502;
      const providerMessage = payload?.error?.message;
      return res.status(status).json({
        error: status === 402
          ? "The program-sponsored LCAI spending cap or available balance may have been reached. Contact the incentive program team to verify it."
          : status === 429
            ? "The Lightchain API rate limit was reached. Please wait and try again."
            : status === 404
              ? "The selected model is no longer available. Refresh the model list."
              : status === 401
                ? "The configured Lightchain Mainnet API key was rejected."
                : "The Lightchain request could not be completed.",
        providerCode: payload?.error?.code || undefined,
        providerMessage: typeof providerMessage === "string" ? providerMessage.slice(0, 240) : undefined,
        retryAfter: response.headers.get("retry-after") || undefined,
      });
    }

    const answer = payload?.choices?.[0]?.message?.content;
    if (typeof answer !== "string") return res.status(502).json({ error: "The provider returned an unexpected response." });
    return res.status(200).json({
      answer,
      lightchain: payload.lightchain || null,
    });
  } catch (error) {
    const timedOut = error?.name === "TimeoutError";
    return res.status(timedOut ? 504 : 502).json({
      error: timedOut ? "The Lightchain request timed out. Please try again." : "Could not reach the Lightchain Mainnet API.",
    });
  }
}
