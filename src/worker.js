// Serve la pagina (public/) e le immagini del bucket R2 "aboutme-img".
// GET /api/images  -> elenco delle immagini nel bucket (JSON)
// GET /img/<nome>  -> l'immagine
const EXT = /\.(jpe?g|png|webp|avif|gif)$/i;

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === '/api/images') {
      const keys = [];
      let cursor;
      do {
        const page = await env.IMG.list({ cursor, limit: 1000 });
        for (const o of page.objects) if (EXT.test(o.key)) keys.push(o.key);
        cursor = page.truncated ? page.cursor : undefined;
      } while (cursor);
      return new Response(JSON.stringify(keys), {
        headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'public, max-age=300' }
      });
    }

    if (url.pathname.startsWith('/img/')) {
      const key = decodeURIComponent(url.pathname.slice(5));
      if (!EXT.test(key)) return new Response('Not found', { status: 404 });
      const obj = await env.IMG.get(key);
      if (!obj) return new Response('Not found', { status: 404 });
      const headers = new Headers();
      obj.writeHttpMetadata(headers);
      headers.set('etag', obj.httpEtag);
      headers.set('cache-control', 'public, max-age=86400');
      return new Response(obj.body, { headers });
    }

    return env.ASSETS.fetch(request);
  }
};
