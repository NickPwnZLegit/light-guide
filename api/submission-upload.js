import { issueSignedToken, presignUrl } from '@vercel/blob';
import { randomUUID } from 'node:crypto';

const MAX_FILE_BYTES = 10 * 1024 * 1024;
const ALLOWED_TYPES = new Set([
  'image/jpeg', 'image/png', 'image/webp', 'application/pdf', 'text/plain'
]);

function send(res, status, body) { return res.status(status).json(body); }
function safeName(name) {
  return String(name || 'file').normalize('NFKD').replace(/[^a-zA-Z0-9._-]/g, '-').replace(/-+/g, '-').slice(0, 90) || 'file';
}
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return send(res, 405, { error: 'Method not allowed' });
  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
    const { submissionId, fileName, contentType, size } = body;
    if (!/^[0-9a-f-]{36}$/i.test(String(submissionId || ''))) return send(res, 400, { error: 'Invalid submission reference.' });
    if (!ALLOWED_TYPES.has(contentType)) return send(res, 415, { error: 'File type not allowed. Use JPG, PNG, WebP, PDF, or TXT.' });
    if (!Number.isInteger(size) || size < 1 || size > MAX_FILE_BYTES) return send(res, 413, { error: 'Each file must be 10 MB or smaller.' });
    const pathname = 'submissions/' + submissionId + '/files/' + randomUUID() + '-' + safeName(fileName);
    const validUntil = Date.now() + 15 * 60 * 1000;
    const token = await issueSignedToken({
      pathname,
      operations: ['put'],
      validUntil,
      allowedContentTypes: [contentType],
      maximumSizeInBytes: MAX_FILE_BYTES,
      allowOverwrite: false
    });
    const { presignedUrl } = await presignUrl(token, {
      pathname,
      operation: 'put',
      access: 'private',
      validUntil
    });
    return send(res, 200, { pathname, presignedUrl, expiresAt: validUntil });
  } catch (error) {
    console.error('submission upload token error', error);
    return send(res, 500, { error: 'Unable to prepare secure upload. Please try again.' });
  }
}
