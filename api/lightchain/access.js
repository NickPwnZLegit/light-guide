import { login } from '../../lib/guide.js';

export default async function handler(req,res) {
  res.setHeader('Cache-Control','no-store');
  if (req.method!=='POST') return res.status(405).end();
  try {
    const result = await login(req);
    if (result) return res.status(200).json(result);
  } catch {}
  return res.status(403).json({error:'Admin access unavailable. Check the approved wallet and Guide URL, then try again.'});
}
