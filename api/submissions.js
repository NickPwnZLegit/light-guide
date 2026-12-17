import { get, list, put } from '@vercel/blob';
import { timingSafeEqual } from 'node:crypto';

const PREFIX = 'submissions/';
function send(res, status, body) { return res.status(status).json(body); }
function parseBody(req) { return typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {}); }
function authorized(req, role) {
  const expected = role === 'developer' ? process.env.GUIDE_DEVELOPER_REVIEW_TOKEN : process.env.LIGHTCHAIN_REVIEW_TOKEN;
  if (!expected || expected.length < 24) return false;
  const supplied = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  const a = Buffer.from(supplied), b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}
function validUrl(value) {
  try { const url = new URL(value); return url.protocol === 'https:'; } catch { return false; }
}
async function readJson(url) {
  const result = await get(url, { access: 'private', useCache: false });
  if (!result || result.statusCode !== 200) return null;
  return JSON.parse(await new Response(result.stream).text());
}
async function allBlobs() {
  const result = await list({ prefix: PREFIX, limit: 1000 });
  return result.blobs || [];
}
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  try {
    if (req.method === 'POST') {
      const body = parseBody(req);
      const { id, name, url, description, contact, status, categories, network, chainId, contract, transaction, docs, repository, files } = body;
      if (!/^[0-9a-f-]{36}$/i.test(String(id || ''))) return send(res, 400, { error: 'Invalid submission reference.' });
      if (!String(name || '').trim() || !validUrl(url) || !String(description || '').trim()) return send(res, 400, { error: 'Project name, HTTPS website, and description are required.' });
      if (!Array.isArray(categories) || !categories.length || categories.length > 8) return send(res, 400, { error: 'Select at least one project category.' });
      const expected = network === 'mainnet' ? '9200' : network === 'testnet' ? '8200' : '';
      if (!expected || String(chainId) !== expected) return send(res, 400, { error: 'Only Lightchain Mainnet (9200) or Testnet (8200) submissions are eligible.' });
      if (!/^0x[a-fA-F0-9]{40}$/.test(String(contract || '')) || !/^0x[a-fA-F0-9]{64}$/.test(String(transaction || ''))) return send(res, 400, { error: 'A valid Lightchain contract address and transaction hash are required.' });
      if (!Array.isArray(files) || files.length > 5 || files.some(file => !String(file.pathname || '').startsWith(PREFIX + id + '/files/'))) return send(res, 400, { error: 'Invalid supporting-file references.' });
      const record = {
        id, name: String(name).trim().slice(0,100), url, description: String(description).trim().slice(0,1500),
        contact: String(contact || '').slice(0,200), status: String(status || 'Not specified').slice(0,40),
        categories: categories.map(x => String(x).slice(0,50)), network, chainId: String(chainId),
        contract: String(contract), transaction: String(transaction), docs: validUrl(docs) ? docs : '',
        repository: validUrl(repository) ? repository : '', files: files.map(f => ({ pathname: f.pathname, name: String(f.name || 'file').slice(0,100), contentType: String(f.contentType || '').slice(0,100), size: Number(f.size) || 0 })),
        submittedAt: new Date().toISOString(), reviewStatus: 'pending',
        approvals: { developer: null, lightchain: null }
      };
      await put(PREFIX + id + '/record.json', JSON.stringify(record), { access: 'private', addRandomSuffix: false });
      return send(res, 201, { id, status: 'pending', message: 'Your project has been securely submitted for review. It is not approved or published.' });
    }
    if (req.method === 'GET') {
      const role = String(req.query?.role || '');
      if (!['developer','lightchain'].includes(role)) return send(res, 400, { error: 'Reviewer role is required.' });
      if (!authorized(req, role)) return send(res, process.env[role === 'developer' ? 'GUIDE_DEVELOPER_REVIEW_TOKEN' : 'LIGHTCHAIN_REVIEW_TOKEN'] ? 401 : 503, { error: 'Reviewer access is not configured or the token is invalid.' });
      const blobs = await allBlobs();
      const records = [];
      for (const blob of blobs.filter(item => item.pathname.endsWith('/record.json'))) {
        const record = await readJson(blob.url);
        if (!record) continue;
        const [developer, lightchain] = await Promise.all([
          readJson(PREFIX + record.id + '/reviews/developer.json'),
          readJson(PREFIX + record.id + '/reviews/lightchain.json')
        ]);
        const approvals = { developer, lightchain };
        const rejected = [developer, lightchain].some(item => item?.decision === 'reject');
        const approved = [developer, lightchain].every(item => item?.decision === 'approve');
        records.push({ ...record, approvals, reviewStatus: rejected ? 'rejected' : approved ? 'approved' : 'pending' });
      }
      records.sort((a,b) => String(b.submittedAt).localeCompare(String(a.submittedAt)));
      return send(res, 200, { submissions: records });
    }
    if (req.method === 'PATCH') {
      const body = parseBody(req);
      const { id, role, decision, note } = body;
      if (!['developer','lightchain'].includes(role)) return send(res, 400, { error: 'Reviewer role is required.' });
      if (!authorized(req, role)) return send(res, process.env[role === 'developer' ? 'GUIDE_DEVELOPER_REVIEW_TOKEN' : 'LIGHTCHAIN_REVIEW_TOKEN'] ? 401 : 503, { error: 'Reviewer access is not configured or the token is invalid.' });
      if (!/^[0-9a-f-]{36}$/i.test(String(id || '')) || !['approve','reject'].includes(decision)) return send(res, 400, { error: 'Invalid review decision.' });
      const record = await readJson(PREFIX + id + '/record.json');
      if (!record) return send(res, 404, { error: 'Submission not found.' });
      const pathname = PREFIX + id + '/reviews/' + role + '.json';
      const prior = await readJson(pathname);
      if (prior) return send(res, 409, { error: 'This reviewer role has already submitted its decision. Decisions are immutable.' });
      const review = { role, decision, note: String(note || '').slice(0,1000), reviewedAt: new Date().toISOString() };
      await put(pathname, JSON.stringify(review), { access: 'private', addRandomSuffix: false });
      return send(res, 201, { review, message: 'Review decision recorded.' });
    }
    return send(res, 405, { error: 'Method not allowed' });
  } catch (error) {
    console.error('submission API error', error);
    return send(res, 500, { error: 'Unable to process the submission request.' });
  }
}
