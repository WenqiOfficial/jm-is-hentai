export function parseEhentaiGallery(url) {
  const match = url.match(/^(?:https?:\/\/e-hentai\.org)?\/g\/(\d+)\/([a-f0-9]+)\/?(?:[?#].*)?$/i);
  if (!match) return null;
  const [, gid, token] = match;
  return { gid, token, url: `https://e-hentai.org/g/${gid}/${token}/` };
}

export function getNhentaiId(query) {
  return query.match(/^(?:https?:\/\/(?:www\.)?nhentai\.net\/g\/|#)?(\d+)\/?$/i)?.[1];
}
