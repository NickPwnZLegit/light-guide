import { authorize, usage, balance } from '../../lib/guide.js';
const API_BASE = "https://chat-api.mainnet.lightchain.ai/v1";

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Method not allowed." });
  }

  const admin = authorize(req,res);
  if (!admin) return;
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
          ? "The configured Lightchain Mainnet API key was rejected. Check the server configuration."
          : "Lightchain model discovery is temporarily unavailable.",
        providerCode: payload?.error?.code || undefined,
        providerMessage: typeof payload?.error?.message === "string" ? payload.error.message.slice(0, 240) : undefined,
      });
    }
    const [lcai,quota] = await Promise.all([balance(admin.address).catch(()=>null), usage(admin.id)]);
    return res.status(200).json({ data: (payload.data || []).map(({id})=>({id})), lcai, quota });
  } catch {
    return res.status(502).json({ error: "Could not reach the Lightchain Mainnet API." });
  }
}

