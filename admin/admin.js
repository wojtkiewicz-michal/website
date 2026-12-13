/* Portal for the website. Edits content/site.json and images in the GitHub repo,
   and publishes every change as one commit. The token stays in this browser only. */
(() => {
  'use strict';
  const app = document.getElementById('app');
  const LS = 'portal-v1';
  const A = { cfg: null, content: null, orig: '', pending: new Map(), del: new Set(), previews: new Map(), view: 'site', busy: false, status: '', statusKind: '' };
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pad = (n) => String(n).padStart(2, '0');
  const slug = (s) => String(s).toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/ł/g, 'l').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'series';
  const uid = () => 'w' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);

  // ---------- storage
  const saveCfg = () => localStorage.setItem(LS, JSON.stringify(A.cfg));
  const loadCfg = () => { try { return JSON.parse(localStorage.getItem(LS)); } catch (e) { return null; } };

  // ---------- GitHub API
  async function api(path, opts = {}) {
    const r = await fetch(`https://api.github.com${path}`, {
      ...opts,
      headers: { Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', Authorization: `Bearer ${A.cfg.token}`, ...(opts.body ? { 'Content-Type': 'application/json' } : {}) },
      body: opts.body ? JSON.stringify(opts.body) : undefined,
      cache: 'no-store'
    });
    if (!r.ok) {
      let msg = r.status + ''; try { msg += ' ' + (await r.json()).message; } catch (e) {}
      const err = new Error(msg); err.status = r.status; throw err;
    }
    return r.status === 204 ? null : r.json();
  }
  const repo = () => `/repos/${encodeURIComponent(A.cfg.owner)}/${encodeURIComponent(A.cfg.repo)}`;
  const b64ToText = (b64) => new TextDecoder().decode(Uint8Array.from(atob(b64.replace(/\s/g, '')), (c) => c.charCodeAt(0)));

  async function loadContent() {
    setStatus('Loading content from GitHub…');
    const f = await api(`${repo()}/contents/content/site.json?ref=${encodeURIComponent(A.cfg.branch)}`);
    A.content = JSON.parse(b64ToText(f.content));
    A.content.site = A.content.site || {}; A.content.series = A.content.series || [];
    A.orig = JSON.stringify(A.content);
    A.pending.clear(); A.del.clear();
    setStatus('Up to date with the live site.', 'ok');
  }

  // ---------- state helpers
  const changes = () => (JSON.stringify(A.content) !== A.orig ? 1 : 0) + A.pending.size / 2 + A.del.size / 2;
  const dirty = () => changes() > 0;
  function setStatus(t, kind = '') { A.status = t; A.statusKind = kind; const el = document.querySelector('.status'); if (el) { el.textContent = t; el.className = 'status m ' + kind; } }
  function updateBar() {
    const n = Math.ceil(changes());
    const b = document.querySelector('[data-act="publish"]');
    if (b) { b.disabled = !n || A.busy; b.textContent = n ? `Publish · ${n} change${n > 1 ? 's' : ''}` : 'Published'; }
    const d = document.querySelector('[data-act="discard"]'); if (d) d.hidden = !n;
  }
  const getSeries = (id) => A.content.series.find((s) => s.id === id);
  const imgSrc = (path) => A.previews.get(path) || (A.pending.get(path) || {}).url || `../${path}`;
  function setPath(path, value) {
    const keys = path.split('.'); let o = A.content;
    if (keys[0] === 'series') { o = getSeries(keys[1]); keys.splice(0, 2); }
    if (keys[0] === 'work') { o = getSeries(keys[1]).works.find((w) => w.id === keys[2]); keys.splice(0, 3); }
    while (keys.length > 1) o = o[keys.shift()];
    o[keys[0]] = value;
  }

  // ---------- views
  function render() {
    if (!A.cfg || !A.cfg.token) return renderConnect();
    if (!A.content) { app.innerHTML = '<p class="boot m">Loading</p>'; return; }
    const list = A.content.series;
    const cur = A.view;
    const rail = list.map((s, i) => `<button class="item ${s.published === false ? 'off' : ''}" data-act="view" data-id="${esc(s.id)}" aria-current="${cur === s.id}"><span class="n">S.${pad(i + 1)}</span><span class="lbl" data-label="${esc(s.id)}">${esc(s.name || 'Untitled')}</span><span class="x">${s.works.length}</span></button>`).join('');
    app.innerHTML = `<div class="shell">
      <header class="bar"><span class="code">P</span><span class="title">Portal</span><span class="status m ${A.statusKind}" role="status">${esc(A.status)}</span>
        <button class="btn quiet" data-act="discard" hidden>Discard changes</button>
        <a class="btn quiet" href="../" target="_blank" rel="noopener">View site ↗</a>
        <button class="btn quiet" data-act="view" data-id="settings">Settings</button>
        <button class="btn primary" data-act="publish">Publish</button></header>
      <aside class="rail"><div class="head"><span class="c">A</span><span class="t">Contents</span></div>
        <nav aria-label="Sections"><button class="item" data-act="view" data-id="site" aria-current="${cur === 'site'}"><span class="n">00</span><span class="lbl">Site, about, contact</span><span class="x"></span></button>${rail}</nav>
        <form class="newseries" data-form="newseries"><label for="ns" class="m" hidden>New series name</label><input id="ns" name="name" placeholder="New series name" required><button class="btn small" type="submit">Add</button></form>
      </aside>
      <section class="work-area" aria-live="polite">${cur === 'site' ? viewSite() : cur === 'settings' ? viewSettings() : viewSeries(getSeries(cur))}</section>
    </div>`;
    updateBar();
  }
  const field = (label, path, value, cls = '', type = 'input', hint = '') => {
    const id = 'f-' + path.replace(/[^a-z0-9]/gi, '-');
    const ctl = type === 'textarea' ? `<textarea id="${id}" data-bind="${esc(path)}">${esc(value)}</textarea>` : `<input id="${id}" data-bind="${esc(path)}" value="${esc(value)}">`;
    return `<div class="field ${cls}"><label for="${id}">${label}</label>${ctl}${hint ? `<span class="hint">${hint}</span>` : ''}</div>`;
  };
  function viewSite() {
    const s = A.content.site;
    return `<div class="head"><span class="c">00</span><span class="t">Site, about and contact</span></div><div class="scroll"><div class="form">
      ${field('Site name', 'site.name', s.name, 'w2')}${field('Description for search engines', 'site.description', s.description, 'w2')}
      ${field('About', 'site.about', s.about, 'w4', 'textarea', 'Leave an empty line between paragraphs.')}
      ${field('Email', 'site.email', s.email, 'w2')}${field('Instagram handle', 'site.instagram', s.instagram, 'w2', 'input', 'Without the @, e.g. michal.studio')}
    </div></div>`;
  }
  function viewSettings() {
    const c = A.cfg;
    return `<div class="head"><span class="c">99</span><span class="t">Settings</span></div><div class="scroll"><div class="form">
      <div class="field w2"><label for="s-owner">GitHub account</label><input id="s-owner" data-cfg="owner" value="${esc(c.owner)}"></div>
      <div class="field"><label for="s-repo">Repository</label><input id="s-repo" data-cfg="repo" value="${esc(c.repo)}"></div>
      <div class="field"><label for="s-branch">Branch</label><input id="s-branch" data-cfg="branch" value="${esc(c.branch)}"></div>
      <div class="field w4"><label for="s-token">Replace access token</label><input id="s-token" data-cfg="token" type="password" placeholder="Paste a new token to replace the saved one" autocomplete="off"></div>
      <div class="section-title"><span class="m muted">The token is saved in this browser only.</span><span class="actions"><button class="btn" data-act="savecfg">Save settings</button><button class="btn danger" data-act="signout">Sign out on this device</button></span></div>
    </div></div>`;
  }
  function viewSeries(s) {
    if (!s) { A.view = 'site'; return viewSite(); }
    const i = A.content.series.indexOf(s);
    const cards = s.works.map((w, k) => `<div class="wcard"><div class="img"><img src="${esc(imgSrc(w.thumb || w.file))}" alt="" loading="lazy">${w.video ? '<span class="vtag">▶ video</span>' : ''}</div>
      <div class="meta"><span>W.${pad(k + 1)}</span>${A.pending.has(w.file) ? '<span class="new m">New</span>' : `<span class="dims m">${w.w} × ${w.h}</span>`}</div>
      <div class="fields"><label class="m muted" for="c-${esc(w.id)}">Caption</label><input id="c-${esc(w.id)}" data-bind="work.${esc(s.id)}.${esc(w.id)}.caption" value="${esc(w.caption)}" placeholder="e.g. Isle of Arran, 2026">
      <label class="m muted" for="a-${esc(w.id)}">Description for screen readers</label><input id="a-${esc(w.id)}" data-bind="work.${esc(s.id)}.${esc(w.id)}.alt" value="${esc(w.alt)}">
      <div class="row"><span class="actions"><button class="btn small" data-act="wmove" data-id="${esc(w.id)}" data-d="-1" aria-label="Move earlier">←</button><button class="btn small" data-act="wmove" data-id="${esc(w.id)}" data-d="1" aria-label="Move later">→</button></span><button class="btn small danger" data-act="wdel" data-id="${esc(w.id)}">Remove</button></div></div></div>`).join('');
    return `<div class="head"><span class="c">S.${pad(i + 1)}</span><span class="t">${esc(s.name || 'Untitled')}</span><span class="r"><button class="btn small" data-act="smove" data-d="-1">Move up</button><button class="btn small" data-act="smove" data-d="1">Move down</button><button class="btn small danger" data-act="sdel">Delete series</button></span></div>
      <div class="scroll"><div class="form">
        ${field('Series name', `series.${s.id}.name`, s.name, 'w2')}${field('Year', `series.${s.id}.year`, s.year)}${field('Medium', `series.${s.id}.medium`, s.medium)}
        ${field('Sheet or print size', `series.${s.id}.sheet`, s.sheet)}${field('Edition size', `series.${s.id}.edition`, s.edition, '', 'input', 'Shown as “Edition of …”. Leave empty if none.')}
        <div class="field w2"><span class="m muted">Visibility</span><label class="check"><input type="checkbox" data-bind="series.${esc(s.id)}.published" ${s.published !== false ? 'checked' : ''}> Show on the website</label></div>
        ${field('Introduction', `series.${s.id}.intro`, s.intro, 'w4', 'textarea')}
        <div class="section-title"><span class="m">Works · ${s.works.length}</span><label class="btn" for="up">Add images<input id="up" type="file" accept="image/*" multiple hidden data-upload></label></div>
      </div>
      <div class="drop" data-drop>Drop images here. They are resized for the web (2400 px long edge) before upload; your originals stay on your device.</div>
      <div class="works">${cards}</div></div>`;
  }
  function renderConnect(err = '') {
    const c = A.cfg || {};
    app.innerHTML = `<form class="connect" data-form="connect"><div class="head"><span class="c">P</span><span class="t">Connect the portal</span></div><div class="body">
      <ol><li>On GitHub: Settings › Developer settings › Fine-grained tokens › Generate new token.</li>
      <li>Repository access: only <b>${esc(c.repo || 'website')}</b>. Permissions: Contents, read and write. Expiry: 1 year.</li>
      <li>Paste it below. It stays in this browser; do this once per device.</li></ol>
      <div class="field"><label for="k-owner">GitHub account</label><input id="k-owner" name="owner" value="${esc(c.owner || '')}" required></div>
      <div class="field"><label for="k-repo">Repository</label><input id="k-repo" name="repo" value="${esc(c.repo || '')}" required></div>
      <div class="field"><label for="k-token">Access token</label><input id="k-token" name="token" type="password" autocomplete="off" required></div>
      ${err ? `<p class="err">${esc(err)}</p>` : ''}
      <button class="btn primary" type="submit">Connect</button></div></form>`;
  }

  // ---------- images
  async function resize(file, max, q) {
    const url = URL.createObjectURL(file);
    try {
      const im = new Image(); im.src = url; await im.decode();
      const s = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight));
      const w = Math.round(im.naturalWidth * s), h = Math.round(im.naturalHeight * s);
      const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
      const cx = cv.getContext('2d'); cx.imageSmoothingQuality = 'high'; cx.drawImage(im, 0, 0, w, h);
      const blob = await new Promise((res) => cv.toBlob(res, 'image/jpeg', q));
      return { blob, w, h };
    } finally { URL.revokeObjectURL(url); }
  }
  const blobToB64 = (blob) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1]); r.onerror = rej; r.readAsDataURL(blob); });
  async function addImages(files) {
    const s = getSeries(A.view); if (!s) return;
    const list = [...files].filter((f) => f.type.startsWith('image/') || /\.(heic|heif)$/i.test(f.name));
    let done = 0, failed = [];
    for (const f of list) {
      setStatus(`Preparing image ${done + 1} of ${list.length}…`);
      try {
        const big = await resize(f, 2400, 0.86); const th = await resize(f, 800, 0.8);
        const id = uid(); const file = `images/${s.id}/${id}.jpg`; const thumb = `images/${s.id}/${id}-t.jpg`;
        A.pending.set(file, { b64: await blobToB64(big.blob), url: URL.createObjectURL(big.blob) });
        A.pending.set(thumb, { b64: await blobToB64(th.blob), url: URL.createObjectURL(th.blob) });
        s.works.push({ id, file, thumb, w: big.w, h: big.h, caption: '', alt: s.name || '' });
      } catch (e) { failed.push(f.name); }
      done++;
    }
    render();
    failed.length ? setStatus(`Could not read ${failed.join(', ')}. Export as JPEG or PNG and try again.`, 'warn') : setStatus(`${done} image${done === 1 ? '' : 's'} ready. Publish to put them online.`);
  }
  function dropPaths(w) {
    [w.file, w.thumb, w.video].filter(Boolean).forEach((p) => { if (A.pending.has(p)) A.pending.delete(p); else A.del.add(p); });
  }

  // ---------- publish (one commit)
  async function publish() {
    if (A.busy || !dirty()) return;
    A.busy = true; updateBar();
    try {
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          setStatus('Uploading…');
          const ref = await api(`${repo()}/git/ref/heads/${encodeURIComponent(A.cfg.branch)}`);
          const head = ref.object.sha;
          const commit = await api(`${repo()}/git/commits/${head}`);
          const tree = [{ path: 'content/site.json', mode: '100644', type: 'blob', content: JSON.stringify(A.content, null, 2) + '\n' }];
          let n = 0;
          for (const [path, p] of A.pending) {
            n++; setStatus(`Uploading image ${Math.ceil(n / 2)} of ${A.pending.size / 2}…`);
            if (!p.sha) p.sha = (await api(`${repo()}/git/blobs`, { method: 'POST', body: { content: p.b64, encoding: 'base64' } })).sha;
            tree.push({ path, mode: '100644', type: 'blob', sha: p.sha });
          }
          if (A.del.size) {
            const full = await api(`${repo()}/git/trees/${commit.tree.sha}?recursive=1`);
            const have = new Set(full.tree.map((t) => t.path));
            A.del.forEach((path) => { if (have.has(path)) tree.push({ path, mode: '100644', type: 'blob', sha: null }); });
          }
          setStatus('Publishing…');
          const t = await api(`${repo()}/git/trees`, { method: 'POST', body: { base_tree: commit.tree.sha, tree } });
          const c = await api(`${repo()}/git/commits`, { method: 'POST', body: { message: 'Update website content from the portal', tree: t.sha, parents: [head] } });
          await api(`${repo()}/git/refs/heads/${encodeURIComponent(A.cfg.branch)}`, { method: 'PATCH', body: { sha: c.sha } });
          A.pending.forEach((p, path) => A.previews.set(path, p.url));
          A.pending.clear(); A.del.clear(); A.orig = JSON.stringify(A.content);
          setStatus('Published. The live site updates in about a minute.', 'ok');
          toast('Published. The live site updates in about a minute. <a href="../" target="_blank" rel="noopener">View site ↗</a>');
          return;
        } catch (e) { if (e.status === 422 && attempt === 0) continue; throw e; }
      }
    } catch (e) {
      setStatus(e.status === 401 || e.status === 403 ? 'GitHub refused the token. Check it in Settings (Contents: read and write on this repository).' : 'Publishing failed: ' + e.message + '. Nothing was changed online; try again.', 'warn');
    } finally { A.busy = false; render(); }
  }
  function toast(html) { const t = document.createElement('div'); t.className = 'toast'; t.innerHTML = html; document.body.appendChild(t); setTimeout(() => t.remove(), 7000); }

  // ---------- events
  app.addEventListener('input', (e) => {
    const el = e.target;
    if (el.dataset.bind) {
      setPath(el.dataset.bind, el.type === 'checkbox' ? el.checked : el.value);
      if (/^series\.[^.]+\.name$/.test(el.dataset.bind)) { const id = el.dataset.bind.split('.')[1]; const l = document.querySelector(`[data-label="${CSS.escape(id)}"]`); if (l) l.textContent = el.value || 'Untitled'; }
      updateBar();
    }
  });
  app.addEventListener('change', (e) => {
    if (e.target.matches('[data-upload]')) { addImages(e.target.files); e.target.value = ''; }
    if (e.target.type === 'checkbox' && e.target.dataset.bind) render();
  });
  app.addEventListener('submit', async (e) => {
    e.preventDefault(); const f = e.target;
    if (f.dataset.form === 'connect') {
      const d = new FormData(f);
      A.cfg = { ...(A.cfg || {}), owner: d.get('owner').trim(), repo: d.get('repo').trim(), branch: (A.cfg && A.cfg.branch) || 'main', token: d.get('token').trim() };
      try {
        const r = await api(repo());
        if (r.permissions && !r.permissions.push) throw new Error('This token can read but not write to the repository.');
        saveCfg(); await loadContent(); render();
      } catch (err) { renderConnect(err.status === 401 ? 'GitHub did not accept that token.' : err.status === 404 ? 'Repository not found, or the token has no access to it.' : err.message); }
    }
    if (f.dataset.form === 'newseries') {
      const name = new FormData(f).get('name').trim(); if (!name) return;
      let id = slug(name); let k = 2; while (getSeries(id)) id = slug(name) + '-' + k++;
      A.content.series.push({ id, name, year: String(new Date().getFullYear()), medium: '', sheet: '', edition: '', intro: '', published: false, works: [] });
      A.view = id; render(); setStatus('New series added (hidden until you tick “Show on the website”).');
    }
  });
  app.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const act = b.dataset.act; const s = getSeries(A.view);
    if (act === 'view') { A.view = b.dataset.id; render(); }
    if (act === 'publish') publish();
    if (act === 'discard' && confirm('Discard all unpublished changes?')) { await loadContent(); render(); }
    if (act === 'smove' && s) { const l = A.content.series; const i = l.indexOf(s); const j = i + +b.dataset.d; if (j >= 0 && j < l.length) { l.splice(i, 1); l.splice(j, 0, s); render(); } }
    if (act === 'sdel' && s && confirm(`Delete the series “${s.name}” and its ${s.works.length} images from the website?`)) { s.works.forEach(dropPaths); A.content.series.splice(A.content.series.indexOf(s), 1); A.view = 'site'; render(); }
    if (act === 'wmove' && s) { const i = s.works.findIndex((w) => w.id === b.dataset.id); const j = i + +b.dataset.d; if (j >= 0 && j < s.works.length) { const [w] = s.works.splice(i, 1); s.works.splice(j, 0, w); render(); } }
    if (act === 'wdel' && s) { const i = s.works.findIndex((w) => w.id === b.dataset.id); if (i >= 0) { dropPaths(s.works[i]); s.works.splice(i, 1); render(); } }
    if (act === 'savecfg') {
      document.querySelectorAll('[data-cfg]').forEach((el) => { if (el.dataset.cfg !== 'token' || el.value.trim()) A.cfg[el.dataset.cfg] = el.value.trim(); });
      saveCfg();
      try { await loadContent(); A.view = 'site'; render(); } catch (err) { setStatus('Could not load with these settings: ' + err.message, 'warn'); }
    }
    if (act === 'signout' && confirm('Remove the saved token from this browser?')) { A.cfg.token = ''; saveCfg(); A.content = null; render(); }
  });
  app.addEventListener('dragover', (e) => { const d = e.target.closest('[data-drop]'); if (d) { e.preventDefault(); d.classList.add('over'); } });
  app.addEventListener('dragleave', (e) => { const d = e.target.closest('[data-drop]'); if (d) d.classList.remove('over'); });
  app.addEventListener('drop', (e) => { const d = e.target.closest('[data-drop]'); if (d) { e.preventDefault(); d.classList.remove('over'); addImages(e.dataTransfer.files); } });
  window.addEventListener('beforeunload', (e) => { if (A.content && dirty()) { e.preventDefault(); e.returnValue = ''; } });

  // ---------- start
  (async () => {
    let def = { owner: '', repo: '', branch: 'main' };
    try { def = { ...def, ...(await (await fetch('config.json', { cache: 'no-cache' })).json()) }; } catch (e) {}
    A.cfg = { ...def, ...(loadCfg() || {}) };
    if (!A.cfg.token) return render();
    try { await loadContent(); } catch (e) { return renderConnect(e.status === 401 ? 'The saved token is no longer accepted. Paste a new one.' : 'Could not reach GitHub: ' + e.message); }
    render();
  })();
})();
