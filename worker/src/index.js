/* Sinatra's Ocean — gallery server (Cloudflare Worker + R2 + D1).
   Stores shared oceans, lists the gallery wall, and gives the owner a small admin page. */

const ALPHA = 'abcdefghijkmnpqrstuvwxyz23456789';
const MAX_OCEAN = 6 * 1024 * 1024;      // compressed bytes
const MAX_THUMB = 200 * 1024;
const MAX_SONGS = 20000;
const UPLOADS_PER_HOUR = 5;
const REPORTS_TO_HIDE = 3;

const rid = (n = 8) => { const a = new Uint8Array(n); crypto.getRandomValues(a); return [...a].map(b => ALPHA[b % 32]).join(''); };
const keygen = () => { const a = new Uint8Array(24); crypto.getRandomValues(a); return btoa(String.fromCharCode(...a)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
async function sha(s) { const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)); return [...new Uint8Array(d)].map(b => b.toString(16).padStart(2, '0')).join(''); }
const clean = (s, n) => String(s || '').replace(/[\u0000-\u001f\u007f‪-‮⁦-⁩]/g, '').replace(/\s+/g, ' ').trim().slice(0, n);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function cors(req, env) {
  const origin = req.headers.get('Origin') || '';
  const allowed = (env.ALLOWED_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean);
  const h = { 'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS', 'Access-Control-Allow-Headers': 'Authorization,Content-Type', 'Access-Control-Max-Age': '86400', Vary: 'Origin' };
  if (allowed.includes(origin)) h['Access-Control-Allow-Origin'] = origin;
  return h;
}
const json = (body, status, ch) => new Response(JSON.stringify(body), { status: status || 200, headers: { 'Content-Type': 'application/json', 'X-Content-Type-Options': 'nosniff', ...ch } });
const fail = (msg, status, ch) => json({ error: msg }, status, ch);

/* a salted hash of the caller's address: enough to tell callers apart, without storing the address */
const callerHash = (req, env) => sha((req.headers.get('CF-Connecting-IP') || 'unknown') + (env.SALT || 'sinatras-ocean'));

async function owner(req, env, id) {
  const m = (req.headers.get('Authorization') || '').match(/^Bearer (.+)$/); if (!m) return null;
  const row = await env.DB.prepare('SELECT * FROM oceans WHERE id=?').bind(id).first();
  if (!row || row.key_hash !== await sha(m[1])) return null;
  return row;
}

/* read the multipart upload; checks sizes and file signatures */
async function readUpload(req, needOcean) {
  const len = +(req.headers.get('Content-Length') || 0); if (len > MAX_OCEAN + MAX_THUMB + 65536) throw new Error('That ocean is too large to share.');
  let fd; try { fd = await req.formData(); } catch (e) { throw new Error('The upload was malformed.'); }
  let meta; try { meta = JSON.parse(fd.get('meta') || '{}'); } catch (e) { throw new Error('The upload was malformed.'); }
  const out = {
    title: clean(meta.title, 60) || 'An Ocean', name: clean(meta.name, 40), listed: meta.listed ? 1 : 0,
    songs: Math.max(0, Math.min(MAX_SONGS, meta.songs | 0)), seas: Math.max(0, Math.min(40, meta.seas | 0)),
    top: JSON.stringify((Array.isArray(meta.top) ? meta.top : []).slice(0, 3).map(t => clean(t, 40))),
  };
  if (meta.songs > MAX_SONGS) throw new Error(`Oceans are limited to ${MAX_SONGS.toLocaleString()} songs.`);
  const ocean = fd.get('ocean');
  if (ocean && typeof ocean !== 'string') {
    if (ocean.size > MAX_OCEAN) throw new Error('That ocean is too large to share.');
    let bytes = new Uint8Array(await ocean.arrayBuffer());
    if (fd.get('enc') !== 'gzip') bytes = new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer());
    if (bytes[0] !== 0x1f || bytes[1] !== 0x8b) throw new Error('The ocean data was malformed.');
    out.ocean = bytes;
  } else if (needOcean) throw new Error('The ocean data was missing.');
  const thumb = fd.get('thumb');
  if (thumb && typeof thumb !== 'string' && thumb.size <= MAX_THUMB) {
    const b = new Uint8Array(await thumb.arrayBuffer());
    const isWebp = b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50;
    const isPng = b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47;
    if (isWebp || isPng) out.thumb = { bytes: b, type: isWebp ? 'image/webp' : 'image/png' };
  }
  return out;
}

