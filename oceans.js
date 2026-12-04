/* Sinatra's Ocean — everything that isn't the 3D scene:
   oceans saved on this device, reading Exportify exports, the generator worker, the gallery API, and links. */
window.ARC = (() => {
  const API = (window.OCEAN_API || '').replace(/\/$/, '');
  const host = location.hostname;
  /* pages hosted on claude.ai can't reach outside servers, so sharing only works on the full site */
  const FULL_SITE = 'https://rlin25.github.io/SinatrasOcean/';
  const onFullSite = /(^|\.)github\.io$/.test(host) || host === 'localhost' || host === '127.0.0.1' || !!window.OCEAN_FORCE_SHARE;
  const canShare = !!API && onFullSite;

  /* ---------- oceans on this device (IndexedDB) ---------- */
  let dbp = null;
  function db() {
    if (!dbp) dbp = new Promise((res, rej) => {
      let r; try { r = indexedDB.open('sinatras-ocean', 1); } catch (e) { rej(e); return; }
      r.onupgradeneeded = () => r.result.createObjectStore('oceans', { keyPath: 'id' });
      r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
    });
    return dbp;
  }
  async function tx(mode, fn) {
    const d = await db();
    return new Promise((res, rej) => {
      const t = d.transaction('oceans', mode); const req = fn(t.objectStore('oceans'));
      t.oncomplete = () => res(req ? req.result : undefined); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error);
    });
  }
  const store = {
    list: async () => { try { return (await tx('readonly', s => s.getAll())).sort((a, b) => (b.updated || 0) - (a.updated || 0)); } catch (e) { return []; } },
    get: async id => { try { return await tx('readonly', s => s.get(id)); } catch (e) { return null; } },
    put: rec => tx('readwrite', s => s.put(rec)),
    del: id => tx('readwrite', s => s.delete(id)),
  };
  const newId = () => { const a = new Uint8Array(6); crypto.getRandomValues(a); return [...a].map(b => 'abcdefghijkmnpqrstuvwxyz23456789'[b % 32]).join(''); };

  /* ---------- reading an export ---------- */
  async function readFiles(fileList) {
    const out = [];
    for (const f of fileList) {
      if (/\.zip$/i.test(f.name) || f.type === 'application/zip' || f.type === 'application/x-zip-compressed') {
        if (!window.JSZip) throw new Error('The zip reader didn’t load. Try unzipping and dropping the CSV files instead.');
        const z = await JSZip.loadAsync(f);
        const entries = Object.values(z.files).filter(e => !e.dir && /\.csv$/i.test(e.name) && !/(^|\/)(__MACOSX|\._)/.test(e.name));
        for (const e of entries) out.push({ name: e.name.split('/').pop(), text: await e.async('string') });
      } else if (/\.csv$/i.test(f.name) || f.type === 'text/csv') {
        out.push({ name: f.name, text: await f.text() });
      }
    }
    if (!out.length) throw new Error('No CSV file found. Drop the Liked Songs CSV from Exportify.');
    return out;
  }
  function generate(files, onProgress) {
    return new Promise((res, rej) => {
      let w; try { w = new Worker('generator.js'); } catch (e) { rej(new Error('This browser couldn’t start the ocean builder.')); return; }
      w.onmessage = e => { const m = e.data;
        if (m.type === 'progress') onProgress && onProgress(m.step, m.f);
        else if (m.type === 'done') { w.terminate(); res(m.ocean); }
        else if (m.type === 'error') { w.terminate(); rej(new Error(m.message)); } };
      w.onerror = e => { w.terminate(); rej(new Error(e.message || 'The ocean builder stopped unexpectedly.')); };
      w.postMessage({ files });
    });
  }

  /* ---------- gallery API ---------- */
  async function gz(obj) {
    const blob = new Blob([JSON.stringify(obj)], { type: 'application/json' });
    if (!window.CompressionStream) return { blob, enc: 'identity' };
    return { blob: await new Response(blob.stream().pipeThrough(new CompressionStream('gzip'))).blob(), enc: 'gzip' };
  }
  async function call(path, opts = {}) {
    if (!API) throw new Error('The gallery isn’t set up yet.');
    let r; try { r = await fetch(API + path, opts); } catch (e) { throw new Error('Couldn’t reach the gallery. Check your connection.'); }
    let body = null; try { body = await r.json(); } catch (e) {}
    if (!r.ok) throw new Error((body && body.error) || `The gallery said no (${r.status}).`);
    return body;
  }
  const api = {
    async get(id) {
      const e = encodeURIComponent(id);
      const [meta, data] = await Promise.all([call('/api/oceans/' + e), (async () => {
        let r; try { r = await fetch(API + '/api/oceans/' + e + '/data'); } catch (err) { throw new Error('Couldn’t reach the gallery. Check your connection.'); }
        if (!r.ok) throw new Error(r.status === 404 ? 'That ocean isn’t available.' : `The gallery said no (${r.status}).`);
        return r.json(); })()]);
      return { ...meta, ocean: data };
    },
    async upload(ocean, meta, thumb) {
      const { blob, enc } = await gz(ocean); const fd = new FormData();
      fd.append('meta', JSON.stringify(meta)); fd.append('ocean', blob, 'ocean.json'); fd.append('enc', enc); if (thumb) fd.append('thumb', thumb, 'thumb.webp');
      return call('/api/oceans', { method: 'POST', body: fd });
    },
    async update(id, key, ocean, meta, thumb) {
      const fd = new FormData(); fd.append('meta', JSON.stringify(meta));
      if (ocean) { const { blob, enc } = await gz(ocean); fd.append('ocean', blob, 'ocean.json'); fd.append('enc', enc); }
      if (thumb) fd.append('thumb', thumb, 'thumb.webp');
      return call('/api/oceans/' + id, { method: 'PUT', body: fd, headers: { Authorization: 'Bearer ' + key } });
    },
    async remove(id, key) { return call('/api/oceans/' + id, { method: 'DELETE', headers: { Authorization: 'Bearer ' + key } }); },
    async gallery(before) { return call('/api/gallery' + (before ? '?before=' + encodeURIComponent(before) : '')); },
    async report(id, reason) { return call('/api/oceans/' + id + '/report', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ reason }) }); },
    thumb: id => API + '/api/oceans/' + encodeURIComponent(id) + '/thumb',
  };

  /* ---------- links ---------- */
  /* #o-ID: a shared ocean · #claim-ID-KEY: recovery link (restores the edit key on this device)
     #local-ID: an ocean saved on this device · #gallery, #make, #mine: open a panel over the home ocean */
  function route() {
    const h = decodeURIComponent(location.hash.slice(1));
    let m;
    if ((m = h.match(/^o-([a-z0-9]{4,16})$/))) return { kind: 'remote', id: m[1] };
    if ((m = h.match(/^claim-([a-z0-9]{4,16})-([A-Za-z0-9_-]{16,64})$/))) return { kind: 'claim', id: m[1], key: m[2] };
    if ((m = h.match(/^local-([a-z0-9]{4,16})$/))) return { kind: 'local', id: m[1] };
    if (['gallery', 'make', 'mine'].includes(h)) return { kind: 'home', panel: h };
    return { kind: 'home' };
  }
  const baseUrl = () => (onFullSite ? location.origin + location.pathname : FULL_SITE);
  const shareUrl = id => baseUrl() + '#o-' + id;
  const claimUrl = (id, key) => baseUrl() + '#claim-' + id + '-' + key;

  return { API, canShare, onFullSite, FULL_SITE, store, newId, readFiles, generate, api, route, shareUrl, claimUrl };
})();
