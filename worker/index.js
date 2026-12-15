import { searchEhentai, fetchEhentaiGallery } from './ehentai.js';
import { searchJmcomic, fetchJmcomicSources, fetchJmcomicAlbum } from './jmcomic.js';
import { searchNhentai } from './nhentai.js';
import { relayPicacgSearch } from './picacg.js';
import { PICA_RELAY } from '../shared/picacg.js';

const searches = new Map([
  ['/api/ehentai/search', searchEhentai],
  ['/api/jmcomic/search', query => searchJmcomic(query)],
  ['/api/nhentai/search', searchNhentai],
]);

const getCorsHeaders = (request) => {
  const origin = request.headers.get("Origin");
  if (!origin) return {};

  const allowedKeywords = [
    'localhost',
    '127.0.0.1',
    'wenqi.icu',
    '1224630.xyz',
    'zeroarea.top'
  ];

  if (allowedKeywords.some(keyword => origin.includes(keyword))) {
    return { "Access-Control-Allow-Origin": origin };
  }
  
  return {};
};

const createResponse = (body, request, init = {}) => {
  const headers = { 'Cache-Control': 'no-store', ...init.headers, ...getCorsHeaders(request) };
  return new Response(body, { ...init, headers });
};

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    if (url.pathname === PICA_RELAY) return relayPicacgSearch(request);

    if (request.method === "OPTIONS") {
      return createResponse(null, request, {
        headers: {
          "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
          "Access-Control-Allow-Headers": "*",
        },
      });
    }

    const search = searches.get(url.pathname);
    if (search) {
      const query = url.searchParams.get('q')?.trim();
      try {
        const results = query ? await search(query, url.searchParams.get('details') === '1') : [];
        return createResponse(JSON.stringify({ results }), request, {
          headers: { "Content-Type": "application/json" }
        });
      } catch (error) {
        console.error('Search failed', url.pathname, error.name);
        return createResponse(JSON.stringify({ results: [], error: 'Upstream search failed' }), request, {
          status: error.status === 429 ? 429 : 502,
          headers: { "Content-Type": "application/json" }
        });
      }
    }

    if (url.pathname === '/api/ehentai/gallery') {
      const gid = parseInt(url.searchParams.get('gid'), 10);
      const token = url.searchParams.get('token');

      if (isNaN(gid) || !gid || !token) {
        return createResponse(JSON.stringify({ error: "Invalid or missing gid/token" }), request, { status: 400, headers: { "Content-Type": "application/json" } });
      }

      try {
        const gallery = await fetchEhentaiGallery(gid, token);
        return createResponse(JSON.stringify({ gallery }), request, {
          headers: { "Content-Type": "application/json" }
        });
      } catch (e) {
        return createResponse(JSON.stringify({ error: e.message }), request, {
          status: e.status === 429 ? 429 : 502,
          headers: { "Content-Type": "application/json" }
        });
      }
    }

    // --- JMComic ---
    if (url.pathname === '/api/jmcomic/sources') {
      try {
        const sources = await fetchJmcomicSources();
        return createResponse(JSON.stringify({ sources }), request, {
          headers: { "Content-Type": "application/json" }
        });
      } catch (e) {
        return createResponse(JSON.stringify({ error: e.message }), request, {
          status: 500,
          headers: { "Content-Type": "application/json" }
        });
      }
    }

    if (url.pathname.startsWith('/api/jmcomic/')) {
      const jmId = url.pathname.split('/').filter(Boolean).pop();
      if (!jmId || !/^\d+$/.test(jmId)) return createResponse('Bad Request', request, { status: 400 });

      try {
        const album = await fetchJmcomicAlbum(jmId);
        if (!album) {
          return createResponse(JSON.stringify({ code: 404, message: 'Album not found' }), request, {
            status: 404,
            headers: { "Content-Type": "application/json" }
          });
        }
        return createResponse(JSON.stringify({ code: 200, data: album }), request, {
          headers: { "Content-Type": "application/json" }
        });
      } catch (e) {
        const status = e.status === 429 ? 429 : 502;
        return createResponse(JSON.stringify({
          code: status,
          message: `Fetch Error: ${e.message}`
        }), request, { 
          status,
          headers: { "Content-Type": "application/json" } 
        });
      }
    }

    return createResponse("Not Found", request, { status: 404, headers: { "Content-Type": "text/plain" } });
  }
};