async function handleApi(req, env, url, ch) {
  const p = url.pathname.replace(/\/+$/, '');
  let m;

  if (p === '/api/gallery' && req.method === 'GET') {
    const before = +(url.searchParams.get('before') || 0) || Date.now() + 1;
    const r = await env.DB.prepare('SELECT id,title,name,songs,seas,top,updated FROM oceans WHERE listed=1 AND hidden=0 AND updated<? ORDER BY updated DESC LIMIT 24').bind(before).all();
    const items = r.results.map(o => ({ id: o.id, title: o.title, name: o.name, songs: o.songs, seas: o.seas, top: JSON.parse(o.top || '[]') }));
    return json({ items, next: r.results.length === 24 ? r.results[23].updated : null }, 200, { ...ch, 'Cache-Control': 'public, max-age=30' });
  }

  if (p === '/api/oceans' && req.method === 'POST') {
    const ipHash = await callerHash(req, env);
    const hourAgo = Date.now() - 3600e3;
    const recent = await env.DB.prepare('SELECT COUNT(*) AS n FROM uploads WHERE ip_hash=? AND ts>?').bind(ipHash, hourAgo).first();
    if (recent && recent.n >= UPLOADS_PER_HOUR) return fail('Too many shares from here in the last hour. Try again later.', 429, ch);
    let u; try { u = await readUpload(req, true); } catch (e) { return fail(e.message, 400, ch); }
    const id = rid(), key = keygen(), now = Date.now();
    await env.BUCKET.put(`o/${id}.json.gz`, u.ocean, { httpMetadata: { contentType: 'application/json', contentEncoding: 'gzip' } });
    if (u.thumb) await env.BUCKET.put(`t/${id}`, u.thumb.bytes, { httpMetadata: { contentType: u.thumb.type } });
    await env.DB.batch([
      env.DB.prepare('INSERT INTO oceans (id,key_hash,title,name,listed,songs,seas,top,created,updated) VALUES (?,?,?,?,?,?,?,?,?,?)').bind(id, await sha(key), u.title, u.name, u.listed, u.songs, u.seas, u.top, now, now),
      env.DB.prepare('INSERT INTO uploads (ip_hash,ts) VALUES (?,?)').bind(ipHash, now),
      env.DB.prepare('DELETE FROM uploads WHERE ts<?').bind(hourAgo),
    ]);
    return json({ id, key }, 201, ch);
  }

  if ((m = p.match(/^\/api\/oceans\/([a-z0-9]{4,16})(\/(thumb|data|report))?$/))) {
    const id = m[1], sub = m[3];
    if (req.method === 'GET') {
      const row = await env.DB.prepare('SELECT id,title,name,listed,hidden,songs,seas,updated FROM oceans WHERE id=?').bind(id).first();
      if (!row || row.hidden) return fail('That ocean isn’t available.', 404, ch);
      if (sub === 'thumb' || sub === 'data') {
        const obj = await env.BUCKET.get(sub === 'thumb' ? `t/${id}` : `o/${id}.json.gz`);
        if (!obj) return fail('Not found.', 404, ch);
        const h = { ...ch, 'Cache-Control': 'public, max-age=300', 'X-Content-Type-Options': 'nosniff', ETag: obj.httpEtag };
        if (sub === 'thumb') return new Response(obj.body, { headers: { ...h, 'Content-Type': obj.httpMetadata.contentType || 'image/webp' } });
        return new Response(obj.body, { headers: { ...h, 'Content-Type': 'application/json', 'Content-Encoding': 'gzip' }, encodeBody: 'manual' });
      }
      return json({ id: row.id, title: row.title, name: row.name, listed: !!row.listed, songs: row.songs, seas: row.seas, updated: row.updated }, 200, ch);
    }
    if (req.method === 'POST' && sub === 'report') {
      /* one report per caller per ocean, so one person can't hide an ocean on their own */
      const live = await env.DB.prepare('SELECT hidden FROM oceans WHERE id=?').bind(id).first();
      if (!live || live.hidden) return fail('That ocean isn’t available.', 404, ch);
      const ins = await env.DB.prepare('INSERT OR IGNORE INTO reports (ocean_id,ip_hash,ts) VALUES (?,?,?)').bind(id, await callerHash(req, env), Date.now()).run();
      if (ins.meta.changes) {
        const c = await env.DB.prepare('SELECT COUNT(*) AS n FROM reports WHERE ocean_id=?').bind(id).first();
        await env.DB.prepare('UPDATE oceans SET reports=?, hidden=CASE WHEN ?>=? THEN 1 ELSE hidden END WHERE id=?').bind(c.n, c.n, REPORTS_TO_HIDE, id).run();
      }
      return json({ ok: true }, 200, ch);
    }
    if (sub) return fail('Not found.', 404, ch);
    if (req.method === 'PUT') {
      const row = await owner(req, env, id); if (!row) return fail('That edit key doesn’t match this ocean.', 403, ch);
      let u; try { u = await readUpload(req, false); } catch (e) { return fail(e.message, 400, ch); }
      if (u.ocean) await env.BUCKET.put(`o/${id}.json.gz`, u.ocean, { httpMetadata: { contentType: 'application/json', contentEncoding: 'gzip' } });
      if (u.thumb) await env.BUCKET.put(`t/${id}`, u.thumb.bytes, { httpMetadata: { contentType: u.thumb.type } });
      const songs = u.ocean ? u.songs : row.songs, seas = u.ocean ? u.seas : row.seas, top = u.ocean ? u.top : row.top;
      await env.DB.prepare('UPDATE oceans SET title=?,name=?,listed=?,songs=?,seas=?,top=?,updated=? WHERE id=?').bind(u.title, u.name, u.listed, songs, seas, top, Date.now(), id).run();
      return json({ id }, 200, ch);
    }
    if (req.method === 'DELETE') {
      const row = await owner(req, env, id); if (!row) return fail('That edit key doesn’t match this ocean.', 403, ch);
      await env.BUCKET.delete([`o/${id}.json.gz`, `t/${id}`]);
      await env.DB.batch([env.DB.prepare('DELETE FROM oceans WHERE id=?').bind(id), env.DB.prepare('DELETE FROM reports WHERE ocean_id=?').bind(id)]);
      return json({ ok: true }, 200, ch);
    }
  }
  return fail('Not found.', 404, ch);
}

