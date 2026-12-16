// Michal Wojtkiewicz: site (approved design, December 2026). Content comes from content/site.json, written by Studio and the /admin portal.
(() => {
      const V = 3;
  document.body.classList.add('v3', 't-s', 'f-a', 'sub-c');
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
  let SITE = null, SHOP = [], P = [], works = [], off = () => {}, seen = false;

  // ------------------------------------------------------------ data
  fetch('content/site.json', { cache: 'no-cache' }).then((r) => r.json()).then((d) => {
    SITE = d.site; SHOP = d.shop || [];
    // projects are the published series that have works
    P = d.series.filter((s) => s.published !== false && s.works && s.works.length).map((s) => ({ id: s.id, name: s.name, year: s.year || '', size: s.size || s.sheet || '', edition: s.edition || '', intro: /^\s*\[placeholder/i.test(s.intro || '') ? '' : (s.intro || ''), works: s.works }));
    let n = 0;
    P.forEach((p, pi) => { p.n = pi + 1; p.works.forEach((w, i) => { w.n = ++n; w.p = p; w.i = i; w.title = w.caption || `${p.name} ${String(i + 1).padStart(2, '0')}`; }); works.push(...p.works); });
    document.querySelectorAll('.side .ig').forEach((x) => { x.href = 'https://instagram.com/' + (SITE.instagram || '').replace(/^@/, ''); });
    const ig = document.getElementById('ig'); ig.href = 'https://instagram.com/' + (SITE.instagram || '').replace(/^@/, '');
    document.querySelectorAll('.note').forEach((x) => { x.innerHTML = `© ${new Date().getFullYear()} Michal Wojtkiewicz<br>Made in Scotland`; });
    route();
  });
  addEventListener('hashchange', route);
  document.getElementById('menu').addEventListener('click', (e) => { const o = side.classList.toggle('open'); e.currentTarget.setAttribute('aria-expanded', o); });
  document.addEventListener('contextmenu', (e) => { if (e.target.closest('img')) e.preventDefault(); });

  // ------------------------------------------------------------ router
  function route() {
    if (!P.length) return;
    off(); off = () => {};
    side.classList.remove('open', 'on-film'); setWipe(1); document.getElementById('menu').setAttribute('aria-expanded', 'false');
    if (/^#\/series\//.test(location.hash)) { location.replace(location.hash.replace('#/series/', '#/p/')); return; }
    const [r, a, b] = location.hash.replace(/^#\/?/, '').split('/');
    const splash = !r && !seen; seen = true;
    const sec = r === 'p' || !r ? 'work' : r;
    document.querySelectorAll('.side nav a').forEach((x) => { if (x.dataset.r === sec) x.setAttribute('aria-current', 'page'); else x.removeAttribute('aria-current'); });
    document.body.classList.toggle('is-home', splash);
    if (r === 'p' && a) project(decodeURIComponent(a), b && decodeURIComponent(b)); else if (r === 'shop') shop(); else if (r === 'about') about(); else if (r === 'contact') contact(); else home(splash);
    if (!splash) scrollTo(0, 0);
    const t = { p: P.find((x) => x.id === a)?.name, shop: 'Shop', about: 'About', contact: 'Contact' }[r];
    document.title = t ? `${t}, Michal Wojtkiewicz` : 'Michal Wojtkiewicz';
  }
  const foot = () => '';

  // ------------------------------------------------------------ home: film, then one cell per project
  function home(splash) {
    const cellsOnly = () => { const c = P.map((p) => `<a class="cell" href="#/p/${esc(p.id)}"><span class="mono n">${num(p.n)}</span><img src="${esc(p.works[0].thumb || p.works[0].file)}" alt="${esc(p.name)}" loading="lazy"><span class="t">${esc(p.name)}</span></a>`); const pad = (3 - (c.length % 3)) % 3; for (let k = 0; k < pad; k++) c.push('<div class="cell blank"></div>'); return `<div class="grid">${c.join('')}</div>`; };
    if (!splash) { main.innerHTML = `<div class="sheet top">${cellsOnly()}</div>`; return; }
    const film = `<div class="film" id="film" aria-hidden="true"><video autoplay muted loop playsinline poster="${esc(SITE.filmPoster || 'assets/film.jpg')}" preload="auto"><source src="${esc(SITE.film || 'assets/film.mp4')}" type="video/mp4"></video>
      ${V === 3 ? `<p class="statement"><b>${esc((SITE.about || '').split('\n')[0])}</b>${esc((SITE.about || '').split('\n').filter(Boolean)[1] || '')}</p>` : ''}
      <span class="mono film-cap">${esc(SITE.filmCaption || '')}</span><button class="mono film-scroll" id="down">Scroll</button></div>`;
    const cells = P.map((p) => `<a class="cell" href="#/p/${esc(p.id)}"><span class="mono n">${num(p.n)}</span><img src="${esc(p.works[0].thumb || p.works[0].file)}" alt="${esc(p.name)}" loading="lazy"><span class="t">${esc(p.name)}</span></a>`);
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
        // the sheet covers the film; the film itself does not fade
        const hidden = y > H * 1.1; if (hidden && !vid.paused) vid.pause(); else if (!hidden && vid.paused && !reduced) vid.play().catch(() => {});
      });
    };
    addEventListener('scroll', onScroll, { passive: true }); addEventListener('resize', onScroll); onScroll(); if (reduced) vid.pause();
    off = () => { removeEventListener('scroll', onScroll); removeEventListener('resize', onScroll); };
  }

  // ------------------------------------------------------------ project page: one portrait, or two landscapes side by side
  const pic = (w, big) => w.video ? `<video src="${esc(w.video)}" poster="${esc(w.file)}" muted loop playsinline autoplay aria-label="${esc(w.title)}"></video>` : `<img src="${esc(big ? w.file : w.thumb || w.file)}" alt="${esc(w.alt || w.title)}" loading="lazy">`;
  function views(p) {
    return p.works.map((w) => [w]);
  }
  function project(id, wid) {
    const p = P.find((x) => x.id === id); if (!p) { location.hash = '#/work'; return; }
    const vs = views(p); let at = Math.max(0, vs.findIndex((v) => v[0].id === wid)); const next = P[p.n % P.length];
    main.innerHTML = `<header class="ph"><span class="mono">${num(p.n)}</span><h1>${esc(p.name)}</h1><a class="back" href="#/work">All work</a></header>
      <section class="stage" id="stage" aria-label="${esc(p.name)}, works"></section>
      <div class="strip" id="strip" aria-label="All works in the project">${p.works.map((w) => `<button data-id="${esc(w.id)}" aria-label="${esc(w.title)}"><img src="${esc(w.thumb)}" alt="" loading="lazy"></button>`).join('')}</div>
      <section class="text2"><div class="cols">${p.intro.split(/\n+/).filter(Boolean).map((t) => `<p>${esc(t)}</p>`).join('')}</div>
        <aside><dl class="meta">${[['Year', p.year], ['Size', p.size], ['Edition', p.edition ? `of ${p.edition}` : ''], ['Works', p.works.length]].filter((r) => r[1] !== '' && r[1] != null).map((r) => `<dt>${r[0]}</dt><dd>${esc(r[1])}</dd>`).join('')}</dl>
        <p class="more">${SHOP.some((x) => x.series === p.id) ? '<a href="#/shop">Editions in the shop</a><br>' : ''}<a href="#/p/${esc(next.id)}">Next: ${esc(next.name)}</a></p></aside></section>${foot()}`;
    const stage = document.getElementById('stage'), strip = document.getElementById('strip');
    const paint = () => {
      if (phone()) {
        stage.innerHTML = p.works.map((w) => `<figure data-n="${w.n}">${pic(w, true)}</figure>`).join('');
        stage.querySelectorAll('figure').forEach((fg) => fg.addEventListener('click', () => openWork(works.find((w) => w.n === +fg.dataset.n))));
        return;
      }
      const v = vs[at];
      stage.innerHTML = `<div class="views">${v.map((w) => `<figure>${pic(w, true)}</figure>`).join('')}</div>
        <span class="mono count">${at + 1} / ${vs.length}</span>
        ${vs.length > 1 ? '<button class="third prev" aria-label="Previous"></button><button class="third next" aria-label="Next"></button>' : ''}
        <button class="third zoom${vs.length > 1 ? '' : ' all'}" data-n="${v[0].n}" aria-label="View larger"></button>`;
      strip.querySelectorAll('button').forEach((b) => b.setAttribute('aria-current', String(v.some((w) => w.id === b.dataset.id))));
      stage.querySelector('.prev')?.addEventListener('click', () => go(-1)); stage.querySelector('.next')?.addEventListener('click', () => go(1));
      stage.querySelector('.zoom').addEventListener('click', (e) => openWork(works.find((w) => w.n === +e.currentTarget.dataset.n)));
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
    const box = document.querySelector('#lb .pic'); box.innerHTML = w.video ? `<video src="${esc(w.video)}" poster="${esc(w.file)}" controls autoplay muted loop playsinline></video>` : `<img id="lb-img" src="${esc(w.file)}" alt="${esc(w.alt || w.title)}">`;
    document.getElementById('lb-n').textContent = num(w.n);
    document.getElementById('lb-det').innerHTML = `<h2>${esc(w.title)}</h2><dl>${[['Project', w.p.name], ['Year', w.p.year], ['Size', w.p.size]].filter((r) => r[1]).map((r) => `<dt>${r[0]}</dt><dd>${esc(r[1])}</dd>`).join('')}</dl><a class="btn ghost" href="#/p/${esc(w.p.id)}">View the project</a>`;
    lb.classList.add('open'); document.getElementById('lb-x').focus();
  }
  const closeLb = () => { lb.classList.remove('open'); const v = lb.querySelector('video'); if (v) v.pause(); };
  document.getElementById('lb-x').addEventListener('click', closeLb);
  lb.addEventListener('click', (e) => { if (e.target.closest('a') || (e.target.closest('.pic') && !e.target.closest('video'))) closeLb(); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape') closeLb(); });

  // ------------------------------------------------------------ shop: editions only
  function shop() {
    const items = SHOP.map((x) => ({ ...x, w: works.find((w) => w.p.id === x.series && (!x.work || w.id === x.work)) })).filter((x) => x.w);
    main.innerHTML = `<header class="page-h"><h1>Shop</h1><p>Editions only: signed works in small numbers, each with a certificate.</p></header>
      ${items.length ? `<div class="shop">${items.map((x) => `<article class="ed"><a class="pic" href="#/p/${esc(x.w.p.id)}/${esc(x.w.id)}"><img src="${esc(x.w.thumb || x.w.file)}" alt="${esc(x.w.title)}" loading="lazy"></a>
        <div class="info"><h2>${esc(x.title || x.w.title)}</h2>${x.edition ? `<div class="row"><span class="mono">Edition</span><span>${esc(x.edition)}</span></div>` : ''}${x.size || x.w.p.size ? `<div class="row"><span class="mono">Size</span><span>${esc(x.size || x.w.p.size)}</span></div>` : ''}${x.price ? `<div class="row"><span class="mono">Price</span><span>${esc(x.price)}</span></div>` : ''}
        ${x.url ? `<a class="btn" href="${esc(x.url)}" target="_blank" rel="noopener">Buy</a>` : `<a class="btn ghost" href="#/contact/${encodeURIComponent(x.title || x.w.title)}">Ask about this edition</a>`}</div></article>`).join('')}</div>`
      : '<p class="shop-empty">The first editions will be listed here soon. To ask about a work in the meantime, use the contact page.</p>'}`;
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
