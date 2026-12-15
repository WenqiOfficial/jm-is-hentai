import { PICA_ORIGIN, PICA_SEARCH, normalizePicacg } from '../shared/picacg.js';

const FORWARDED_HEADERS = [
  'accept', 'authorization', 'api-key', 'app-channel', 'app-version', 'app-uuid',
  'app-platform', 'app-build-version', 'image-quality', 'nonce', 'time', 'signature',
];

export async function relayPicacgSearch(request) {
  const reply = (status, results = []) => Response.json({ results }, {
    status, headers: { 'Cache-Control': 'private, no-store' },
  });
  if (request.method !== 'POST') return reply(405);
  if (request.headers.get('Sec-Fetch-Site') !== 'same-origin') return reply(403);
  if (!request.headers.has('authorization')) return reply(401);
  const payload = await request.json().catch(() => null);
  const keyword = payload?.keyword;
  if (typeof keyword !== 'string' || !keyword.trim() || keyword.length > 512) return reply(400);

  const headers = new Headers({ 'Content-Type': 'application/json' });
  for (const name of FORWARDED_HEADERS) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }
  try {
    const response = await fetch(`${PICA_ORIGIN}/${PICA_SEARCH}`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ keyword, sort: 'dd' }),
      redirect: 'error',
      signal: AbortSignal.timeout(15000),
    });
    if (response.status === 401 || response.status === 429) return reply(response.status);
    if (!response.ok) return reply(502);
    const data = await response.json();
    if (data.code === 401) return reply(401);
    if (data.code === 429) return reply(429);
    return reply(200, normalizePicacg(data));
  } catch {
    return reply(502);
  }
}