/* ---------- admin: a private page listing every ocean, with hide / show / delete ----------
   Sign in with the ADMIN_TOKEN secret through a form (posted, so no special characters get mangled in a URL). */
const ADMIN_CSS = `body{font:14px system-ui,sans-serif;margin:0;padding:16px;background:#071725;color:#e4f3ff}table{border-collapse:collapse;width:100%}td,th{padding:8px;border-bottom:1px solid #1d3a52;text-align:left;vertical-align:top}small{color:#adc8da}a{color:#7fd8ff}tr.h{opacity:.55}button,input{font:inherit;padding:6px 10px;border-radius:6px;border:1px solid #3b6585;background:#0b2234;color:inherit}button{cursor:pointer}form.login{max-width:360px;margin:12vh auto;display:flex;flex-direction:column;gap:10px}.err{color:#ffb4a8}`;
const adminPage = body => new Response(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Sinatra’s Ocean admin</title><style>${ADMIN_CSS}</style>${body}`,
  { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex', 'X-Frame-Options': 'DENY', 'Referrer-Policy': 'no-referrer' } });
function sameSecret(a, b) { if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; }
const loginForm = msg => adminPage(`<form class="login" method="post" action="/admin"><h1>Sinatra’s Ocean admin</h1>${msg ? `<p class="err">${esc(msg)}</p>` : ''}<label for="t">Admin password</label><input id="t" name="token" type="password" autocomplete="current-password" required autofocus><button>Sign in</button></form>`);

async function handleAdmin(req, env, url) {
  if (!env.ADMIN_TOKEN) return new Response('Not found', { status: 404 });
  if (req.method !== 'POST') return loginForm('');
  const fd = await req.formData(); const token = String(fd.get('token') || '');
  if (!sameSecret(token, env.ADMIN_TOKEN)) return loginForm('That password didn’t match.');
  const id = String(fd.get('id') || ''), act = String(fd.get('act') || '');
  if (/^[a-z0-9]{4,16}$/.test(id)) {
    if (act === 'hide') await env.DB.prepare('UPDATE oceans SET hidden=1 WHERE id=?').bind(id).run();
    if (act === 'show') await env.DB.batch([env.DB.prepare('UPDATE oceans SET hidden=0, reports=0 WHERE id=?').bind(id), env.DB.prepare('DELETE FROM reports WHERE ocean_id=?').bind(id)]);
    if (act === 'delete') { await env.BUCKET.delete([`o/${id}.json.gz`, `t/${id}`]); await env.DB.batch([env.DB.prepare('DELETE FROM oceans WHERE id=?').bind(id), env.DB.prepare('DELETE FROM reports WHERE ocean_id=?').bind(id)]); }
  }
  const r = await env.DB.prepare('SELECT id,title,name,listed,hidden,reports,songs,created,updated FROM oceans ORDER BY reports DESC, updated DESC LIMIT 500').all();
  const site = (env.SITE_URL || '').replace(/\/$/, ''); const tk = esc(token);
  const rows = r.results.map(o => `<tr class="${o.hidden ? 'h' : ''}"><td><a href="${esc(site)}/#o-${esc(o.id)}" target="_blank" rel="noopener">${esc(o.title)}</a><br><small>${esc(o.name || '—')} · ${o.songs} songs · ${new Date(o.updated).toISOString().slice(0, 10)}</small></td>
    <td>${o.listed ? 'gallery' : 'link only'}</td><td>${o.reports || ''}</td><td>${o.hidden ? 'hidden' : 'live'}</td>
    <td><form method="post" action="/admin"><input type="hidden" name="token" value="${tk}"><input type="hidden" name="id" value="${esc(o.id)}">${o.hidden ? '<button name="act" value="show">Show</button>' : '<button name="act" value="hide">Hide</button>'} <button name="act" value="delete" onclick="return this.dataset.ok||(this.dataset.ok=1,this.textContent='Really delete?',false)">Delete</button></form></td></tr>`).join('');
  return adminPage(`<h1>Sinatra’s Ocean admin</h1><p>${r.results.length} oceans. Reported ones first. An ocean reported by ${REPORTS_TO_HIDE} different people hides itself until you show it again.</p>
<form method="post" action="/admin"><input type="hidden" name="token" value="${tk}"><button>Refresh</button></form>
<div style="overflow-x:auto"><table><tr><th>Ocean</th><th>Visibility</th><th>Reports</th><th>Status</th><th></th></tr>${rows}</table></div>`);
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url); const ch = cors(req, env);
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: ch });
    try {
      if (url.pathname.startsWith('/api/')) return await handleApi(req, env, url, ch);
      if (url.pathname === '/admin') return await handleAdmin(req, env, url);
      return new Response('Sinatra’s Ocean gallery server', { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
    } catch (e) {
      return fail('Something went wrong on the gallery server.', 500, ch);
    }
  },
};
