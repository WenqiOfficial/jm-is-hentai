import { decodeTitle } from '../shared/ehentai.js';
import { parseEhentaiGallery } from '../shared/gallery-urls.js';

export { fetchEhentaiGallery } from '../shared/ehentai.js';

export async function searchEhentai(q) {
  const searchUrl = `https://e-hentai.org/?f_search=${encodeURIComponent(q)}`;
  const resp = await fetch(searchUrl, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/114.0.0.0 Safari/537.36',
      'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      'Accept-Language': 'en-US,en;q=0.5',
    },
    signal: AbortSignal.timeout(15000),
  });

  if (!resp.ok) throw Object.assign(new Error(`E-Hentai HTTP ${resp.status}`), { status: resp.status });

  const results = new Map();
  let current;
  let message = '';
  const galleryContainer = {
    element(element) {
      const parent = current;
      const entry = { title: '', thumbnail: '' };
      current = entry;
      element.onEndTag(() => {
        current = parent;
        if (!entry.gid || !entry.title.trim() || results.size >= 10 || results.has(entry.gid)) return;
        entry.title = decodeTitle(entry.title);
        results.set(entry.gid, entry);
      });
    },
  };
  const parser = new HTMLRewriter()
    .on('tr', galleryContainer)
    .on('.gl1t', galleryContainer)
    .on('a[href]', {
      element(link) {
        if (!current || current.gid) return;
        const gallery = parseEhentaiGallery(link.getAttribute('href'));
        if (gallery) Object.assign(current, gallery);
      },
    })
    .on('.glink', {
      text(chunk) {
        if (current) current.title += chunk.text;
      },
    })
    .on('img', {
      element(image) {
        if (!current || current.thumbnail) return;
        const src = image.getAttribute('data-src') || image.getAttribute('src');
        if (/^https?:\/\//i.test(src) && !src.includes('/g/t.png')) current.thumbnail = src;
      },
    })
    .on('p', {
      text(chunk) { message += chunk.text; },
    });

  await parser.transform(resp).body.pipeTo(new WritableStream());
  if (!results.size && !/no hits found/i.test(message)) {
    throw new Error('Unrecognized E-Hentai search response');
  }
  return [...results.values()];
}
