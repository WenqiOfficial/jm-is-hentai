import { fetchJmcomicAlbum, searchJmcomic } from '../../shared/jmcomic.js';
import { I18nError } from './i18n.js';
import { fetchApiJson, requestByMode, searchGalleries } from './search.js';

export { FALLBACK_API_SOURCES } from '../../shared/crypto.js';

async function fetchAlbumViaApi(jmId) {
  const body = await fetchApiJson(`/api/jmcomic/${jmId}`, { allowMissing: true });
  if (!body) return null;
  if (body.code !== 200 || !body.data) {
    throw new I18nError('error.fetch_failed', { message: body.message || body.code });
  }
  return body.data;
}

function directDeadline(mode) {
  return AbortSignal.timeout(mode === 'auto' ? 10000 : 25000);
}

export async function fetchAlbumInfo(jmId, options) {
  const album = await requestByMode(options, {
    direct: () => fetchJmcomicAlbum(jmId, directDeadline(options.mode)),
    api: () => fetchAlbumViaApi(jmId),
  });
  if (!album) throw new I18nError('alert.no_jm_album');
  return album;
}

export async function searchJmcomicTitles(query, options) {
  const results = await requestByMode(options, {
    direct: () => searchJmcomic(query, directDeadline(options.mode)),
    api: () => searchGalleries('jmcomic', query),
  });
  return results.slice(0, 8);
}
