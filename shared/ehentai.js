const entities = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };

export function decodeTitle(title) {
  return title.replace(/&(amp|lt|gt|quot|apos|nbsp|#\d+|#x[\da-fA-F]+);/g, (match, entity) => {
    if (entity[0] !== '#') return entities[entity];
    const code = entity[1] === 'x' ? parseInt(entity.slice(2), 16) : Number(entity.slice(1));
    return code <= 0x10ffff ? String.fromCodePoint(code) : match;
  }).trim();
}

export async function fetchEhentaiGallery(gid, token) {
  const response = await fetch('https://api.e-hentai.org/api.php', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ method: 'gdata', gidlist: [[Number(gid), token]], namespace: 1 }),
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) {
    throw Object.assign(new Error(`E-Hentai API HTTP ${response.status}`), { status: response.status });
  }
  const data = await response.json();
  const gallery = data.gmetadata?.[0];
  if (!gallery?.gid || gallery.error) throw new Error('Gallery not found in API response');
  gallery.title = decodeTitle(gallery.title || '');
  gallery.title_jpn = decodeTitle(gallery.title_jpn || '');
  return gallery;
}
