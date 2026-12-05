// Percha Fotos: servidor MCP remoto (Cloudflare Worker) para el conector de claude.ai.
// Busca la prenda en Google Imágenes (vía SerpApi) y devuelve las fotos en base64,
// porque la página de Percha no puede descargar imágenes de otros sitios por sí sola.
// Variables (Settings → Variables and Secrets del Worker):
//   SERPAPI_KEY  (secreto) clave de serpapi.com
//   TOKEN        (secreto) texto largo al azar; la URL del conector es https://<worker>/<TOKEN>/mcp
const TOOLS = [
  { name: 'buscar_prenda',
    description: 'Busca fotos de producto de una prenda (idealmente con fondo blanco) y devuelve candidatos con miniatura en base64.',
    inputSchema: { type: 'object', properties: {
      consulta: { type: 'string', description: 'Texto de búsqueda, p. ej. "playera Nike negra logo fondo blanco"' },
      max: { type: 'integer', minimum: 1, maximum: 8, default: 6 } }, required: ['consulta'] },
    annotations: { readOnlyHint: true } },
  { name: 'foto_prenda',
    description: 'Descarga una foto (https) de un candidato y la devuelve en base64.',
    inputSchema: { type: 'object', properties: { url: { type: 'string' } }, required: ['url'] },
    annotations: { readOnlyHint: true } },
];
const THUMB_MAX = 80e3, PHOTO_MAX = 600e3;

function b64(buf) { const u = new Uint8Array(buf); let s = '';
  for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000));
  return btoa(s); }

async function getImage(url, max) {
  if (!/^https:\/\//i.test(url || '')) throw new Error('url_no_https');
  const r = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 (PerchaBot)', Accept: 'image/*' },
    signal: AbortSignal.timeout(6000), cf: { cacheTtl: 86400 } });
  if (!r.ok) throw new Error('http_' + r.status);
  const mime = (r.headers.get('content-type') || '').split(';')[0].trim();
  if (!/^image\/(jpeg|png|webp|gif)$/.test(mime)) throw new Error('no_es_imagen');
  const buf = await r.arrayBuffer();
  if (buf.byteLength > max) throw new Error('muy_grande');
  return { mime, data: b64(buf) };
}

async function buscar({ consulta, max = 6 }, env) {
  if (!env.SERPAPI_KEY) throw new Error('Falta SERPAPI_KEY en el Worker');
  const q = String(consulta || '').slice(0, 200).trim(); if (!q) throw new Error('consulta vacía');
  const u = new URL('https://serpapi.com/search.json');
  u.search = new URLSearchParams({ engine: 'google_images', q, hl: 'es', api_key: env.SERPAPI_KEY });
  const r = await fetch(u, { signal: AbortSignal.timeout(15000) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.error) throw new Error('SerpApi: ' + (j.error || r.status));
  // Lectura tolerante: se aceptan varios nombres de campo por si la API los cambia.
  const rows = (j.images_results || j.image_results || []).slice(0, Math.min(8, max | 0 || 6) * 2);
  const out = [];
  await Promise.all(rows.map(async (x, n) => {
    const thumb = x.thumbnail || x.thumbnail_url, orig = x.original || x.original_image || x.image;
    if (!thumb) return;
    try { const t = thumb.startsWith('data:') ? { mime: thumb.slice(5, thumb.indexOf(';')), data: thumb.split(',')[1] } : await getImage(thumb, THUMB_MAX);
      out.push({ n, titulo: String(x.title || '').slice(0, 120), fuente: String(x.source || x.domain || '').slice(0, 60),
        original: /^https:/.test(orig || '') ? orig : null, ancho: x.original_width || null, alto: x.original_height || null,
        mime: t.mime, miniatura: t.data });
    } catch (e) { /* miniatura que no baja: se omite */ }
  }));
  out.sort((a, b) => a.n - b.n);
  return { consulta: q, candidatos: out.slice(0, Math.min(8, max | 0 || 6)) };
}

async function callTool(name, args, env) {
  if (name === 'buscar_prenda') return buscar(args || {}, env);
  if (name === 'foto_prenda') return getImage(args?.url, PHOTO_MAX);
  throw new Error('herramienta desconocida: ' + name);
}

async function rpc(msg, env) {
  const { id, method, params } = msg;
  const ok = result => ({ jsonrpc: '2.0', id, result });
  if (method === 'initialize') return ok({ protocolVersion: params?.protocolVersion || '2025-03-26',
    capabilities: { tools: {} }, serverInfo: { name: 'percha-fotos', version: '1.0.0' } });
  if (method === 'ping') return ok({});
  if (method === 'tools/list') return ok({ tools: TOOLS });
  if (method === 'tools/call') {
    try { const r = await callTool(params?.name, params?.arguments, env);
      return ok({ content: [{ type: 'text', text: JSON.stringify(r) }], structuredContent: r });
    } catch (e) { return ok({ content: [{ type: 'text', text: String(e.message || e) }], isError: true }); }
  }
  if (id === undefined) return null; // notificación
  return { jsonrpc: '2.0', id, error: { code: -32601, message: 'Método no encontrado' } };
}

export default {
  async fetch(req, env) {
    const path = new URL(req.url).pathname;
    if (!env.TOKEN || path !== `/${env.TOKEN}/mcp`) return new Response('Not found', { status: 404 });
    if (req.method !== 'POST') return new Response('Method not allowed', { status: 405, headers: { Allow: 'POST' } });
    let body; try { body = await req.json(); } catch { return Response.json({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'JSON inválido' } }, { status: 400 }); }
    const many = Array.isArray(body), res = (await Promise.all((many ? body : [body]).map(m => rpc(m, env)))).filter(Boolean);
    if (!res.length) return new Response(null, { status: 202 });
    return Response.json(many ? res : res[0]);
  },
};
