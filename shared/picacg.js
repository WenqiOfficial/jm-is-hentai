export const PICA_ORIGIN = 'https://picaapi.part26.art';
export const PICA_SEARCH = 'comics/advanced-search?page=1';
export const PICA_RELAY = '/api/picacg/search';

function thumbnail(thumb) {
  if (!thumb?.path) return '';
  try {
    const path = thumb.path.replace(/^tobs\//, '');
    const server = thumb.fileServer || 'https://storage1.picacomic.com';
    const url = new URL(`${server.replace(/\/(?:static\/?)?$/, '')}/static/${path}`);
    if (url.protocol === 'https:' && !url.username && !url.password &&
        /^(?:[\w-]+\.)+(?:picacomic\.com|go2778\.com|part26\.(?:art|click|help|sbs|top))$/.test(url.host)) {
      return url.href;
    }
  } catch {}
  return '';
}

export function normalizePicacg(data) {
  const comics = data?.data?.comics?.docs;
  if (!Array.isArray(comics)) throw new Error('Invalid PicACG response');
  return comics.slice(0, 8).map(comic => {
    const id = comic._id || comic.id;
    if (!/^[\da-f]{24}$/i.test(id) || !comic.title) throw new Error('Invalid PicACG comic');
    return {
      id,
      title: comic.title,
      author: comic.author || '',
      tags: [...new Set([...(comic.categories || []), ...(comic.tags || [])])],
      thumbnail: thumbnail(comic.thumb),
      url: `https://manhuabika.com/comic/${id}`,
    };
  });
}
