import { fetchEhentaiGallery } from '../../shared/ehentai.js';
import { parseEhentaiGallery } from '../../shared/gallery-urls.js';
import { I18nError } from './i18n.js';
import { fetchApiJson, requestByMode, searchGalleries } from './search.js';

async function fetchGalleryViaApi(gid, token) {
  const params = new URLSearchParams({ gid, token });
  const data = await fetchApiJson(`/api/ehentai/gallery?${params}`);
  if (!data?.gallery?.gid || data.gallery.error) throw new I18nError('error.gallery_api');
  return data.gallery;
}

export async function searchEhentai(query, options) {
  const gallery = parseEhentaiGallery(query);
  const results = gallery ? [gallery] : await requestByMode(options, {
    api: () => searchGalleries('ehentai', query),
  });
  if (!results.length || (!gallery && !options.detailed) || !options.isCurrent()) return results;
  const { gid, token } = results[0];
  try {
    const details = await requestByMode(options, {
      direct: () => fetchEhentaiGallery(gid, token),
      api: () => fetchGalleryViaApi(gid, token),
    });
    results[0] = { ...results[0], ...details, thumbnail: details.thumb || results[0].thumbnail };
  } catch (error) {
    if (gallery) throw error;
  }
  return results;
}
