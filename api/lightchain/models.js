const API_BASE = "https://chat-api.testnet.lightchain.ai/v1";

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Method not allowed." });
  }

  const apiKey = process.env.LIGHTCHAIN_API_KEY;
  if (!apiKey) return res.status(503).json({ error: "Lightchain AI is not configured yet." });

  try {
    const response = await fetch(`${API_BASE}/models`, {
      headers: { Authorization: `Bearer ${apiKey}` },
      signal: AbortSignal.timeout(15000),
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      return res.status(response.status === 401 ? 503 : response.status).json({
        error: response.status === 401
          ? "The configured Lightchain API key was rejected. Check the server configuration."
          : "Lightchain model discovery is temporarily unavailable.",
      });
    }
    return res.status(200).json({ data: payload.data || [] });
  } catch {
    return res.status(502).json({ error: "Could not reach the Lightchain Testnet API." });
  }
}
