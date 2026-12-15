import { getNhentaiId } from '../shared/gallery-urls.js';

const API = 'https://nhentai.net/api/v2';
const USER_AGENT = 'HentaiStation/1.0 (https://github.com/WenqiOfficial/jm-is-hentai)';
let thumbnailHost = 'https://t1.nhentai.net';
let refreshCdnAt = 0;

async function request(path, timeout = 12000) {
  const response = await fetch(`${API}/${path}`, {
    headers: { Accept: 'application/json', 'User-Agent': USER_AGENT },
    signal: AbortSignal.timeout(timeout),
  });
  if (response.status === 404 && path.startsWith('galleries/')) return null;
  if (!response.ok) {
    throw Object.assign(new Error('nHentai request failed'), { status: response.status });
  }
  return response.json();
}

async function getThumbnailHost() {
  if (Date.now() >= refreshCdnAt) {
    const config = await request('cdn', 3000).catch(() => null);
    const host = config?.thumb_servers?.find(server => /^https:\/\/[\w-]+\.nhentai\.net$/.test(server));
    if (host) thumbnailHost = host;
    refreshCdnAt = Date.now() + (host ? 3600000 : 60000);
  }
  return thumbnailHost;
}

function normalizeGallery(item, host) {
  const title = item.title?.english || item.english_title;
  const japaneseTitle = item.title?.japanese || item.japanese_title;
  if (!Number.isSafeInteger(item.id) || !(title || japaneseTitle)) {
    throw new Error('Invalid nHentai gallery');
  }
  const tags = item.tags || [];
  const path = item.cover?.path || item.thumbnail?.path || item.thumbnail;
  return {
    id: item.id,
    title: title || japaneseTitle,
    title_jpn: japaneseTitle || '',
    author: tags.filter(tag => tag.type === 'artist').map(tag => tag.name).join(', '),
    tags: tags.map(tag => tag.type === 'tag' ? tag.name : `${tag.type}:${tag.name}`),
    thumbnail: /^galleries\/\d+\/[\w.-]+$/.test(path) ? `${host}/${path}` : '',
    url: `https://nhentai.net/g/${item.id}/`,
  };
}

export async function searchNhentai(query, detailed = false) {
  const id = getNhentaiId(query);
  if (id) {
    const gallery = await request(`galleries/${id}`);
    return gallery ? [normalizeGallery(gallery, await getThumbnailHost())] : [];
  }

  const data = await request(`search?${new URLSearchParams({ query })}`);
  if (!Array.isArray(data?.result)) throw new Error('Invalid nHentai search response');
  const items = data.result.filter(item => !item.blacklisted).slice(0, 10);
  if (!items.length) return [];
  const host = await getThumbnailHost();
  const results = items.map(item => normalizeGallery(item, host));
  if (detailed) {
    const gallery = await request(`galleries/${results[0].id}`).catch(() => null);
    if (gallery?.id === results[0].id) results[0] = normalizeGallery(gallery, host);
  }
  return results;
}
