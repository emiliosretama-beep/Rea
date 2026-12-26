// GitHub simulado (solo lo que usa la sincronización): un repositorio en memoria
// con la API de Git (refs, commits, trees, blobs) y el PUT de contents para el
// repositorio vacío. Varios "dispositivos" (contextos del navegador) comparten el mismo.
import { createHash, randomBytes } from 'node:crypto';

// Como el GitHub real: deja leer al navegador las cabeceras de límite de uso.
const ACAO = {
  'access-control-allow-origin': '*',
  'access-control-expose-headers': 'ETag, Link, Location, Retry-After, X-RateLimit-Limit, X-RateLimit-Remaining, X-RateLimit-Used, X-RateLimit-Resource, X-RateLimit-Reset',
};
export const TOKEN = 'github_pat_11PRUEBA0000000000000000_abcdefghijklmnopqrstuvwxyz0123456789ABCDEFGHIJKLMNOPQR';

const gitSha = (buf) => createHash('sha1').update(Buffer.concat([Buffer.from(`blob ${buf.length}\0`), buf])).digest('hex');
const rnd = () => randomBytes(20).toString('hex');

export function createFakeGitHub({ owner = 'emilio', repo = 'mis-clases-datos', isPrivate = true } = {}) {
  const gh = {
    owner, repo, isPrivate,
    blobs: new Map(), // sha → Buffer
    trees: new Map(), // sha → Map(path → blobSha)
    commits: new Map(), // sha → { tree, parents, message }
    head: null, // vacío hasta el primer commit
    log: [], // { method, path, status, headers }
    offline: false, // true: las peticiones fallan como sin internet
    failNext: null, // { status, times, match, headers }
    beforePatch: null, // función que corre antes de mover la rama (para simular otro dispositivo)
  };
  const putBlob = (buf) => { const sha = gitSha(buf); gh.blobs.set(sha, buf); return sha; };
  const putTree = (map) => { const sha = rnd(); gh.trees.set(sha, new Map(map)); return sha; };
  const putCommit = (tree, parents, message) => { const sha = rnd(); gh.commits.set(sha, { tree, parents, message }); return sha; };

  /** Archivos del último commit: Map ruta → Buffer. */
  gh.files = () => {
    if (!gh.head) return new Map();
    const t = gh.trees.get(gh.commits.get(gh.head).tree);
    return new Map([...t].map(([p, s]) => [p, gh.blobs.get(s)]));
  };
  gh.json = (path) => JSON.parse(gh.files().get(path).toString('utf8'));
  /** Simula que otro dispositivo sube un commit (mismo contenido o con cambios). */
  gh.commitFiles = (changes, message = 'otro dispositivo') => {
    const base = gh.head ? gh.trees.get(gh.commits.get(gh.head).tree) : new Map();
    const next = new Map(base);
    for (const [p, v] of Object.entries(changes)) {
      if (v === null) next.delete(p);
      else next.set(p, putBlob(Buffer.isBuffer(v) ? v : Buffer.from(v)));
    }
    gh.head = putCommit(putTree(next), gh.head ? [gh.head] : [], message);
  };
  const isAncestor = (anc, sha) => {
    const stack = [sha];
    while (stack.length) {
      const s = stack.pop();
      if (s === anc) return true;
      const c = gh.commits.get(s);
      if (c) stack.push(...c.parents);
    }
    return false;
  };

  function handle(method, path, body) {
    const base = `/repos/${owner}/${repo}`;
    if (!path.startsWith(base)) return [404, { message: 'Not Found' }];
    const p = path.slice(base.length);
    if (p === '' && method === 'GET') return [200, { full_name: `${owner}/${repo}`, private: gh.isPrivate, default_branch: 'main' }];
    if (p === '/git/ref/heads/main' && method === 'GET') {
      if (!gh.head) return [409, { message: 'Git Repository is empty.' }];
      return [200, { ref: 'refs/heads/main', object: { sha: gh.head, type: 'commit' } }];
    }
    let m;
    if ((m = /^\/contents\/(.+)$/.exec(p)) && method === 'PUT') {
      gh.commitFiles({ [decodeURIComponent(m[1])]: Buffer.from(body.content, 'base64') }, body.message);
      return [201, { commit: { sha: gh.head } }];
    }
    if ((m = /^\/git\/commits\/([0-9a-f]+)$/.exec(p)) && method === 'GET') {
      const c = gh.commits.get(m[1]);
      return c ? [200, { sha: m[1], tree: { sha: c.tree }, parents: c.parents.map((sha) => ({ sha })) }] : [404, { message: 'Not Found' }];
    }
    if ((m = /^\/git\/trees\/([0-9a-f]+)$/.exec(p)) && method === 'GET') {
      const t = gh.trees.get(m[1]);
      if (!t) return [404, { message: 'Not Found' }];
      const entries = [];
      const dirs = new Set();
      for (const [path, sha] of t) {
        const parts = path.split('/');
        for (let i = 1; i < parts.length; i++) dirs.add(parts.slice(0, i).join('/'));
        entries.push({ path, mode: '100644', type: 'blob', sha, size: gh.blobs.get(sha).length });
      }
      for (const d of dirs) entries.push({ path: d, mode: '040000', type: 'tree', sha: rnd() });
      return [200, { sha: m[1], tree: entries, truncated: false }];
    }
    if (p === '/git/blobs' && method === 'POST') {
      const buf = body.encoding === 'base64' ? Buffer.from(body.content, 'base64') : Buffer.from(body.content, 'utf8');
      return [201, { sha: putBlob(buf) }];
    }
    if ((m = /^\/git\/blobs\/([0-9a-f]+)$/.exec(p)) && method === 'GET') {
      const b = gh.blobs.get(m[1]);
      if (!b) return [404, { message: 'Not Found' }];
      return [200, { sha: m[1], size: b.length, encoding: 'base64', content: b.toString('base64').replace(/.{60}/g, '$&\n') }];
    }
    if (p === '/git/trees' && method === 'POST') {
      const next = new Map(body.base_tree ? gh.trees.get(body.base_tree) : []);
      for (const e of body.tree) {
        if (e.sha === null) { if (!next.has(e.path)) return [422, { message: `path ${e.path} not found` }]; next.delete(e.path); } else if (typeof e.content === 'string') next.set(e.path, putBlob(Buffer.from(e.content, 'utf8')));
        else if (gh.blobs.has(e.sha)) next.set(e.path, e.sha);
        else return [422, { message: 'tree.sha is not a valid blob' }];
      }
      return [201, { sha: putTree(next) }];
    }
    if (p === '/git/commits' && method === 'POST') {
      if (!gh.trees.has(body.tree)) return [422, { message: 'Tree SHA does not exist' }];
      return [201, { sha: putCommit(body.tree, body.parents || [], body.message) }];
    }
    if (p === '/git/refs/heads/main' && method === 'PATCH') {
      if (gh.beforePatch) { const f = gh.beforePatch; gh.beforePatch = null; f(); }
      if (!gh.commits.has(body.sha)) return [422, { message: 'Object does not exist' }];
      if (!body.force && gh.head && !isAncestor(gh.head, body.sha)) return [422, { message: 'Update is not a fast forward' }];
      gh.head = body.sha;
      return [200, { ref: 'refs/heads/main', object: { sha: body.sha } }];
    }
    return [404, { message: 'Not Found' }];
  }

  /** Conecta este GitHub simulado a un contexto de Playwright (un "dispositivo"). */
  gh.attach = async (ctx) => {
    await ctx.route('https://api.github.com/**', async (route) => {
      const req = route.request();
      const url = new URL(req.url());
      const headers = req.headers();
      const entry = { method: req.method(), path: url.pathname, headers, status: 0 };
      gh.log.push(entry);
      if (gh.offline) { entry.status = -1; return route.abort('internetdisconnected'); }
      let status;
      let payload;
      let extra = {};
      if (headers.authorization !== `Bearer ${TOKEN}`) [status, payload] = [401, { message: 'Bad credentials' }];
      else if (gh.failNext && (!gh.failNext.match || gh.failNext.match(entry))) {
        ({ status } = gh.failNext);
        payload = { message: 'fallo simulado' };
        extra = gh.failNext.headers || {};
        if (--gh.failNext.times <= 0) gh.failNext = null;
      } else [status, payload] = handle(req.method(), url.pathname, req.postData() ? JSON.parse(req.postData()) : null);
      entry.status = status;
      await route.fulfill({ status, contentType: 'application/json', headers: { ...ACAO, ...extra }, body: JSON.stringify(payload) }).catch(() => {});
    });
  };
  /** Peticiones que crean contenido (las que GitHub limita a 80 por minuto). */
  gh.writes = () => gh.log.filter((e) => e.method !== 'GET' && e.status > 0).length;
  return gh;
}
