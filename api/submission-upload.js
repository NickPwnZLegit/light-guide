import { issueSignedToken, presignUrl } from '@vercel/blob';
import { randomUUID } from 'node:crypto';

const MAX_FILE_BYTES = 10 * 1024 * 1024;
const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'application/pdf', 'text/plain']);
const EXTENSIONS = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'application/pdf': 'pdf',
  'text/plain': 'txt'
};

function send(res, status, body) {
  return res.status(status).json(body);
}

function validId(value) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(String(value || ''));
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store, private');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  if (req.method !== 'POST') return send(res, 405, { error: 'Method not allowed.' });

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
    const id = String(body.submissionId || '');
    const contentType = String(body.contentType || '');
    const size = Number(body.size);
    const originalName = String(body.name || 'evidence').slice(0, 120);

    if (!validId(id)) return send(res, 400, { error: 'Invalid submission reference.' });
    if (!ALLOWED_TYPES.has(contentType) || !Number.isInteger(size) || size < 1 || size > MAX_FILE_BYTES) {
      return send(res, 400, { error: 'File type or size is not allowed. Each file must be 10 MB or smaller.' });
    }

    const safeBase = originalName.replace(/[^a-zA-Z0-9._-]/g, '_').replace(/\.+/g, '.').slice(0, 80) || 'evidence';
    const pathname = 'submissions/' + id + '/files/' + randomUUID() + '-' + safeBase + '.' + EXTENSIONS[contentType];

    const signedToken = await issueSignedToken({
      pathname,
      operations: ['put']
    });
    const { presignedUrl } = await presignUrl(signedToken, {
      pathname,
      operation: 'put',
      access: 'private',
      validUntil: Date.now() + 10 * 60 * 1000,
      allowedContentTypes: [contentType],
      maximumSizeInBytes: MAX_FILE_BYTES
    });

    return send(res, 200, {
      uploadUrl: presignedUrl,
      file: { pathname, name: originalName, contentType, size }
    });
  } catch (error) {
    console.error('private blob upload signing failed', error);
    return send(res, 500, { error: 'Unable to authorize a secure private upload.' });
  }
}
