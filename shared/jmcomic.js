import {
  FALLBACK_API_SOURCES,
  decodeJsonData,
  fetchLatestApiSources,
  getTokenWithTokenparam,
  requestDeadline,
} from './crypto.js';

export async function fetchJmcomicSources(signal) {
  return await fetchLatestApiSources(signal ? 1200 : 5000, signal) || FALLBACK_API_SOURCES;
}

export async function requestJmcomic(endpoint, params, signal) {
  const sources = await fetchJmcomicSources(signal);
  const query = new URLSearchParams(params);
  let lastError;

  for (const domain of new Set([...sources, ...FALLBACK_API_SOURCES])) {
    signal?.throwIfAborted();
    const timestamp = Math.floor(Date.now() / 1000);
    const headers = { Accept: 'application/json', ...getTokenWithTokenparam(timestamp) };
    if (typeof window === 'undefined') {
      headers['User-Agent'] = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/114.0.0.0 Safari/537.36';
    }

    try {
      const response = await fetch(`https://${domain}/${endpoint}?${query}`, {
        headers,
        signal: requestDeadline(8000, signal),
      });
      if (!response.ok) throw Object.assign(new Error(`JMComic HTTP ${response.status}`), { status: response.status });

      const payload = await response.json();
      if (payload.code !== 200) throw Object.assign(new Error(`JMComic API ${payload.code}`), { status: payload.code });
      if (endpoint === 'album' && Array.isArray(payload.data) && !payload.data.length) {
        return { data: null, domain };
      }
      if (typeof payload.data !== 'string') throw new Error('Invalid JMComic payload');

      const data = decodeJsonData(payload.data, timestamp);
      if (endpoint === 'album' && !data?.id) {
        throw new Error('Invalid JMComic album');
      }
      if (endpoint === 'search' && !data?.redirect_aid && !Array.isArray(data?.content)) {
        throw new Error('Invalid JMComic search results');
      }
      return { data, domain };
    } catch (error) {
      if (error.status === 429) throw error;
      lastError = error;
    }
  }

  throw lastError;
}

export async function fetchJmcomicAlbum(jmId, signal) {
  const { data, domain } = await requestJmcomic('album', { id: jmId }, signal);
  return data && { ...data, _source_domain: domain };
}

function toSearchResult(item, domain) {
  return {
    id: item.id,
    title: item.name,
    author: Array.isArray(item.author) ? item.author.join(', ') : item.author || '',
    url: `https://18comic.vip/album/${item.id}`,
    thumbnail: `https://${domain}/media/albums/${item.id}_3x4.jpg`,
  };
}

export async function searchJmcomic(query, signal) {
  const { data, domain } = await requestJmcomic('search', {
    search_query: query, main_tag: 0, page: 1, o: 'mr', t: 'a',
  }, signal);
  if (data.redirect_aid) {
    const album = await fetchJmcomicAlbum(data.redirect_aid, signal);
    return album ? [toSearchResult(album, album._source_domain)] : [];
  }
  return data.content.slice(0, 10).map(item => toSearchResult(item, domain));
}
