/* Michal Wojtkiewicz: portfolio site.
   Content lives in content/site.json and is edited through /admin.
   Computers and landscape tablets get the "wide" layout (series rows, opened-row series pages);
   phones and upright tablets get the "narrow" layout (stacked, vertical). */
(() => {
  'use strict';
  const html = document.documentElement;
  const main = document.getElementById('main');
  const S = { data: null, wide: null, cleanup: [], first: true };
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pad = (n) => String(n).padStart(2, '0');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- layout mode
  const mqPointer = matchMedia('(min-width: 1024px) and (hover: hover) and (pointer: fine)');
  const mqLandscape = matchMedia('(min-width: 1024px) and (orientation: landscape)');
  function setMode() {
    const wide = mqPointer.matches || mqLandscape.matches;
    if (wide === S.wide) return;
    S.wide = wide;
    html.classList.toggle('wide', wide);
    html.classList.toggle('narrow', !wide);
    if (S.data) render();
  }
  [mqPointer, mqLandscape].forEach((mq) => mq.addEventListener('change', setMode));
  setMode();

  // ---------- menu (narrow)
  const menuBtn = document.querySelector('.menu-btn');
  const nav = document.getElementById('nav');
  menuBtn.addEventListener('click', () => {
    const open = !nav.classList.contains('open');
    nav.classList.toggle('open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
  });
  nav.addEventListener('click', () => { nav.classList.remove('open'); menuBtn.setAttribute('aria-expanded', 'false'); });

  // ---------- helpers
  const listen = (el, ev, fn, opt) => { el.addEventListener(ev, fn, opt); S.cleanup.push(() => el.removeEventListener(ev, fn, opt)); };
  const loop = (fn) => {
    let id = 0, alive = true;
    const step = () => { if (!alive) return; fn(); id = requestAnimationFrame(step); };
    id = requestAnimationFrame(step);
    S.cleanup.push(() => { alive = false; cancelAnimationFrame(id); });
  };
  const series = () => S.data.series.filter((s) => s.published !== false && s.works && s.works.length);
  const code = (i) => 'S.' + pad(i + 1);
  const img = (src, alt, w, h, lazy = true) =>
    `<img src="${esc(src)}" alt="${esc(alt)}" width="${w}" height="${h}" ${lazy ? 'loading="lazy"' : ''} decoding="async" data-loading onload="this.removeAttribute('data-loading')">`;
  // a work can be a video (from Studio's Gallery): it plays silently on a loop, the still is its poster
  const media = (w, alt, lazy = true) => w.video
    ? `<video src="${esc(w.video)}" poster="${esc(w.file)}" width="${w.w}" height="${w.h}" muted loop playsinline autoplay preload="${lazy ? 'none' : 'metadata'}" aria-label="${esc(alt)}" disablepictureinpicture controlslist="nodownload"></video>`
    : img(w.file, alt, w.w, w.h, lazy);
  const metaLines = (s) => {
    const a = [s.year, s.medium].filter(Boolean).join(' · ');
    const b = [s.sheet, s.edition ? 'Edition of ' + s.edition : ''].filter(Boolean).join(' · ');
    return `<div class="meta">${a ? `<span class="m">${esc(a)}</span>` : ''}${b ? `<span class="m">${esc(b)}</span>` : ''}</div>`;
  };
  const lerp = (a, b, t) => (Math.abs(b - a) < 0.3 ? b : a + (b - a) * t);

  // ---------- routing
  function route() {
    const h = location.hash.replace(/^#\/?/, '');
    const parts = h.split('/').filter(Boolean);
    if (parts[0] === 'series' && parts[1]) return { page: 'series', id: decodeURIComponent(parts[1]), work: parts[2] };
    if (parts[0] === 'about') return { page: 'about' };
    if (parts[0] === 'contact') return { page: 'contact' };
    return { page: 'work' };
  }
  function render() {
    S.cleanup.forEach((f) => f()); S.cleanup = [];
    window.scrollTo(0, 0);
    const r = route();
    document.querySelectorAll('[data-nav]').forEach((a) => {
      const on = a.dataset.nav === (r.page === 'series' ? 'work' : r.page);
      on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current');
    });
    const name = S.data.site.name || '';
    if (r.page === 'series') {
      const list = series(); const i = list.findIndex((s) => s.id === r.id);
      if (i < 0) { location.hash = '#/'; return; }
      document.title = list[i].name + ' · ' + name;
      S.wide ? seriesWide(list, i, r.work) : seriesNarrow(list, i);
    } else if (r.page === 'about') { document.title = 'About · ' + name; about(); }
    else if (r.page === 'contact') { document.title = 'Contact · ' + name; contact(); }
    else { document.title = name; S.wide ? (new URLSearchParams(location.search).get('m') === 'waves' ? splashWide() : splashLight()) : splashNarrow(); }
    if (!S.first) main.focus({ preventScroll: true });
    S.first = false;
  }
  window.addEventListener('hashchange', () => S.data && render());

  // ---------- splash
  function rowsHTML(list, wide) {
    return list.map((s, i) => {
      const href = `#/series/${encodeURIComponent(s.id)}`;
      const label = wide
        ? `<a class="label" href="${href}"><span class="m muted">${code(i)}</span><span class="name">${esc(s.name)}</span><span class="m muted count">${s.works.length} works</span></a>`
        : `<a class="label" href="${href}"><span class="lh"><span class="m muted">${code(i)}</span><span class="name">${esc(s.name)}</span></span><span class="m muted">${s.works.length} →</span></a>`;
      const tiles = s.works.map((w, k) =>
        `<a class="tile" href="${href}/${encodeURIComponent(w.id)}" data-r="${w.w / w.h}" aria-label="${esc(s.name)}, work ${k + 1}">${img(w.thumb || w.file, '', w.w, w.h)}</a>`).join('');
      return `<section class="row" data-i="${i}">${label}<div class="strip-wrap"><div class="strip">${tiles}</div></div></section>`;
    }).join('');
  }
  function splashWide() {
    const list = series();
    main.innerHTML = `<div class="splash">${rowsHTML(list, true)}</div>
      <div class="foot"><span class="m">Series · ${list.length}</span><span class="m muted">Move over the rows to bring one forward · left or right to scroll it · click a work to enter the series</span></div>`;
    const box = main.querySelector('.splash');
    const rows = [...box.querySelectorAll('.row')];
    const strips = rows.map((r) => r.querySelector('.strip'));
    // each strip holds its tiles twice so it can drift left without end
    strips.forEach((st) => {
      [...st.children].forEach((t) => { const c = t.cloneNode(true); c.setAttribute('aria-hidden', 'true'); c.tabIndex = -1; st.appendChild(c); });
    });
    const speed = rows.map((_, i) => [9, 12, 7.5, 10.5, 8, 11][i % 6]); // px per second: slow, slightly different per row
    const pos = strips.map(() => 0);
    // Rows swell like slow waves: each row's share follows how close the cursor is (not only whether it is over it),
    // eased by a gentle critically damped spring, so moving between rows glides instead of switching.
    const n = rows.length;
    const w = rows.map(() => 1), vel = rows.map(() => 0), tgt = rows.map(() => 1), lastH = rows.map(() => 0);
    let cursorY = null, cursorX = null;
    // Left-right: the cursor's place across the screen steers the row it is over. Left of centre scrolls the tiles right
    // (bringing earlier works in), right of centre scrolls them left. A calm zone in the middle holds them still to click.
    const vx = strips.map((_, i) => -speed[i]), MAXV = 260, DEAD = 0.12, VEASE = 2.2;
    const PEAK = n === 1 ? 0 : 2.4, SIGMA = 0.85, OMEGA = 1.25; // swell size, reach (in rows), calmness (lower is slower)
    function targets() {
      const H = box.clientHeight, top = box.getBoundingClientRect().top, rowH = H / n;
      rows.forEach((_, i) => {
        if (cursorY === null) { tgt[i] = 1; return; }
        const d = (cursorY - top - (i + 0.5) * rowH) / rowH;
        tgt[i] = 1 + PEAK * Math.exp(-(d * d) / (2 * SIGMA * SIGMA));
      });
    }
    function apply(force) {
      const H = box.clientHeight, minH = Math.min(110, H / n), free = H - minH * n, sum = w.reduce((a, b) => a + b, 0);
      const peak = Math.max(...w);
      rows.forEach((row, i) => {
        const h = minH + free * (w[i] / sum);
        if (!force && Math.abs(h - lastH[i]) < 0.25) return;
        lastH[i] = h;
        row.style.height = h.toFixed(1) + 'px';
        row.style.opacity = String(0.55 + 0.45 * (peak > 1.001 ? (w[i] - 1) / (peak - 1) : 1));
        const th = h - 36;
        row.querySelectorAll('.tile').forEach((t) => { t.style.height = th.toFixed(1) + 'px'; t.style.width = (th * +t.dataset.r).toFixed(1) + 'px'; });
      });
    }
    rows.forEach((row) => { row.style.transition = 'none'; row.classList.add('open'); row.querySelectorAll('.tile').forEach((t) => { t.style.transition = 'transform .8s cubic-bezier(.45,0,.15,1)'; }); });
    apply(true);
    listen(box, 'mousemove', (e) => { cursorY = e.clientY; cursorX = e.clientX; targets(); });
    listen(box, 'mouseleave', () => { cursorY = null; cursorX = null; targets(); });
    function steer() { // -1 at the left edge, 0 in the calm middle, +1 at the right edge, eased so it starts gently
      if (cursorX === null) return null;
      const r = box.getBoundingClientRect(), u = ((cursorX - r.left) / r.width) * 2 - 1, a = Math.abs(u);
      if (a <= DEAD) return 0;
      const k = Math.min(1, (a - DEAD) / (1 - DEAD));
      return Math.sign(u) * k * k;
    }
    listen(window, 'resize', () => { targets(); apply(true); });
    function waves(dt) {
      let moving = false;
      for (let i = 0; i < n; i++) {
        const a = OMEGA * OMEGA * (tgt[i] - w[i]) - 2 * OMEGA * vel[i];
        vel[i] += a * dt; w[i] += vel[i] * dt;
        if (Math.abs(tgt[i] - w[i]) > 0.002 || Math.abs(vel[i]) > 0.002) moving = true;
      }
      if (moving) apply(false);
    }
    let last = performance.now();
    loop(() => {
      const now = performance.now(); const dt = Math.min(0.1, (now - last) / 1000); last = now;
      if (reduced) { for (let i = 0; i < n; i++) { w[i] = tgt[i]; vel[i] = 0; } apply(false); return; }
      waves(dt);
      const s = steer(), peak = Math.max(...w);
      strips.forEach((st, i) => {
        const half = (st.scrollWidth - 24 + 20) / 2; // one copy of the tiles plus one gap (24 = left padding, 20 = gap)
        // how much this row listens to the cursor: fully for the row under it, fading with distance
        const f = s === null || peak <= 1.001 ? (s === null ? 0 : 1) : Math.max(0, Math.min(1, (w[i] - 1) / (peak - 1)));
        const want = s === null ? -speed[i] : (1 - f) * -speed[i] + f * (-s * MAXV);
        vx[i] += (want - vx[i]) * Math.min(1, VEASE * dt); // eased, so speed changes glide
        pos[i] += vx[i] * dt;
        if (half > 0) { while (-pos[i] >= half) pos[i] += half; while (pos[i] > 0) pos[i] -= half; }
        st.style.transform = `translate3d(${pos[i].toFixed(2)}px,0,0)`;
      });
    });
  }
  // Light table: rows equal and still, works slightly muted. The cursor is a soft light that brings nearby works up,
  // and its place across the row it is over maps, slowly, to a place in that row. Nothing moves on its own.
  function splashLight() {
    const list = series();
    main.innerHTML = `<div class="splash light">${rowsHTML(list, true)}</div>
      <div class="foot"><span class="m">Series · ${list.length}</span><span class="m muted">Move across a row to look along it · click a work to enter the series</span></div>`;
    const box = main.querySelector('.splash');
    const IDLE = 0.4, RX = 280, RY = 190, EASE_X = 1.4, EASE_F = 2.6;
    const R = [...box.querySelectorAll('.row')].map((row) => {
      const strip = row.querySelector('.strip'), wrap = row.querySelector('.strip-wrap');
      return { row, strip, wrap, tiles: [...strip.querySelectorAll('.tile')].map((el) => ({ el, f: IDLE, c: 0, w: 0 })), x: 0, tx: 0 };
    });
    let cx = null, cy = null, dirty = true;
    function layout() {
      const H = box.clientHeight, n = R.length, h = Math.max(110, H / n);
      R.forEach((o) => {
        o.row.classList.add('open'); o.row.style.transition = 'none'; o.row.style.opacity = '1';
        o.row.style.height = h.toFixed(1) + 'px';
        const th = h - 36;
        o.tiles.forEach((t) => { t.el.style.transition = 'none'; t.el.style.height = th.toFixed(1) + 'px'; t.el.style.width = (th * +t.el.dataset.r).toFixed(1) + 'px'; });
      });
      R.forEach((o) => {
        o.max = Math.max(0, o.strip.scrollWidth - o.wrap.clientWidth + 24);
        o.tiles.forEach((t) => { t.c = t.el.offsetLeft + t.el.offsetWidth / 2; });
        o.tx = clamp(o.tx, -o.max, 0); o.x = clamp(o.x, -o.max, 0);
      });
      dirty = true;
    }
    layout();
    listen(box, 'mousemove', (e) => { cx = e.clientX; cy = e.clientY; dirty = true; });
    listen(box, 'mouseleave', () => { cx = cy = null; dirty = true; });
    listen(window, 'resize', layout);
    let last = performance.now();
    loop(() => {
      const now = performance.now(), dt = Math.min(0.1, (now - last) / 1000); last = now;
      const k = reduced ? 1 : Math.min(1, EASE_X * dt), kf = reduced ? 1 : Math.min(1, EASE_F * dt);
      let busy = dirty; dirty = false;
      R.forEach((o) => {
        const r = o.wrap.getBoundingClientRect();
        if (cy !== null && cy >= r.top && cy < r.bottom) { // the row under the cursor looks along itself
          const u = clamp((cx - r.left - r.width * 0.08) / (r.width * 0.84), 0, 1);
          o.tx = -u * o.max;
        }
        if (Math.abs(o.tx - o.x) > 0.2) { o.x += (o.tx - o.x) * k; busy = true; } else o.x = o.tx;
        o.strip.style.transform = `translate3d(${o.x.toFixed(1)}px,0,0)`;
        const my = (r.top + r.bottom) / 2;
        o.tiles.forEach((t) => {
          let want = IDLE;
          if (cx !== null) { const dx = (r.left + 0 + t.c + o.x - cx) / RX, dy = (my - cy) / RY; want = IDLE * 0.6 + (1 - IDLE * 0.6) * Math.exp(-(dx * dx + dy * dy)); }
          if (Math.abs(want - t.f) < 0.004) { if (t.f === want) return; t.f = want; } else { t.f += (want - t.f) * kf; busy = true; }
          const f = t.f;
          t.el.style.filter = `saturate(${(0.2 + 0.8 * f).toFixed(3)}) brightness(${(0.94 + 0.06 * f).toFixed(3)})`;
          t.el.style.opacity = (0.55 + 0.45 * f).toFixed(3);
          t.el.style.transform = `scale(${(1 + 0.025 * Math.max(0, f - IDLE) / (1 - IDLE)).toFixed(4)})`;
        });
      });
      return busy;
    });
  }
  function splashNarrow() {
    const list = series();
    main.innerHTML = `<div class="splash">${rowsHTML(list, false)}<div class="foot"><span class="m muted">Swipe a row · tap to open</span></div></div>`;
    main.querySelectorAll('.tile').forEach((t) => { t.style.width = Math.round(150 * +t.dataset.r) + 'px'; });
  }

  // ---------- series page
  function nextLink(list, i) {
    if (list.length < 2) return `<a class="next" href="#/"><span class="m muted">All series</span><span class="name">Back to work →</span></a>`;
    const j = (i + 1) % list.length;
    return `<a class="next" href="#/series/${encodeURIComponent(list[j].id)}"><span class="m muted">Next · ${code(j)}</span><span class="name">${esc(list[j].name)} →</span></a>`;
  }
  function seriesWide(list, i, startWork) {
    const s = list[i];
    const works = s.works.map((w, k) => `<figure class="work" data-id="${esc(w.id)}"><button type="button" class="tile" data-r="${w.w / w.h}" data-view="${k}" aria-label="Enlarge work ${k + 1}">${media(w, w.alt || s.name, k > 3)}</button>
      <figcaption><span class="m">W.${pad(k + 1)}</span>${w.caption ? `<span class="m muted">${esc(w.caption)}</span>` : ''}</figcaption></figure>`).join('');
    main.innerHTML = `<div class="series">
      <div class="label big"><span class="m muted">${code(i)}</span><h1 class="name" style="margin:0">${esc(s.name)}</h1><a class="m muted back" href="#/">${s.works.length} works · ← all series</a></div>
      <div class="track-wrap" tabindex="0" aria-label="${esc(s.name)}: works, use arrow keys to move"><div class="track">
        <div class="intro-panel">${s.intro ? `<p class="intro">${esc(s.intro)}</p>` : ''}${metaLines(s)}</div>
        ${works}${nextLink(list, i)}
      </div></div></div>
      <div class="foot"><span class="m count">01 / ${pad(s.works.length)}</span><div class="progress"><i></i></div>
      <span class="m muted">Scroll to move through the series</span>
      <div class="arrows"><button class="arrow" type="button" aria-label="Previous work">←</button><button class="arrow" type="button" aria-label="Next work">→</button></div></div>`;
    viewer(s);
    const wrap = main.querySelector('.track-wrap'); const track = main.querySelector('.track');
    const introP = main.querySelector('.intro-panel'); const bar = main.querySelector('.progress i'); const count = main.querySelector('.count');
    const figs = [...track.querySelectorAll('.work')];
    let x = 0, tx = 0, max = 0, lastCount = '';
    function layout() {
      const th = wrap.clientHeight - 34;
      figs.forEach((f) => { const t = f.querySelector('.tile'); t.style.height = th + 'px'; t.style.width = Math.round(th * +t.dataset.r) + 'px'; });
      max = Math.max(0, track.scrollWidth - wrap.clientWidth + 36);
      tx = clamp(tx, 0, max);
    }
    layout();
    const go = (v) => { tx = clamp(v, 0, max); };
    const stepTo = (dir) => {
      const stops = [0, ...figs.map((f) => clamp(f.offsetLeft - 12, 0, max)), max];
      const next = dir > 0 ? stops.find((v) => v > tx + 4) : [...stops].reverse().find((v) => v < tx - 4);
      go(next === undefined ? (dir > 0 ? max : 0) : next);
    };
    if (startWork) { const f = figs.find((el) => el.dataset.id === startWork); if (f) { tx = x = clamp(f.offsetLeft - 12, 0, max); } }
    listen(window, 'wheel', (e) => { e.preventDefault(); if (viewerOpen()) return; go(tx + (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) * (e.deltaMode === 1 ? 30 : 1)); }, { passive: false });
    listen(window, 'keydown', (e) => {
      if (viewerOpen()) return;
      if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); stepTo(1); }
      if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); stepTo(-1); }
      if (e.key === 'Home') go(0); if (e.key === 'End') go(max);
    });
    const [prev, next] = main.querySelectorAll('.arrow');
    listen(prev, 'click', () => stepTo(-1)); listen(next, 'click', () => stepTo(1));
    // drag (touch on landscape tablets, or mouse)
    let drag = null;
    listen(wrap, 'pointerdown', (e) => { drag = { x0: e.clientX, t0: tx, moved: false }; });
    listen(window, 'pointermove', (e) => {
      if (!drag) return; const d = e.clientX - drag.x0;
      if (Math.abs(d) > 6) { drag.moved = true; wrap.classList.add('dragging'); }
      if (drag.moved) { go(drag.t0 - d); x = tx; }
    });
    listen(window, 'pointerup', () => { if (drag && drag.moved) { const stop = (e) => { e.preventDefault(); e.stopPropagation(); }; wrap.addEventListener('click', stop, { capture: true, once: true }); setTimeout(() => wrap.removeEventListener('click', stop, { capture: true }), 50); } drag = null; wrap.classList.remove('dragging'); });
    listen(window, 'resize', layout);
    loop(() => {
      x = reduced ? tx : lerp(x, tx, 0.12);
      track.style.transform = `translate3d(${(-x).toFixed(1)}px,0,0)`;
      introP.style.transform = `translate3d(${(x * 0.6).toFixed(1)}px,0,0)`;
      introP.style.opacity = String(clamp(1 - x / 420, 0, 1));
      bar.style.left = (max ? (x / max) * 90 : 0).toFixed(2) + '%';
      const edge = x + wrap.clientWidth * 0.5; let cur = 1;
      figs.forEach((f, k) => { if (f.offsetLeft < edge) cur = k + 1; });
      const c = pad(cur) + ' / ' + pad(figs.length); if (c !== lastCount) { count.textContent = c; lastCount = c; }
    });
  }
  function seriesNarrow(list, i) {
    const s = list[i];
    const works = s.works.map((w, k) => `<figure class="work" id="w-${esc(w.id)}"><button type="button" class="tile" data-view="${k}" aria-label="Enlarge work ${k + 1}">${media(w, w.alt || s.name, k > 1)}</button>
      <figcaption class="m">W.${pad(k + 1)}${w.caption ? ` <span class="muted">· ${esc(w.caption)}</span>` : ''}</figcaption></figure>`).join('');
    main.innerHTML = `<div class="series">
      <div class="label big"><a class="m muted back" href="#/">← All series</a><span class="m muted">${code(i)}</span><h1 class="name" style="margin:0">${esc(s.name)}</h1></div>
      <div class="intro-panel">${s.intro ? `<p class="intro">${esc(s.intro)}</p>` : ''}${metaLines(s)}</div>
      ${works}${nextLink(list, i)}</div>
      <div class="bar m" aria-hidden="true"><span>${esc(s.name)}</span><span class="count"></span></div>`;
    viewer(s);
    const bar = main.querySelector('.bar'); const count = bar.querySelector('.count');
    const figs = [...main.querySelectorAll('.work')];
    const update = () => {
      const y = innerHeight * 0.5; let cur = 0;
      figs.forEach((f, k) => { if (f.getBoundingClientRect().top < y) cur = k + 1; });
      bar.classList.toggle('show', cur > 0);
      count.textContent = pad(Math.max(cur, 1)) + ' / ' + pad(figs.length);
    };
    listen(window, 'scroll', update, { passive: true }); update();
    const r = route(); if (r.work) { const f = document.getElementById('w-' + r.work); if (f) f.scrollIntoView(); }
  }

  // ---------- image viewer (enlarges inside the site)
  const viewerOpen = () => !!document.querySelector('.lb:not([hidden])');
  function viewer(s) {
    const lb = document.createElement('div');
    lb.className = 'lb'; lb.hidden = true;
    lb.setAttribute('role', 'dialog'); lb.setAttribute('aria-modal', 'true'); lb.setAttribute('aria-label', 'Image viewer');
    lb.innerHTML = `<button type="button" class="lb-close" aria-label="Close"><svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true"><path d="M4 4L24 24M24 4L4 24" stroke="currentColor" stroke-width="1.5"/></svg></button>
      <button type="button" class="lb-nav lb-prev" aria-label="Previous image">←</button><button type="button" class="lb-nav lb-next" aria-label="Next image">→</button>
      <figure class="lb-fig"><div class="lb-frame"><img alt="" draggable="false"><video muted loop playsinline controls controlslist="nodownload" disablepictureinpicture hidden></video><span class="lb-shield" aria-hidden="true"></span></div><figcaption class="m"><span class="lb-cap"></span><span class="lb-count muted"></span></figcaption></figure>`;
    document.body.appendChild(lb);
    S.cleanup.push(() => { lb.remove(); html.classList.remove('lb-on'); });
    const im = lb.querySelector('img'); const vd = lb.querySelector('video'); const cap = lb.querySelector('.lb-cap'); const cnt = lb.querySelector('.lb-count');
    let k = 0, opener = null;
    const show = (i) => {
      k = (i + s.works.length) % s.works.length; const w = s.works[k];
      if (w.video) { im.hidden = true; vd.hidden = false; vd.poster = w.file; vd.src = w.video; vd.play().catch(() => {}); lb.querySelector('.lb-shield').hidden = true; }
      else { vd.pause(); vd.removeAttribute('src'); vd.hidden = true; im.hidden = false; im.src = w.file; im.alt = w.alt || s.name; lb.querySelector('.lb-shield').hidden = false; }
      cap.textContent = 'W.' + pad(k + 1) + (w.caption ? ' · ' + w.caption : '');
      cnt.textContent = pad(k + 1) + ' / ' + pad(s.works.length);
    };
    const open = (i, from) => { opener = from; show(i); lb.hidden = false; html.classList.add('lb-on'); lb.querySelector('.lb-close').focus(); };
    const close = () => { vd.pause(); lb.hidden = true; html.classList.remove('lb-on'); if (opener) opener.focus({ preventScroll: true }); };
    listen(main, 'click', (e) => { const t = e.target.closest('[data-view]'); if (t) open(+t.dataset.view, t); });
    lb.querySelector('.lb-close').addEventListener('click', close);
    lb.querySelector(".lb-prev").addEventListener('click', () => show(k - 1));
    lb.querySelector(".lb-next").addEventListener('click', () => show(k + 1));
    lb.addEventListener('click', (e) => { if (e.target === lb) close(); });
    listen(window, 'keydown', (e) => {
      if (lb.hidden) return;
      if (e.key === 'Escape') { e.preventDefault(); close(); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); show(k + 1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); show(k - 1); }
      else if (e.key === 'Tab') { // keep focus inside the viewer
        const f = [...lb.querySelectorAll('button')]; const i = f.indexOf(document.activeElement);
        e.preventDefault(); f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
      }
    });
    let sx = null; // swipe on touch screens
    lb.addEventListener('touchstart', (e) => { sx = e.touches[0].clientX; }, { passive: true });
    lb.addEventListener('touchend', (e) => { if (sx === null) return; const d = e.changedTouches[0].clientX - sx; if (Math.abs(d) > 50) show(k + (d < 0 ? 1 : -1)); sx = null; });
  }

  // ---------- text pages
  function textPage(label, body) {
    main.innerHTML = `<div class="page"><div class="page-grid"><div class="label big"><h1 class="name" style="margin:0">${label}</h1></div><div class="content">${body}</div></div></div>`;
  }
  function about() {
    const paras = String(S.data.site.about || '').split(/\n\s*\n/).filter(Boolean).map((p) => `<p>${esc(p)}</p>`).join('');
    textPage('About', paras || '<p class="muted">[Add an about text in the portal.]</p>');
  }
  function contact() {
    const s = S.data.site; const links = [];
    if (s.email) links.push(`<a href="mailto:${esc(s.email)}">${esc(s.email)}</a>`);
    if (s.instagram) { const h = s.instagram.replace(/^@/, ''); links.push(`<a href="https://www.instagram.com/${encodeURIComponent(h)}/" rel="noopener">Instagram · @${esc(h)}</a>`); }
    textPage('Contact', `<p>For prints, editions and commissions, get in touch.</p><div class="links">${links.join('') || '<p class="muted">[Add an email address in the portal.]</p>'}</div>`);
  }

  // ---------- image protection: no right-click save or drag on images
  document.addEventListener('contextmenu', (e) => { if (e.target.closest('img, .tile, .lb-frame')) e.preventDefault(); });
  document.addEventListener('dragstart', (e) => { if (e.target.closest('img')) e.preventDefault(); });

  // ---------- start
  fetch('content/site.json', { cache: 'no-cache' })
    .then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then((d) => {
      S.data = d;
      document.querySelectorAll('[data-name]').forEach((el) => { el.textContent = d.site.name || ''; });
      const desc = document.querySelector('meta[name="description"]'); if (desc && d.site.description) desc.content = d.site.description;
      render();
    })
    .catch(() => { main.innerHTML = '<p class="loading m">The work could not be loaded. Please try again.</p>'; });
})();
