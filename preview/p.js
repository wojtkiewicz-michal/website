// Website redesign preview, round 2.
// URL options to compare: v = splash (1: sheet over film, 3: film behind everything), t = title size (s, m, l), f = title font (a, b, c).
(() => {
  const Q = new URLSearchParams(location.search);
  const pick = (k, vals, d) => (vals.includes(Q.get(k)) ? Q.get(k) : d);
  const opt = { sub: pick('sub', ['a', 'b', 'c'], 'c') };
  const V = 3;
  document.body.classList.add('v3', 't-s', 'f-a', 'sub-' + opt.sub);
  // light / dark, remembered on this device
  const modeBtn = document.getElementById('mode');
  const setMode = (m) => { document.documentElement.dataset.theme = m; modeBtn.setAttribute('aria-pressed', String(m === 'dark')); document.querySelectorAll('.mode span').forEach((x) => { x.textContent = m === 'dark' ? 'Light' : 'Dark'; }); try { localStorage.setItem('site.mode', m); } catch {} };
  let saved = 'light'; try { saved = localStorage.getItem('site.mode') || 'light'; } catch {}
  setMode(saved);
  modeBtn.addEventListener('click', () => setMode(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'));
  const main = document.getElementById('main'), side = document.getElementById('side');
  // a light copy of the column sits under it on the film; the real column is revealed from the left as its sheet slides in,
  // so the type is grey over the sheet and light over the film, split exactly at the sheet's edge
  const ghost = side.cloneNode(true); ghost.id = 'side-ghost'; ghost.classList.add('ghost'); ghost.setAttribute('aria-hidden', 'true');
  ghost.querySelectorAll('[id]').forEach((n) => n.removeAttribute('id')); ghost.querySelectorAll('a, button').forEach((n) => n.setAttribute('tabindex', '-1'));
  side.after(ghost);
  ghost.querySelector('.mode').addEventListener('click', () => document.getElementById('mode').click());
  const setWipe = (k) => document.documentElement.style.setProperty('--wipe', String(k));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const phone = () => matchMedia('(max-width: 899px)').matches;
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const num = (n) => 'N°' + String(n).padStart(3, '0');
  let SITE = null, P = [], works = [], off = () => {};

  // ------------------------------------------------------------ comparison panel
  const panel = document.getElementById('opts');
  const link = (k, v) => { const o = { ...opt, [k]: v }; return `?sub=${o.sub}${location.hash}`; };
  const drawPanel = () => {
    const row = (k, label, vals) => `<div><span>${label}</span>${vals.map(([v, l]) => `<a href="${link(k, v)}" ${opt[k] === v ? 'aria-current="true"' : ''}>${l}</a>`).join('')}</div>`;
    panel.innerHTML = row('sub', 'Subtitle', [['a', 'A'], ['b', 'B'], ['c', 'C']]);
  };

  // ------------------------------------------------------------ data: placeholder projects, site text from the live site
  Promise.all([fetch('../content/site.json', { cache: 'no-cache' }).then((r) => r.json()), fetch('art/projects.json').then((r) => r.json())]).then(([site, projects]) => {
    SITE = site.site; P = projects; let n = 0;
    P.forEach((p, pi) => { p.n = pi + 1; p.works.forEach((w, i) => { w.n = ++n; w.p = p; w.i = i; w.title = `${p.name} ${String(i + 1).padStart(2, '0')}`; }); works.push(...p.works); });
    document.querySelectorAll('.side .ig').forEach((x) => { x.href = 'https://instagram.com/' + (SITE.instagram || '').replace(/^@/, ''); });
    const ig = document.getElementById('ig'); ig.href = 'https://instagram.com/' + (SITE.instagram || '').replace(/^@/, '');
    document.querySelectorAll('.note').forEach((x) => { x.innerHTML = `© ${new Date().getFullYear()} Michal Wojtkiewicz<br>Made in Scotland`; });
    route();
  });
  addEventListener('hashchange', route);
  document.getElementById('menu').addEventListener('click', (e) => { const o = side.classList.toggle('open'); e.currentTarget.setAttribute('aria-expanded', o); });
  document.addEventListener('contextmenu', (e) => { if (e.target.closest('img')) e.preventDefault(); });

  // placeholder text: four paragraphs, so the two columns can be judged
  const text = (p) => [
    `${p.name} began as a single rule and a question about what it would do if left alone for long enough. Each work in the series is the record of that rule running on a different day, with a different seed, on a different sheet.`,
    `The drawings are made in code and then made physical: plotted in ink, layer by layer, colour by colour, so that each pass of the pen can be seen and the order of the marks remains legible. Small accidents of the machine are kept rather than corrected.`,
    `What interests me is the point at which a system stops looking like a system and starts to look like weather, or growth, or light through leaves. The series moves towards that point and then steps back from it, work by work.`,
    `Placeholder text: this paragraph and the three above stand in for the project's own description, which will come from the portal. It is here to show how a longer text settles across two columns and how the page ends.`,
  ];

  // ------------------------------------------------------------ router
  function route() {
    if (!P.length) return;
    off(); off = () => {}; drawPanel();
    side.classList.remove('open', 'on-film'); setWipe(1); document.getElementById('menu').setAttribute('aria-expanded', 'false');
    const [r, a] = location.hash.replace(/^#\/?/, '').split('/');
    document.querySelectorAll('.side nav a').forEach((x) => { if (x.dataset.r === (r === 'p' ? '' : r || '')) x.setAttribute('aria-current', 'page'); else x.removeAttribute('aria-current'); });
    if (r === 'p' && a) project(a); else if (r === 'shop') shop(); else if (r === 'about') about(); else if (r === 'contact') contact(); else home();
    if (r) scrollTo(0, 0);
  }
  const foot = () => '';

  // ------------------------------------------------------------ home: film, then one cell per project
  function home() {
    const film = `<div class="film" id="film" aria-hidden="true"><video autoplay muted loop playsinline poster="film.jpg" preload="auto"><source src="film.mp4" type="video/mp4"></video>
      ${V === 3 ? `<p class="statement"><b>${esc((SITE.about || '').split('\n')[0])}</b>${esc((SITE.about || '').split('\n').filter(Boolean)[1] || '')}</p>` : ''}
      <span class="mono film-cap">Mechanical Murmuration, 2026 (stand-in film)</span><button class="mono film-scroll" id="down">Scroll</button></div>`;
    const cells = P.map((p) => `<a class="cell" href="#/p/${esc(p.id)}"><span class="mono n">${num(p.n)}</span><img src="${esc(p.works[0].thumb)}" alt="${esc(p.name)}" loading="lazy"><span class="t">${esc(p.name)}</span></a>`);
    const pad = (3 - (cells.length % 3)) % 3; for (let k = 0; k < pad; k++) cells.push('<div class="cell blank"></div>');
    main.innerHTML = `${film}<div class="spacer"></div><div class="sheet" id="sheet"><div class="grid">${cells.join('')}</div>${foot()}</div>`;
    const f = document.getElementById('film'), vid = f.querySelector('video');
    document.getElementById('down').addEventListener('click', () => document.getElementById('sheet').scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' }));
    let ticking = false;
    const onScroll = () => {
      if (ticking) return; ticking = true;
      requestAnimationFrame(() => {
        ticking = false; const y = scrollY, H = innerHeight;
        if (phone()) { f.style.opacity = ''; setWipe(1); return; }
        // the column's sheet travels in from the left exactly as the gallery rises: both arrive when the gallery reaches the top
        const k = Math.min(1, Math.max(0, y / H));
        setWipe(k.toFixed(4));
        f.style.opacity = String(Math.max(0, 1 - y / (H * 0.9)).toFixed(3));
        const hidden = y > H * 1.1; if (hidden && !vid.paused) vid.pause(); else if (!hidden && vid.paused && !reduced) vid.play().catch(() => {});
      });
    };
    addEventListener('scroll', onScroll, { passive: true }); addEventListener('resize', onScroll); onScroll(); if (reduced) vid.pause();
    off = () => { removeEventListener('scroll', onScroll); removeEventListener('resize', onScroll); };
  }

  // ------------------------------------------------------------ project page: one portrait, or two landscapes side by side
  function views(p) {
    const land = (w) => w.w > w.h * 1.05, v = []; let i = 0;
    while (i < p.works.length) { const w = p.works[i]; if (land(w) && p.works[i + 1] && land(p.works[i + 1])) { v.push([w, p.works[i + 1]]); i += 2; } else { v.push([w]); i += 1; } }
    return v;
  }
  function project(id) {
    const p = P.find((x) => x.id === id); if (!p) { location.hash = '#/'; return; }
    const vs = views(p); let at = 0; const next = P[p.n % P.length];
    main.innerHTML = `<header class="ph"><span class="mono">${num(p.n)}</span><h1>${esc(p.name)}</h1><a class="back" href="#/">All work</a></header>
      <section class="stage" id="stage" aria-label="${esc(p.name)}, works"></section>
      <div class="strip" id="strip" aria-label="All works in the project">${p.works.map((w) => `<button data-id="${esc(w.id)}" aria-label="${esc(w.title)}"><img src="${esc(w.thumb)}" alt="" loading="lazy"></button>`).join('')}</div>
      <section class="text2"><div class="cols">${text(p).map((t) => `<p>${esc(t)}</p>`).join('')}</div>
        <aside><dl class="meta">${[['Year', p.year], ['Size', p.size], ['Works', p.works.length]].map((r) => `<dt>${r[0]}</dt><dd>${esc(r[1])}</dd>`).join('')}</dl>
        <p class="more"><a href="#/shop">Editions in the shop</a><br><a href="#/p/${esc(next.id)}">Next: ${esc(next.name)}</a></p></aside></section>${foot()}`;
    const stage = document.getElementById('stage'), strip = document.getElementById('strip');
    const paint = () => {
      if (phone()) {
        stage.innerHTML = p.works.map((w) => `<figure><img src="${esc(w.file)}" alt="${esc(w.title)}" data-n="${w.n}" loading="lazy"></figure>`).join('');
        stage.querySelectorAll('img').forEach((im) => im.addEventListener('click', () => openWork(works.find((w) => w.n === +im.dataset.n))));
        return;
      }
      const v = vs[at];
      stage.innerHTML = `<div class="views">${v.map((w) => `<figure><img src="${esc(w.file)}" alt="${esc(w.title)}"></figure>`).join('')}</div>
        <span class="mono count">${at + 1} / ${vs.length}</span>
        ${vs.length > 1 ? '<button class="half prev" aria-label="Previous"></button><button class="half next" aria-label="Next"></button>' : ''}
        <button class="mono full" data-n="${v[0].n}">View larger</button>`;
      strip.querySelectorAll('button').forEach((b) => b.setAttribute('aria-current', String(v.some((w) => w.id === b.dataset.id))));
      stage.querySelector('.prev')?.addEventListener('click', () => go(-1)); stage.querySelector('.next')?.addEventListener('click', () => go(1));
      stage.querySelector('.full').addEventListener('click', (e) => openWork(works.find((w) => w.n === +e.currentTarget.dataset.n)));
    };
    const go = (d) => { at = (at + d + vs.length) % vs.length; paint(); };
    strip.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; if (phone()) { openWork(p.works.find((w) => w.id === b.dataset.id)); return; } at = vs.findIndex((v) => v.some((w) => w.id === b.dataset.id)); paint(); });
    const key = (e) => { if (document.getElementById('lb').classList.contains('open')) return; if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1); };
    addEventListener('keydown', key); off = () => removeEventListener('keydown', key);
    paint();
  }

  // ------------------------------------------------------------ full-screen view; on phones it carries the details
  const lb = document.getElementById('lb');
  function openWork(w) {
    if (!w) return;
    document.getElementById('lb-img').src = w.file; document.getElementById('lb-img').alt = w.title;
    document.getElementById('lb-n').textContent = num(w.n);
    document.getElementById('lb-det').innerHTML = `<h2>${esc(w.title)}</h2><dl>${[['Project', w.p.name], ['Year', w.p.year], ['Size', w.p.size]].map((r) => `<dt>${r[0]}</dt><dd>${esc(r[1])}</dd>`).join('')}</dl><a class="btn ghost" href="#/p/${esc(w.p.id)}">View the project</a>`;
    lb.classList.add('open'); document.getElementById('lb-x').focus();
  }
  const closeLb = () => lb.classList.remove('open');
  document.getElementById('lb-x').addEventListener('click', closeLb);
  lb.addEventListener('click', (e) => { if (e.target.closest('a')) closeLb(); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape') closeLb(); });

  // ------------------------------------------------------------ shop: editions only
  function shop() {
    const pick = [P[2].works[0], P[0].works[2], P[7].works[1]];
    main.innerHTML = `<header class="page-h"><h1>Shop</h1><p>Editions only: signed plots and prints in small numbers, each with a certificate. Works elsewhere on the site are not for sale unless they appear here.</p></header>
      <div class="shop">${pick.map((w, i) => `<article class="ed"><a class="pic" href="#/p/${esc(w.p.id)}"><span class="mono sample">Sample listing</span><img src="${esc(w.thumb)}" alt="${esc(w.title)}" loading="lazy"></a>
        <div class="info"><h2>${esc(w.title)}</h2><div class="row"><span class="mono">Edition</span><span>of ${[10, 15, 5][i]}</span></div><div class="row"><span class="mono">Size</span><span>${esc(w.p.size)}</span></div><div class="row"><span class="mono">Price</span><span>set in Studio</span></div>
        <a class="btn ghost" href="#/contact/${encodeURIComponent(w.title)}">Ask about this edition</a></div></article>`).join('')}</div>${foot()}`;
  }

  // ------------------------------------------------------------ about and contact (no address shown; the form opens an email to it)
  function about() {
    const ps = (SITE.about || '').split(/\n+/).filter(Boolean);
    main.innerHTML = `<header class="page-h"><h1>About</h1></header><div class="about">${ps.map((t) => `<p>${esc(t)}</p>`).join('')}</div>${foot()}`;
  }
  function contact() {
    const pre = decodeURIComponent(location.hash.split('/')[2] || '');
    main.innerHTML = `<header class="page-h"><h1>Contact</h1><p>For editions, commissions, exhibitions and collaborations.</p></header>
      <form class="form" id="f" novalidate>
        <label><span class="mono">Name</span><input name="name" autocomplete="name" required></label>
        <label><span class="mono">Email</span><input name="email" type="email" autocomplete="email" required></label>
        <label><span class="mono">About</span><select name="type"><option${pre ? ' selected' : ''}>An edition</option><option>A commission</option><option>An exhibition</option><option>Something else</option></select></label>
        <label><span class="mono">Message</span><textarea name="msg" required>${pre ? esc(`I'm interested in ${pre}.`) : ''}</textarea></label>
        <span class="err" id="err" role="alert"></span><div><button class="btn" type="submit">Send enquiry</button></div></form>${foot()}`;
    const f = document.getElementById('f'), err = document.getElementById('err');
    f.addEventListener('submit', (e) => {
      e.preventDefault(); const d = Object.fromEntries(new FormData(f));
      if (!d.name || !/^\S+@\S+\.\S+$/.test(d.email) || !d.msg) { err.textContent = 'Add your name, a valid email and a message.'; return; }
      location.href = `mailto:${SITE.email}?subject=${encodeURIComponent(`${d.type}: ${d.name}`)}&body=${encodeURIComponent(`${d.msg}\n\n${d.name}\n${d.email}`)}`;
    });
    f.addEventListener('input', () => { err.textContent = ''; });
  }
})();
