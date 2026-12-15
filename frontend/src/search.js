import { I18nError, setI18nText } from './i18n.js';
import { bindStorage } from './utils.js';

export let searchMode = 'auto';

export function initSearchMode() {
  const radios = document.querySelectorAll('input[name="datasource"]');
  const note = document.getElementById('search-mode-note');
  const saved = localStorage.getItem('datasource');
  if (saved === 'frontend') localStorage.setItem('datasource', 'direct');
  else if (saved !== null && !Array.from(radios).some(radio => radio.value === saved)) {
    localStorage.removeItem('datasource');
  }

  const select = mode => {
    searchMode = mode;
    setI18nText(note, `settings.mode_${mode}`);
  };
  select(bindStorage('datasource', radios, 'auto', select));
}

export function allowsProxy(mode) {
  return mode !== 'direct' && searchMode !== 'direct';
}

export async function requestByMode({ mode, isCurrent }, { direct, api }) {
  if (!isCurrent()) throw new DOMException('Superseded', 'AbortError');
  if (mode !== 'api' && direct) {
    try {
      return await direct();
    } catch (error) {
      if (error instanceof I18nError || !isCurrent()) throw error;
      if (error.status === 429) throw new I18nError('error.rate_limit');
    }
  }
  if (!allowsProxy(mode)) {
    throw new I18nError(direct ? 'search.direct_failed' : 'search.direct_unavailable');
  }
  return api();
}

export function coverProxyUrl(platform, url, mode) {
  if (!url || platform === 'picacg' || !allowsProxy(mode)) return null;
  return `https://img.1224630.xyz/?url=${encodeURIComponent(url)}`;
}

export function searchNhentai(query, options) {
  return requestByMode(options, {
    api: () => searchGalleries('nhentai', query, options.detailed),
  });
}

export async function fetchApiJson(path, { allowMissing = false } = {}) {
  let response;
  try {
    response = await fetch(path, { headers: { Accept: 'application/json' } });
  } catch {
    throw new I18nError('transfer.error_default');
  }
  if (allowMissing && response.status === 404 && response.headers.get('content-type')?.includes('application/json')) {
    return null;
  }
  if (response.status === 429) throw new I18nError('error.rate_limit');
  if (!response.ok) throw new I18nError('error.proxy_failed', { status: response.status });
  const data = await response.json().catch(() => null);
  if (!data) throw new I18nError('error.proxy_not_json');
  if (data.error) throw new I18nError('transfer.error_default');
  return data;
}

export async function searchGalleries(platform, query, detailed = false) {
  if (!query?.trim()) return [];
  const params = new URLSearchParams({ q: query.trim() });
  if (detailed) params.set('details', '1');
  const data = await fetchApiJson(`/api/${platform}/search?${params}`);
  if (!Array.isArray(data.results)) throw new I18nError('error.proxy_not_json');
  return data.results.slice(0, 8);
}
