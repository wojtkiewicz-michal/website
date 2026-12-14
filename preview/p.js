// Website redesign preview. ?v=1: the sheet of works slides over the film. ?v=3: the film sits behind everything.
(() => {
  const V = new URLSearchParams(location.search).get('v') === '3' ? 3 : 1;
  document.body.classList.add('v' + V);
  document.getElementById('sw' + V).setAttribute('aria-current', 'true');
  ['sw1', 'sw3'].forEach((id) => { const a = document.getElementById(id); a.href = a.getAttribute('href') + location.hash; });
  const main = document.getElementById('main'), side = document.getElementById('side');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const phone = () => matchMedia('(max-width: 899px)').matches;
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const src = (p) => '../' + p;
  let S = null, works = [], off = () => {};

  // ------------------------------------------------------------ data
  fetch('../content/site.json', { cache: 'no-cache' }).then((r) => r.json()).then((d) => {
    S = d; let n = 0;
    S.series = S.series.filter((s) => s.published !== false && s.works.length);
    S.series.forEach((s) => s.works.forEach((w, i) => { w.n = ++n; w.s = s; w.i = i; w.title = w.caption || `${s.name} ${String(i + 1).padStart(2, '0')}`; w.land = w.w > w.h * 1.05; works.push(w); }));
    const mail = document.getElementById('mail'); mail.textContent = S.site.email || 'Email';
    const ig = document.getElementById('ig'); ig.href = 'https://instagram.com/' + (S.site.instagram || '').replace(/^@/, '');
    route();
  });
  addEventListener('hashchange', route);
  document.getElementById('menu').addEventListener('click', (e) => { const o = side.classList.toggle('open'); e.currentTarget.setAttribute('aria-expanded', o); });
  document.addEventListener('contextmenu', (e) => { if (e.target.closest('img')) e.preventDefault(); });

  const intro = (s) => (s.intro && !/^\[Placeholder/.test(s.intro) ? s.intro : '');
  const facts = (s) => [s.year, s.medium].filter(Boolean).join(', ');
  const num = (n) => 'N°' + String(n).padStart(3, '0');

  // ------------------------------------------------------------ router
  function route() {
    if (!S) return;
    off(); off = () => {};
    side.classList.remove('open', 'on-film'); document.getElementById('menu').setAttribute('aria-expanded', 'false');
    const h = location.hash.replace(/^#\/?/, ''), [r, a, b] = h.split('/');
    document.querySelectorAll('.side nav a').forEach((x) => x.toggleAttribute('aria-current', x.dataset.r === (r === 's' ? '' : r)));
    document.querySelectorAll('.side nav a[aria-current]').forEach((x) => x.setAttribute('aria-current', 'page'));
    ['sw1', 'sw3'].forEach((id) => { const x = document.getElementById(id); x.href = '?v=' + id.slice(2) + location.hash; });
    if (r === 's' && a) project(a, b); else if (r === 'shop') shop(); else if (r === 'about') about(); else if (r === 'contact') contact(); else home();
    if (!(r === '' || r === undefined)) scrollTo(0, 0);
  }

  // ------------------------------------------------------------ home: film, then the ruled sheet of works
  function cellHTML(w) {
    return `<a class="cell" href="#/s/${esc(w.s.id)}/${esc(w.id)}" data-w="${w.n}"><span class="mono n">${num(w.n)}</span><span class="mono s">${esc(w.s.name)}</span><img src="${esc(src(w.thumb || w.file))}" alt="${esc(w.alt || w.title)}" loading="lazy"><span class="t">${esc(w.title)}</span></a>`;
  }
  const titleCell = (s, i) => `<div class="cell title-cell"><span class="mono">S.${String(i + 1).padStart(2, '0')}</span><div><h2>${esc(s.name)}</h2><p>${esc(facts(s))}${facts(s) ? ', ' : ''}${s.works.length} ${s.works.length === 1 ? 'work' : 'works'}</p><a class="go" href="#/s/${esc(s.id)}">Open the series</a></div></div>`;
  function home() {
    const film = `<div class="film" id="film" aria-hidden="true"><video autoplay muted loop playsinline poster="film.jpg" preload="auto"><source src="film.mp4" type="video/mp4"></video>
      ${V === 3 ? `<p class="statement"><b>${esc((S.site.about || '').split('\n')[0] || S.site.name)}</b>${esc((S.site.about || '').split('\n').filter(Boolean)[1] || '')}</p>` : ''}
      <span class="mono film-cap">Mechanical Murmuration, 2026 (stand-in film)</span><button class="mono film-scroll" id="down" aria-label="Scroll to the works">Scroll</button></div>`;
    let body = '';
    if (V === 1) {
      const cells = []; S.series.forEach((s, i) => { cells.push(titleCell(s, i)); s.works.forEach((w) => cells.push(cellHTML(w))); });
      const pad = (3 - (cells.length % 3)) % 3; for (let k = 0; k < pad; k++) cells.push('<div class="cell blank"></div>');
      body = `<div class="grid">${cells.join('')}</div>`;
    } else {
      body = S.series.map((s, i) => { const c = s.works.map(cellHTML); if (c.length % 2) c.push('<div class="cell blank"></div>'); return `<section class="series">${titleCell(s, i).replace('</h2>', `</h2>`)}<div class="grid">${c.join('')}</div></section>`; }).join('');
    }
    main.innerHTML = `${film}<div class="spacer"></div><div class="sheet" id="sheet">${body}</div>`;
    const f = document.getElementById('film'), vid = f.querySelector('video');
    document.getElementById('down').addEventListener('click', () => document.getElementById('sheet').scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' }));
    // the film drifts slower than the page (option 1) or fades as the works arrive (option 3)
    let ticking = false;
    const onScroll = () => {
      if (ticking) return; ticking = true;
      requestAnimationFrame(() => {
        ticking = false; const y = scrollY, H = innerHeight;
        if (phone()) { f.style.transform = ''; f.style.opacity = ''; side.classList.toggle('on-film', false); return; }
        if (V === 1) { f.style.transform = reduced ? '' : `translate3d(0, ${(-y * 0.4).toFixed(1)}px, 0)`; }
        else { f.style.opacity = String(Math.max(0, 1 - y / (H * 0.9)).toFixed(3)); side.classList.toggle('on-film', y < H * 0.55); }
        const hidden = y > H * 1.1; if (hidden && !vid.paused) vid.pause(); else if (!hidden && vid.paused && !reduced) vid.play().catch(() => {});
      });
    };
    addEventListener('scroll', onScroll, { passive: true }); addEventListener('resize', onScroll);
    onScroll(); if (reduced) vid.pause();
    off = () => { removeEventListener('scroll', onScroll); removeEventListener('resize', onScroll); };
    // on phones a work opens as its own sheet with details (E1)
    main.querySelectorAll('a.cell').forEach((a) => a.addEventListener('click', (e) => { if (!phone()) return; e.preventDefault(); openWork(works.find((w) => w.n === +a.dataset.w)); }));
  }

  // ------------------------------------------------------------ project page: views of one portrait or two landscapes
  function views(s) {
    const v = []; let i = 0;
    while (i < s.works.length) { const w = s.works[i]; if (w.land && s.works[i + 1]?.land) { v.push([w, s.works[i + 1]]); i += 2; } else { v.push([w]); i += 1; } }
    return v;
  }
  function project(id, wid) {
    const s = S.series.find((x) => x.id === id); if (!s) { location.hash = '#/'; return; }
    const vs = views(s); let at = Math.max(0, vs.findIndex((v) => v.some((w) => w.id === wid)));
    const ix = S.series.indexOf(s), next = S.series[(ix + 1) % S.series.length];
    const txt = intro(s);
    main.innerHTML = `<header class="ph"><span class="mono">S.${String(ix + 1).padStart(2, '0')}</span><h1>${esc(s.name)}</h1><span class="mono">${esc(facts(s))}</span><a class="back" href="#/">All work</a></header>
      <section class="stage" id="stage" aria-label="${esc(s.name)}, works"></section>
      <div class="strip" id="strip" role="list" aria-label="All works in the series">${s.works.map((w) => `<button role="listitem" data-id="${esc(w.id)}" aria-label="${esc(w.title)}"><img src="${esc(src(w.thumb || w.file))}" alt="" loading="lazy"></button>`).join('')}</div>
      <section class="text2">
        <div>${txt ? txt.split(/\n+/).map((p) => `<p>${esc(p)}</p>`).join('') : `<p class="mono">The series text comes from the portal. This one still has its placeholder.</p>`}</div>
        <div><dl class="meta">${[['Year', s.year], ['Medium', s.medium], ['Sheet', s.sheet], ['Works', s.works.length], ['Edition', s.edition || '']].filter((r) => r[1] !== '' && r[1] != null).map((r) => `<dt>${r[0]}</dt><dd>${esc(r[1])}</dd>`).join('')}</dl>
        <p style="margin-top:28px"><a href="#/shop">Editions in the shop</a></p><p><a href="#/s/${esc(next.id)}">Next: ${esc(next.name)}</a></p></div>
      </section>`;
    const stage = document.getElementById('stage'), strip = document.getElementById('strip');
    const paint = () => {
      const v = vs[at];
      stage.innerHTML = `${v.map((w) => `<figure><span class="mono n">${num(w.n)}</span><img src="${esc(src(w.file))}" alt="${esc(w.alt || w.title)}" data-n="${w.n}"></figure>`).join('')}
        <span class="mono count">${at + 1} / ${vs.length}</span>${vs.length > 1 ? '<button class="prev" aria-label="Previous"></button><button class="next" aria-label="Next"></button>' : ''}`;
      stage.classList.toggle('pair', v.length === 2);
      strip.querySelectorAll('button').forEach((b) => b.setAttribute('aria-current', String(v.some((w) => w.id === b.dataset.id))));
      stage.querySelector('.prev')?.addEventListener('click', () => go(-1)); stage.querySelector('.next')?.addEventListener('click', () => go(1));
      stage.querySelectorAll('img').forEach((im) => im.addEventListener('click', () => openWork(works.find((w) => w.n === +im.dataset.n))));
      if (phone()) { stage.innerHTML = s.works.map((w) => `<figure><img src="${esc(src(w.file))}" alt="${esc(w.alt || w.title)}" data-n="${w.n}" loading="lazy"></figure>`).join(''); stage.querySelectorAll('img').forEach((im) => im.addEventListener('click', () => openWork(works.find((w) => w.n === +im.dataset.n)))); }
    };
    const go = (d) => { at = (at + d + vs.length) % vs.length; paint(); };
    strip.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; at = vs.findIndex((v) => v.some((w) => w.id === b.dataset.id)); if (phone()) { openWork(s.works.find((w) => w.id === b.dataset.id)); return; } paint(); stage.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'nearest' }); });
    const key = (e) => { if (document.getElementById('lb').classList.contains('open')) return; if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1); };
    addEventListener('keydown', key); off = () => removeEventListener('keydown', key);
    paint();
  }

  // ------------------------------------------------------------ full-screen view; on phones it carries the details (E1)
  const lb = document.getElementById('lb');
  function openWork(w) {
    if (!w) return;
    document.getElementById('lb-img').src = src(w.file); document.getElementById('lb-img').alt = w.alt || w.title;
    document.getElementById('lb-n').textContent = `${num(w.n)}  ${w.s.name}`;
    document.getElementById('lb-det').innerHTML = `<h2>${esc(w.title)}</h2><dl>${[['Series', w.s.name], ['Year', w.s.year], ['Medium', w.s.medium], ['Sheet', w.s.sheet], ['Size', `${w.w} × ${w.h} px`]].filter((r) => r[1]).map((r) => `<dt>${r[0]}</dt><dd>${esc(r[1])}</dd>`).join('')}</dl><a class="btn ghost" href="#/s/${esc(w.s.id)}/${esc(w.id)}">View the series</a>`;
    lb.classList.add('open'); document.getElementById('lb-x').focus();
  }
  const closeLb = () => lb.classList.remove('open');
  document.getElementById('lb-x').addEventListener('click', closeLb);
  lb.addEventListener('click', (e) => { if (e.target.closest('a')) closeLb(); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape') closeLb(); });

  // ------------------------------------------------------------ shop: editions only, separate from the gallery
  function shop() {
    const pick = [works.find((w) => w.s.id === 'mechanical-murmuration'), works.find((w) => w.s.id === 'strata' && w.land), works.find((w) => w.s.id === 'sunset')].filter(Boolean);
    main.innerHTML = `<header class="page-h"><h1>Editions</h1><p>Signed pen plots and prints in small editions, each with a certificate. Works in the gallery are not for sale unless they appear here.</p></header>
      <div class="shop">${pick.map((w, i) => `<article class="ed"><a class="pic" href="#/s/${esc(w.s.id)}/${esc(w.id)}"><span class="mono sample">Sample listing</span><img src="${esc(src(w.thumb || w.file))}" alt="${esc(w.alt || w.title)}" loading="lazy"></a>
        <div class="info"><h2>${esc(w.title)}</h2><div class="row"><span class="mono">Edition</span><span>of ${[10, 15, 5][i]}</span></div><div class="row"><span class="mono">Sheet</span><span>${esc(w.s.sheet || 'A2')}, cotton rag</span></div><div class="row"><span class="mono">Price</span><span>set in Studio</span></div>
        <a class="btn ghost" href="#/contact/edition/${encodeURIComponent(w.title)}">Ask about this edition</a></div></article>`).join('')}</div>
      <p class="mono" style="padding:18px 28px 80px">Listings come from Studio › Gallery › Sell as an edition. Payment would open a Stripe page; sold prints are marked here.</p>`;
  }

  // ------------------------------------------------------------ about and contact
  function about() {
    const ps = (S.site.about || '').split(/\n+/).filter(Boolean);
    main.innerHTML = `<header class="page-h"><h1>About</h1></header><div class="about">${ps.map((p) => `<p>${esc(p)}</p>`).join('')}</div>`;
  }
  function contact() {
    const pre = decodeURIComponent((location.hash.split('/')[3] || ''));
    main.innerHTML = `<header class="page-h"><h1>Get in touch</h1><p>For editions, commissions, exhibitions and collaborations.</p></header>
      <div class="cols3"><div><span class="mono k">Email</span><a href="mailto:${esc(S.site.email)}">${esc(S.site.email)}</a></div><div><span class="mono k">Based</span>Glasgow, Scotland</div><div><span class="mono k">Elsewhere</span><a href="https://instagram.com/${esc((S.site.instagram || '').replace(/^@/, ''))}">Instagram</a></div></div>
      <form class="form" id="f" novalidate><span class="mono" style="border-top:1px solid var(--line);padding-top:18px">Enquiry</span>
        <label><span class="mono">Name</span><input name="name" autocomplete="name" required></label>
        <label><span class="mono">Email</span><input name="email" type="email" autocomplete="email" required></label>
        <label><span class="mono">About</span><select name="type"><option${pre ? ' selected' : ''}>An edition</option><option>A commission</option><option>An exhibition</option><option>Something else</option></select></label>
        <label><span class="mono">Message</span><textarea name="msg" required>${pre ? esc(`I'm interested in ${pre}.`) : ''}</textarea></label>
        <span class="err" id="err" role="alert"></span><div><button class="btn" type="submit">Send enquiry</button></div></form>`;
    document.getElementById('f').addEventListener('submit', (e) => {
      e.preventDefault(); const f = e.currentTarget, d = Object.fromEntries(new FormData(f)), err = document.getElementById('err');
      if (!d.name || !/^\S+@\S+\.\S+$/.test(d.email) || !d.msg) { err.textContent = 'Add your name, a valid email and a message.'; return; }
      err.textContent = '';
      location.href = `mailto:${S.site.email}?subject=${encodeURIComponent(`${d.type}: ${d.name}`)}&body=${encodeURIComponent(`${d.msg}\n\n${d.name}\n${d.email}`)}`;
    });
    document.getElementById('f').addEventListener('input', () => { document.getElementById('err').textContent = ''; });
  }
})();
