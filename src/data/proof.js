// Only public job identifiers, no sessions, request headers or wallet data.
export function jobProof(payload,requestedModel) {
  const {job_id,tx_hash}=payload?.lightchain || {};
  const job=(typeof job_id==='string'||Number.isSafeInteger(job_id)) && /^[a-zA-Z0-9_-]{1,160}$/.test(String(job_id)) ? String(job_id) : null;
  const tx=typeof tx_hash==='string' && /^0x[a-fA-F0-9]{64}$/.test(tx_hash) ? tx_hash : null;
  if (!job && !tx) return null;
  return {model:typeof payload.model==='string' && payload.model.trim()?payload.model:requestedModel,
    job_id:job,tx_hash:tx,network:'Lightchain Mainnet',chain_id:9200};
}
