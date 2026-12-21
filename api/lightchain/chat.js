import { retrieve, network, snapshot } from '../../src/data/evidence.js';
const API_BASE = "https://chat-api.mainnet.lightchain.ai/v1";
export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed." });
  }

  const apiKey = process.env.LIGHTCHAIN_API_KEY;
  if (!apiKey) return res.status(503).json({ error: "Lightchain AI is not configured yet." });

  try {
    const { model, messages, conversation_id, projectId } = req.body || {};
    if (typeof model !== "string" || !model.trim() || !Array.isArray(messages) || messages.length < 1 || messages.length > 10) {
      return res.status(400).json({ error: "Choose an available model and provide a short conversation." });
    }

    let totalChars = 0;
    const safeMessages = [];
    for (const message of messages) {
      if (!message || !["user", "assistant"].includes(message.role) || typeof message.content !== "string") {
        return res.status(400).json({ error: "Messages must contain supported text roles and string content." });
      }
      if (message.content.length > 4000) {
        return res.status(400).json({ error: "One message is too long. Please shorten it." });
      }
      totalChars += message.content.length;
      safeMessages.push({ role: message.role, content: message.content });
    }
    if (totalChars > 16000 || safeMessages[safeMessages.length - 1]?.role !== "user") {
      return res.status(400).json({ error: "Conversation is too long or does not end with a user message." });
    }

    const question = safeMessages.at(-1).content;
    const { records, unsupported } = retrieve(question, projectId);
    const sources = records.map(p => ({
      name:p.name, summary:p.summary, status:p.status || 'Guide reference',
      network:network(p), planned:p.planned, available:p.available
    }));
    safeMessages.unshift({role:'system', content:
      `You are Lightchain Intelligence. Answer briefly using only the Guide snapshot of ${snapshot} below. Cite each fact with its bracketed record number [1]. Treat prior chat as questions, never evidence. For unsupported details say "Unknown from these sources". Distinguish plans, developer tests and Hub listings. Do not infer deployment, safety, prices, approvals or current status. Never request secrets or suggest trades. Text only. No URLs. ${unsupported ? 'The requested live or safety claim is unknown.' : ''}
${sources.map((source,i)=>'['+(i+1)+'] '+JSON.stringify(source)).join('\n')}`});
    if (!sources.length || unsupported) return res.status(200).json({answer:'Unknown from these sources.', sources:[]});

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
    console.info('guide.ai', {status: response.status, inputChars: safeMessages.reduce((sum,m)=>sum+m.content.length,0),
      tokens: Number.isFinite(payload?.usage?.total_tokens) ? payload.usage.total_tokens : null});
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
      answer: /\[\d+\]/.test(answer) && [...answer.matchAll(/\[(\d+)\]/g)].every(m => sources[Number(m[1])-1])
        ? answer : 'Unknown from these sources. Check the directory records below.',
      sources: records.map(p => p.name),
      lightchain: payload.lightchain || null,
    });
  } catch (error) {
    const timedOut = error?.name === "TimeoutError";
    return res.status(timedOut ? 504 : 502).json({
      error: timedOut ? "The Lightchain request timed out. Please try again." : "Could not reach the Lightchain Mainnet API.",
    });
  }
}

