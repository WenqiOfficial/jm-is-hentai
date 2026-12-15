import { getNhentaiId, parseEhentaiGallery } from '../../../shared/gallery-urls.js';
import { I18nError, setI18nText } from '../i18n.js';

const searchUrls = {
  jm: 'https://18comic.vip/search/photos?search_query=',
  eh: 'https://e-hentai.org/?f_search=',
  nhentai: 'https://nhentai.net/search/?q=',
  picacg: 'https://manhuabika.com/comics/search?q=',
};

const linkErrors = new Set([
  'alert.no_gallery', 'alert.no_jm_album', 'search.direct_unavailable',
  'search.direct_failed', 'pica.relay_declined',
]);

function galleryUrl(platform, query) {
  if (platform === 'eh') return parseEhentaiGallery(query)?.url;
  if (platform === 'nhentai') {
    const id = getNhentaiId(query);
    if (id) return `https://nhentai.net/g/${id}/`;
  }
  if (platform === 'jm' && /^\d+$/.test(query)) return `https://18comic.vip/album/${query}`;
}

export function initSearchEmpty(container) {
  const template = document.getElementById('search-empty-template');
  container.appendChild(template.content.cloneNode(true));
  const message = container.querySelector('p');
  const link = container.querySelector('a');
  const label = link.querySelector('span');

  const clear = () => link.removeAttribute('href');
  function set(messageKey, platform, query) {
    setI18nText(message, messageKey);
    if (!query) return clear();
    const gallery = messageKey.startsWith('search.direct_') && galleryUrl(platform, query);
    link.href = gallery || searchUrls[platform] + encodeURIComponent(query);
    setI18nText(label, gallery ? 'search.open_gallery' : `search.external_${platform}`);
  }

  function showForError(error, platform, query) {
    if (!(error instanceof I18nError) || !linkErrors.has(error.i18nKey)) return false;
    set(error.i18nKey, platform, query);
    return true;
  }

  return { set, clear, showForError };
}
