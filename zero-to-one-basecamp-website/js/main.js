// Page behaviour. Dates here mirror data/site.json.
(() => {
  const CLOSES = new Date('2027-01-10T23:59:59+05:30').getTime(), PEAK = 8586;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

  // Opening: scenes.js says when the logo has landed. The timer is a safety net.
  const root = document.documentElement, open = () => root.classList.remove('intro');
  if (root.classList.contains('intro')) { history.scrollRestoration = 'manual'; scrollTo(0, 0); }
  addEventListener('basecamp:open', open, { once: true }); setTimeout(open, 4500);
  if ($('.hero.no-gl')) open();

  // Reveal on scroll
  const seen = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); } }), { threshold: .18, rootMargin: '0px 0px -6% 0px' });
  $$('.rv,.mosaic .row,.days').forEach(e => seen.observe(e));

  // Play videos only while visible
  const vids = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) e.target.play().catch(() => {}); else e.target.pause(); }), { threshold: .1 });
  if (!still) $$('video').forEach(v => vids.observe(v));

  // Countdown
  const cd = $$('[data-cd]'), tick = () => {
    const left = CLOSES - Date.now();
    if (left <= 0) { document.body.classList.add('closed'); $$('[data-book]').forEach(a => { a.textContent = 'Applications closed'; a.removeAttribute('href'); a.setAttribute('aria-disabled', 'true'); }); clearInterval(timer); return; }
    const s = Math.floor(left / 1000), v = { d: s / 86400 | 0, h: (s / 3600 | 0) % 24, m: (s / 60 | 0) % 60, s: s % 60 };
    cd.forEach(e => { e.textContent = String(v[e.dataset.cd]).padStart(2, '0'); });
  };
  const timer = setInterval(tick, 1000); tick();

  // One name, printed on the ticket and in the pledge
  const names = $$('input[data-name]'), shown = $('#climber');
  names.forEach(i => i.addEventListener('input', () => { names.forEach(n => { if (n !== i) n.value = i.value; }); shown.textContent = i.value.trim() || '[Your name]'; dispatchEvent(new Event('basecamp:name')); }));

  // Ticket tilt
  const tk = $('.tk'), hold = $('.tk-hold');
  if (!still && matchMedia('(hover:hover)').matches) {
    hold.addEventListener('pointermove', e => { const b = hold.getBoundingClientRect(), x = (e.clientX - b.left) / b.width, y = (e.clientY - b.top) / b.height; tk.style.cssText = `--rx:${(.5 - y) * 9}deg;--ry:${(x - .5) * 13}deg;--gx:${x * 100}%;--gy:${y * 100}%;--go:1`; });
    hold.addEventListener('pointerleave', () => { tk.style.cssText = ''; });
  }

  // The trail is drawn through the real position of each step marker
  const steps = $('.steps'), svg = $('.trail'), base = $('.trail .bg'), line = $('.trail .fg'), head = $('.trail g'), pins = $$('.pin', steps);
  let len = 0, stops = [];
  const layTrail = () => {
    const b = steps.getBoundingClientRect(), pts = pins.map(p => { const r = p.getBoundingClientRect(); return [r.left - b.left + r.width / 2, r.top - b.top + r.height / 2]; });
    svg.setAttribute('viewBox', `0 0 ${b.width} ${b.height}`);
    let d = `M${pts[0]}`; for (let i = 1; i < pts.length; i++) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], m = (y0 + y1) / 2; d += `C${x0} ${m} ${x1} ${m} ${x1} ${y1}`; }
    base.setAttribute('d', d); line.setAttribute('d', d); len = line.getTotalLength(); line.style.strokeDasharray = len; stops = pts.map(p => p[1]);
  };

  // The statement inks in word by word
  const say = $('.say'); say.innerHTML = say.textContent.split(' ').map(w => `<span>${w}</span>`).join(' ');
  const words = $$('span', say);

  const seats = $('.seats'), num = $('#n35'), alt = $('#alt'), bar = $('#bar'), nav = $('.nav'), days = $$('.days i'), rows = $$('.mosaic .row');
  let shownSeats = -1, queued = false;
  const onScroll = () => {
    queued = false; const vh = innerHeight, max = document.documentElement.scrollHeight - vh, p = max > 0 ? clamp(scrollY / max) : 0;
    bar.style.transform = `scaleX(${p})`; alt.textContent = Math.round(p * PEAK).toLocaleString('en-IN') + ' m'; nav.classList.toggle('sc', scrollY > 24);
    const sb = steps.getBoundingClientRect();
    if (sb.top < vh && sb.bottom > -vh && len) {
      const y0 = stops[0], y1 = stops[stops.length - 1], k = still ? 1 : clamp((vh * .62 - sb.top - y0) / (y1 - y0)), at = len * k, pt = line.getPointAtLength(at);
      line.style.strokeDashoffset = len - at; head.setAttribute('transform', `translate(${pt.x} ${pt.y})`); pins.forEach((e, i) => e.closest('li').classList.toggle('on', pt.y >= stops[i] - 4));
    }
    const cb = seats.getBoundingClientRect(), n = still ? 35 : Math.round(35 * clamp((vh * .8 - cb.top) / (vh * .75)));
    if (n !== shownSeats) { shownSeats = n; num.textContent = n; window.basecamp?.seats(n); }
    if (!still) rows.forEach((r, i) => { const b = r.getBoundingClientRect(); if (b.top < vh && b.bottom > 0) r.style.transform = `translateX(${((b.top + b.height / 2) / vh - .5) * (i % 2 ? -46 : 46)}px)`; });
    const wb = say.getBoundingClientRect(), wn = still ? words.length : Math.round(words.length * clamp((vh * .88 - wb.top) / (vh * .3 + wb.height)));
    words.forEach((w, i) => w.classList.toggle('on', i < wn));
    const db = days[0].parentElement.getBoundingClientRect(), dn = still ? 90 : Math.round(90 * clamp((vh * .92 - db.top) / (vh * .5)));
    days.forEach((d, i) => d.classList.toggle('on', i < dn));
  };
  const ask = () => { if (!queued) { queued = true; requestAnimationFrame(onScroll); } };
  // Navbar: leaves on the way down, returns on the way up. Small jitters are ignored, and it stays while the mobile menu is open.
  let turnY = scrollY, goingDown = false;
  addEventListener('scroll', () => {
    const y = clamp(scrollY, 0, document.documentElement.scrollHeight - innerHeight); // no rubber-band
    if (goingDown ? y > turnY : y < turnY) turnY = y;
    else if (Math.abs(y - turnY) > 8) { goingDown = !goingDown; turnY = y; }
    nav.classList.toggle('away', goingDown && y > 90 && !$('.menu').open);
  }, { passive: true });
  addEventListener('scroll', ask, { passive: true }); addEventListener('resize', () => { layTrail(); ask(); });
  document.fonts.ready.then(() => { layTrail(); onScroll(); }); addEventListener('load', () => { layTrail(); onScroll(); });

  // Resolutions. scenes.js draws this in 3D; everything but the headline here is the flat version for browsers without WebGL.
  // Flat version: struck out, broken into letters, piled into a mountain with the last one as its flag
  const reso = $('.reso'), stageEl = $('.stage'), olds = $$('.old', reso), one = $('.one'), flag = $('.one span'), mast = $('.mast'), halo = $('.halo'), ring = $('path', halo), glowEl = $('.glow'), night = $('.night'), cap = $('.cap'), copy = $('.end-copy'), lede = $('.end-copy .lede');
  const seg = (p, a, d) => clamp((p - a) / d), io = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2, rnd = i => { const v = Math.sin(i * 127.1 + 3.7) * 43758.5453; return v - Math.floor(v); };
  const glyph = [], cuts = [];
  olds.forEach((li, row) => {
    const text = li.textContent; li.setAttribute('aria-label', text); li.textContent = '';
    [...text].forEach((c, j) => { const e = document.createElement('i'); e.setAttribute('aria-hidden', 'true'); if (c === ' ') e.className = 'sp'; else { e.textContent = c; glyph.push({ e, row, at: j / text.length }); } li.append(e); });
    const cut = document.createElement('b'); cut.className = 'cut'; li.append(cut); cuts.push(cut);
  });
  let S = null, now = -1, live = false, px = -999, py = -999;
  const layReso = () => {
    glyph.forEach(g => { g.e.style.transform = ''; }); flag.style.transform = '';
    const o = stageEl.getBoundingClientRect(), w = o.width, h = o.height, fs = parseFloat(getComputedStyle(olds[0]).fontSize), small = w < 700, k = small ? 1.5 : 1;
    const stepX = fs * k * .66, stepY = fs * k * .56, wide = Math.min(w * (small ? 1.04 : .84), 1240), N = glyph.length;
    let rows = [], R = 4; for (; R < 12; R++) { const wt = [...Array(R)].map((_, r) => Math.pow(R - r, 1.1)), sum = wt.reduce((a, b) => a + b); rows = wt.map(x => Math.max(1, Math.round(N * x / sum))); if (rows[0] * stepX <= wide) break; }
    const f = flag.getBoundingClientRect(), u = Math.min(3.1, Math.max(1.75, h * .0029)), fk = Math.min(u * 15 / (f.height * 1.02), w * (small ? .56 : .5) / f.width) * (small ? 1 : 1.12), fw = f.width * fk, poleX = w / 2 - fw * (small ? .36 : .3), top = h - R * stepY - fs * k * .1;
    let n = 0; rows.forEach((c, r) => { const last = r === rows.length - 1 ? N - n : c, set = glyph.slice(n, n + last); n += last;
      set.forEach(g => { const b = g.e.getBoundingClientRect(); g.x = b.left - o.left + b.width / 2; g.y = b.top - o.top + b.height / 2; });
      const mid = w / 2 + (poleX - w / 2) * Math.pow(r / Math.max(1, rows.length - 1), .7);
      set.sort((a, b) => a.x - b.x).forEach((g, i) => { const id = n * 31 + i; g.tx = mid + (i - (set.length - 1) / 2) * stepX + (rnd(id) - .5) * stepX * .5; g.ty = h - (r + .42) * stepY + (rnd(id + 9) - .5) * stepY * .45; g.rot = (rnd(id + 5) - .5) * 210; g.k = k; g.hop = .5 + rnd(id + 2);
        const lit = clamp((r / rows.length) * .85 + (g.tx > mid ? .22 : 0) + (rnd(id + 4) - .5) * .3); g.e.style.setProperty('--lit', `color-mix(in srgb,#fff4ea ${Math.round(lit * 100)}%,#ff8a68)`); }); });
    S = { h, w, poleX, top, u, fk, fx: f.left - o.left, fy: f.top - o.top, fh: f.height, pad: fs * .34 };
    mast.style.cssText = `left:${poleX - 4 * u / 2}px;width:${4 * u}px;top:${top - 70 * u + 3 * u}px;height:${70 * u}px`;
    halo.style.cssText = `width:${100 * u}px;height:${100 * u}px;left:${poleX - 50 * u}px;top:${top - 71 * u}px`; stageEl.style.setProperty('--px', poleX + 'px'); now = -1;
  };
  const drawReso = p => {
    if (reso.classList.contains('gl')) { // the 3D scene has the letters and the flag
      const c = seg(p, .8, .08); night.style.opacity = .5 * (1 - seg(p, .3, .22)); cap.style.opacity = 1 - seg(p, .03, .06);
      copy.style.opacity = c; copy.style.transform = `translateY(${(1 - io(c)) * 34}px)`; copy.style.visibility = c ? 'visible' : 'hidden'; lede.style.opacity = seg(p, .85, .07); return;
    }
    const { h, poleX, top, u, fk, fx, fy, fh, pad } = S;
    cuts.forEach((c, i) => { const s = seg(p, .05 + i * .11, .055); c.style.transform = `scaleX(${io(s)})`; c.style.opacity = 1 - seg(p, .13 + i * .11, .05); });
    glyph.forEach(g => {
      const q = seg(p, .115 + g.row * .11 + g.at * .05 + rnd(g.rot) * .015, .15); let y = 0, x = 0, r = 0, k = 1;
      if (q > 0) { const fall = q < .8 ? Math.pow(q / .8, 2) : 1 - Math.sin((q - .8) / .2 * Math.PI) * .055 * g.hop; x = (g.tx - g.x) * (1 - Math.pow(1 - q, 1.7)); y = (g.ty - g.y) * fall; r = g.rot * Math.min(1, q * 1.12); k = 1 + (g.k - 1) * q; }
      if (q === 1) { const dx = g.tx - px, dy = g.ty - py, near = Math.exp(-(dx * dx + dy * dy) / 5200); y -= near * 46 * g.hop; r += near * 50 * (dx < 0 ? -1 : 1); }
      g.e.style.transform = q ? `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) rotate(${r.toFixed(1)}deg) scale(${k.toFixed(3)})` : ''; g.e.classList.toggle('loose', q > 0); g.e.classList.toggle('down', q > .8);
    });
    const m = io(seg(p, .56, .18)), fly = io(seg(p, .7, .11)), flagTop = top - 67 * u, tx = poleX + 2 * u + pad * fk - fx, ty = flagTop + (fh * .14 * fk) * .6 - fy;
    flag.style.transform = `translate(${tx * m}px,${ty * m - Math.sin(m * Math.PI) * h * .05}px) scale(${1 + (fk - 1) * m})`; flag.style.setProperty('--fly', fly); one.classList.toggle('up', fly > .4);
    mast.style.transform = `scaleY(${io(seg(p, .66, .09))})`; ring.style.strokeDashoffset = 1.02 * (1 - io(seg(p, .72, .16))); halo.style.opacity = seg(p, .71, .02);
    glowEl.style.opacity = io(seg(p, .5, .4)); night.style.opacity = .5 * (1 - seg(p, .42, .28)); cap.style.opacity = 1 - seg(p, .12, .1);
    const c = seg(p, .79, .1), l = seg(p, .85, .08); copy.style.opacity = c; copy.style.transform = `translateY(${(1 - io(c)) * 34}px)`; copy.style.visibility = c ? 'visible' : 'hidden'; lede.style.opacity = l;
  };
  const wantReso = () => still ? 1 : clamp(-reso.getBoundingClientRect().top / (reso.offsetHeight - innerHeight));
  const loopReso = () => { if (S) { const w = wantReso(); now = now < 0 || Math.abs(w - now) > .5 ? w : now + (w - now) * .16; if (Math.abs(w - now) < .0004) now = w; window.basecamp && (window.basecamp.p = now); drawReso(now); } if (live && !still) requestAnimationFrame(loopReso); };
  new IntersectionObserver(es => { const on = es[es.length - 1].isIntersecting; if (on && !live) { live = true; loopReso(); } live = on; }).observe(reso);
  if (!still) { stageEl.addEventListener('pointermove', e => { const b = stageEl.getBoundingClientRect(); px = e.clientX - b.left; py = e.clientY - b.top; }); stageEl.addEventListener('pointerleave', () => { px = py = -999; }); }
  let laidW = 0; const relay = () => { laidW = innerWidth; layReso(); drawReso(now = wantReso()); };
  document.fonts.ready.then(relay); addEventListener('resize', () => { if (matchMedia('(hover:hover)').matches || innerWidth !== laidW) relay(); });

  // Ticket: the headline starts big and centred, then steps aside for the phone. The name field arrives with the ticket.
  const pinT = $('.ticket'), lines = $$('.ticket h2>*'), who = $('.who'); let T = null, tNow = -1, tLive = false;
  const layTicket = () => {
    lines.forEach(l => { l.style.transform = ''; }); if (root.classList.contains('flat')) { who.style.cssText = ''; T = null; return; }
    const w = innerWidth, h = $('.tstage').offsetHeight, o = $('.tstage').getBoundingClientRect().top, k = w < 900 ? Math.min(1.08, w * .92 / lines[1].offsetWidth) : Math.min(1.75, w * .86 / lines[1].offsetWidth), gap = lines[0].offsetHeight * k;
    T = lines.map((l, i) => { const b = l.getBoundingClientRect(); return { k, x: w / 2 - b.width * k / 2 - b.left, y: h * (w < 900 ? .4 : .46) + (i - .5) * gap - (b.top - o + b.height / 2), w0: w < 900 ? w / 2 - b.width / 2 - b.left : 0 }; }); tNow = -1;
  };
  const drawTicket = p => {
    if (!T) return; const k = io(seg(p, .16, .26)), q = still ? 1 : io(seg(p, .76, .12));
    lines.forEach((l, i) => { const a = T[i], m = io(clamp(k * 1.12 - i * .12)); l.style.transform = `translate(${a.x * (1 - m) + a.w0 * m}px,${a.y * (1 - m)}px) scale(${a.k + (1 - a.k) * m})`; });
    who.style.opacity = q; who.style.transform = `translateY(${(1 - q) * 28}px)`; who.style.visibility = q ? 'visible' : 'hidden';
  };
  const wantTicket = () => still ? 1 : clamp(-pinT.getBoundingClientRect().top / (pinT.offsetHeight - innerHeight));
  const loopTicket = () => { const w = wantTicket(); tNow = tNow < 0 || Math.abs(w - tNow) > .5 ? w : tNow + (w - tNow) * .14; if (Math.abs(w - tNow) < .0004) tNow = w; window.basecamp && (window.basecamp.ticket = tNow); drawTicket(tNow); if (tLive && !still) requestAnimationFrame(loopTicket); };
  new IntersectionObserver(es => { const on = es[es.length - 1].isIntersecting; if (on && !tLive) { tLive = true; loopTicket(); } tLive = on; }).observe(pinT);
  const relayTicket = () => { layTicket(); drawTicket(wantTicket()); }; document.fonts.ready.then(relayTicket); addEventListener('resize', relayTicket);
  new MutationObserver(() => { if (root.classList.contains('flat') && T) relayTicket(); }).observe(root, { attributeFilter: ['class'] });

  // Three ways: fly the ridge from peak to peak. World units are the photo's: 1800 wide, ridge between y 650 and 850.
  (() => {
    const leg = $('.leg'), view = $('.vista'), cv = $('.vista canvas'), x = cv.getContext('2d'), sky = $('.vista .sky'), words = $$('.words b'), items = $$('.vista li'), title = $('.vista h2'), range = new Image(); range.src = 'assets/page/ways-range.webp';
    const CAMP = [905, 968], PEAKS = [[428, 700], [971, 655], [1414, 747]];
    const via = [[[775, 956], [655, 934], [562, 902], [604, 868], [510, 832], [452, 800], [486, 768], [420, 738]], [[934, 934], [886, 900], [942, 858], [902, 812], [986, 778], [944, 728], [996, 694]], [[1035, 956], [1170, 934], [1262, 900], [1222, 862], [1322, 834], [1296, 800], [1384, 780]]];
    const cr = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
    const routes = via.map((v, i) => { const p = [CAMP, ...v, PEAKS[i]], o = []; for (let j = 0; j < p.length - 1; j++) for (let t = 0; t < 1; t += .05) { const q = [p[j - 1] || p[j], p[j], p[j + 1], p[j + 2] || p[j + 1]]; o.push([cr(...q.map(k => k[0]), t), cr(...q.map(k => k[1]), t)]); } o.push(PEAKS[i]); let d = 0; return o.map((k, j) => { if (j) d += Math.hypot(k[0] - o[j - 1][0], k[1] - o[j - 1][1]); return [k[0], k[1], d]; }); });
    const flakes = [...Array(70)].map((_, i) => [rnd(i), rnd(i + 99), .4 + rnd(i + 200) * 1.3]);
    let G = null, now = -1, on = false, mx = 0, tx = 0, t0 = performance.now();
    const T0 = .1, SPAN = .235; // when the first peak starts, and how long each one lasts
    const lay = () => {
      const w = view.clientWidth, h = view.clientHeight, d = Math.min(devicePixelRatio, 2), small = w < 760; cv.width = w * d; cv.height = h * d;
      items.forEach(e => { e.style.transform = ''; }); const o = view.getBoundingClientRect(), list = $('.vista ul').offsetTop, headEnd = title.offsetTop + title.offsetHeight;
      const s0 = Math.max(w * 1.03 / 1800, w / 1240), s1 = w / (small ? 430 : 900), wideY = small ? headEnd + (list - headEnd) * .36 : Math.max(headEnd + 84, h * .35);
      G = { w, h, d, small, wide: { x: small ? 915 : 900, y: 655, s: small ? s0 : w * 1.03 / 1800, at: wideY }, open: small ? h * .54 : h * .43, near: PEAKS.map(p => ({ x: Math.min(1800 - w / 2 / s1, Math.max(w / 2 / s1, p[0])), y: p[1], s: s1, at: h * (small ? .5 : .575) })) };
      G.items = items.map(e => { const b = e.getBoundingClientRect(); return { dx: o.left + w / 2 - b.left - b.width / 2, dy: h - (small ? 64 : h * .07) - (b.bottom - o.top) }; });
      G.words = words.map(e => { e.style.fontSize = '200px'; const k = Math.min(h * (small ? .24 : .43) / 200, w * .9 / e.offsetWidth), fs = 200 * k; e.style.fontSize = fs + 'px'; return { fs, x: w / 2 - e.offsetWidth / 2 }; });
    };
    const mix = (a, b, k) => a + (b - a) * k, blend = (a, b, k) => ({ x: mix(a.x, b.x, k), y: mix(a.y, b.y, k), s: Math.exp(mix(Math.log(a.s), Math.log(b.s), k)), at: mix(a.at, b.at, k) });
    const flag = (X, Y, z, up, t, ring) => { // a flag, which becomes the whole logo in the last shot
      if (up <= 0) return; const e = 1 - Math.pow(1 - up, 3), k = z * e; x.save(); x.translate(X, Y + 5 * z);
      x.lineCap = 'round'; x.strokeStyle = '#f4f2ed'; x.lineWidth = 7 * k; x.beginPath(); x.arc(0, -18 * k, 34 * k, -Math.PI / 2 + .245, -Math.PI / 2 + .245 + (Math.PI * 2 - .49) * ring); if (ring > 0) x.stroke();
      x.fillStyle = '#ff5a36'; x.fillRect(-4 * k, -70 * k, 8 * k, 70 * k); x.beginPath(); x.moveTo(4 * k, -70 * k); const n = 8, wv = i => Math.sin(t * 5 - i * .75) * 1.9 * k * i / n; for (let i = 0; i <= n; i++) x.lineTo((4 + 26 * i / n) * k, (-70 + 8 * i / n) * k + wv(i)); for (let i = n; i >= 0; i--) x.lineTo((4 + 26 * i / n) * k, (-54 - 8 * i / n) * k + wv(i)); x.fill(); x.restore();
    };
    const draw = (p, t) => {
      const { w, h, d } = G, phase = i => p - T0 - i * SPAN; let cam = { ...G.wide, at: G.open };
      G.near.forEach((n, i) => { cam = blend(cam, n, io(seg(p, T0 + i * SPAN - (i ? .055 : .02), .13))); }); const end = io(seg(p, T0 + 3 * SPAN - .02, .13)); cam = blend(cam, G.wide, end);
      const z = cam.s / G.wide.s, px = (v, f = 1) => w / 2 + (v - cam.x) * cam.s * f - mx * 26 * z * f, py = v => cam.at + (v - cam.y) * cam.s;
      sky.style.transform = `translate(${((900 - cam.x) / 1800 * w * .11 - mx * 8).toFixed(1)}px,${((cam.at - G.wide.at) * .25).toFixed(1)}px) scale(${(1 + (z - 1) * .05).toFixed(4)})`;
      x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, w, h); x.imageSmoothingQuality = 'high';
      if (range.complete && range.naturalWidth) x.drawImage(range, px(0), py(600), 1800 * cam.s, 600 * cam.s);
      const base = py(1200); const fade = x.createLinearGradient(0, base - 110 * cam.s, 0, base); fade.addColorStop(0, '#04060f00'); fade.addColorStop(1, '#04060f'); x.fillStyle = fade; x.fillRect(0, base - 110 * cam.s, w, 110 * cam.s); if (base < h) { x.fillStyle = '#04060f'; x.fillRect(0, base - 1, w, h - base + 1); }
      // camp
      const cx = px(CAMP[0]), cy = py(CAMP[1]), cs = Math.max(cam.s, .5), lit = .85 + .15 * Math.sin(t * 7) * Math.sin(t * 2.3), g = x.createRadialGradient(cx, cy, 0, cx, cy, 90 * cs); g.addColorStop(0, `rgba(255,120,70,${.55 * lit})`); g.addColorStop(1, 'rgba(255,90,54,0)'); x.fillStyle = g; x.fillRect(cx - 90 * cs, cy - 90 * cs, 180 * cs, 180 * cs);
      for (const [a, b, c] of [[-30, 3, .8], [28, 4, .85], [0, 6, 1.15]]) { const X = cx + a * cs, Y = cy + b * cs, k = cs * c; x.fillStyle = '#ff7a4a'; x.beginPath(); x.moveTo(X - 15 * k, Y); x.lineTo(X, Y - 19 * k); x.lineTo(X + 15 * k, Y); x.fill(); x.fillStyle = '#ffd2a8'; x.beginPath(); x.moveTo(X - 5 * k, Y); x.lineTo(X, Y - 13 * k); x.lineTo(X + 5 * k, Y); x.fill(); }
      // routes and flags
      routes.forEach((r, i) => {
        const q = phase(i), go = io(seg(q, -.035, .135)), len = r[r.length - 1][2] * go; if (go <= 0) return; let head = r[0]; x.beginPath(); x.moveTo(px(r[0][0]), py(r[0][1])); for (const k of r) { if (k[2] > len) break; x.lineTo(px(k[0]), py(k[1])); head = k; }
        x.lineJoin = x.lineCap = 'round'; x.setLineDash([]); x.strokeStyle = 'rgba(255,90,54,.28)'; x.lineWidth = 3.4 + 5.5 * z; x.stroke(); x.strokeStyle = '#fff1e6'; x.lineWidth = 1.5 + 1.1 * z; x.setLineDash([.1, 4 + 4.2 * z]); x.stroke(); x.setLineDash([]);
        const X = px(head[0]), Y = py(head[1]); if (go < 1) { const hg = x.createRadialGradient(X, Y, 0, X, Y, 26 * z); hg.addColorStop(0, 'rgba(255,240,225,.95)'); hg.addColorStop(.2, 'rgba(255,140,90,.7)'); hg.addColorStop(1, 'rgba(255,90,54,0)'); x.fillStyle = hg; x.fillRect(X - 26 * z, Y - 26 * z, 52 * z, 52 * z); }
        flag(px(PEAKS[i][0]), py(PEAKS[i][1]), G.small ? .62 + .2 * (z - 1) : .72 + .5 * (z - 1), seg(q, .088, .035), t, io(seg(p, .9 + i * .012, .06)));
      });
      x.fillStyle = '#fff'; for (const [a, b, c] of flakes) { x.globalAlpha = .16 + .2 * (c - .4); const X = ((a + t * .008 * c - cam.x / 1800 * .5 * c) % 1 + 1) % 1 * w, Y = (b + t * .014 * c) % 1 * h; x.beginPath(); x.arc(X, Y, c * (.7 + .35 * z), 0, 7); x.fill(); } x.globalAlpha = 1;
      // words behind the ridge, captions in front
      const away = io(seg(p, .07, .05)) * (1 - io(seg(p, .87, .06))); title.style.opacity = 1 - away; title.style.transform = `translateY(${-away * 26}px)`;
      words.forEach((e, i) => { const W2 = G.words[i], q = phase(i), k = io(seg(q, .022, .075)) * (1 - io(seg(q, .185, .055))); e.style.visibility = k > 0 ? 'visible' : 'hidden'; if (k > 0) e.style.transform = `translate(${W2.x + (px(PEAKS[i][0]) - w / 2) * .12 - mx * 14}px,${G.near[i].at - W2.fs * .73 + (1 - k) * W2.fs * 1.05}px)`; });
      items.forEach((e, i) => { const q = phase(i), k = io(seg(q, .075, .05)) * (1 - io(seg(q, .185, .04))), a = Math.max(k, io(seg(p, .87 + i * .015, .06))), m = p > .86 ? 0 : 1, n = G.items[i]; e.firstElementChild.style.opacity = 1 - m; e.style.opacity = a; e.style.visibility = a > 0 ? 'visible' : 'hidden'; e.style.transform = `translate(${n.dx * m}px,${n.dy * m + (1 - a) * 22}px)`; });
    };
    const want = () => still ? 1 : clamp(-leg.getBoundingClientRect().top / (leg.offsetHeight - innerHeight));
    const loop = () => { if (!G) return; const w = want(); now = now < 0 || Math.abs(w - now) > .5 ? w : now + (w - now) * .13; if (Math.abs(w - now) < .0003) now = w; mx += (tx - mx) * .05; draw(now, still ? .4 : (performance.now() - t0) / 1000); if (on && !still) requestAnimationFrame(loop); };
    const fresh = () => { lay(); now = -1; if (!on || still) loop(); };
    if (!still && matchMedia('(hover:hover)').matches) view.addEventListener('pointermove', e => { tx = e.clientX / innerWidth - .5; });
    range.onload = fresh; document.fonts.ready.then(fresh); addEventListener('resize', fresh);
    new IntersectionObserver(es => { const v = es[es.length - 1].isIntersecting; if (v && !on) { on = true; loop(); } on = v; }).observe(leg);
  })();

  // Partners: cloth flags on ropes. Each flag is painted once, then drawn in thin upright strips that ripple; scrolling and the pointer add wind.
  (() => {
    const box = $('.lines'), cv = $('.lines canvas'), c = cv.getContext('2d'), lis = $$('.lines li'), t0 = performance.now();
    let w = 0, h = 0, d = 1, rows = [], on = false, gust = 0, blow = 0, lastY = scrollY, ptr = null, last = 0;
    const paint = f => {
      const m = document.createElement('canvas'); m.width = Math.ceil(f.w * d); m.height = Math.ceil(f.h * d); const x = m.getContext('2d'); x.scale(d, d); x.fillStyle = f.o ? '#c23413' : '#0b0d17'; x.fillRect(0, 0, f.w, f.h);
      x.fillStyle = f.host ? '#ff5a36' : 'rgba(255,255,255,.13)'; x.fillRect(0, f.h - (f.host ? 9 : 7), f.w, f.host ? 9 : 7); x.fillStyle = 'rgba(255,255,255,.1)'; x.fillRect(0, 0, f.w, 8);
      x.strokeStyle = 'rgba(255,255,255,.34)'; x.setLineDash([4, 3.5]); x.lineWidth = 1; x.strokeRect(5.5, 11.5, f.w - 11, f.h - 26);
      const im = f.img; if (im.naturalWidth) { const k = Math.min((f.w - 24) * f.k / im.naturalWidth, (f.h - 28) * (f.k + .1) / im.naturalHeight), W = im.naturalWidth * k, H = im.naturalHeight * k; x.imageSmoothingQuality = 'high'; x.drawImage(im, (f.w - W) / 2, (f.h - H) / 2 - 1, W, H); }
      f.tex = m;
      const s = document.createElement('canvas'), q = 26; s.width = (f.w + q * 2) / 2; s.height = (f.h + q * 2) / 2; const y = s.getContext('2d'); y.scale(.5, .5); y.shadowColor = 'rgba(60,20,8,.34)'; y.shadowBlur = 11; y.shadowOffsetX = 2000; y.fillRect(q - 4000, q, f.w, f.h); f.sh = s; f.q = q;
    };
    const lay = () => {
      const keep = new Map(rows.flatMap(r => r.flags.map(f => [f.li, f.t]))); lis.forEach(l => { l.style.transform = ''; });
      w = box.clientWidth; h = box.clientHeight; d = Math.min(devicePixelRatio, 2); cv.width = w * d; cv.height = h * d; const o = box.getBoundingClientRect(), by = {};
      lis.forEach((li, i) => { const e = li.firstElementChild, b = e.getBoundingClientRect(), f = { li, i, x: b.left - o.left, y: b.top - o.top, w: b.width, h: b.height, k: +li.dataset.k, o: li.classList.contains('o'), host: li.classList.contains('host'), img: $('img', e), t: keep.get(li) ?? -1, calm: 0 }; (by[Math.round(f.y)] ||= []).push(f); });
      rows = Object.values(by).sort((a, b) => a[0].y - b[0].y).map((flags, n) => ({ n, flags: flags.sort((a, b) => a.x - b.x), y: flags[0].y, sag: Math.min(46, w * .034) * (n % 2 ? .75 : 1) }));
      rows.forEach(r => { r.t = r.flags.some(f => f.t >= 0) ? 0 : -1; r.flags.forEach(f => { f.li.style.transform = `translateY(${(ropeY(r, f.x + f.w / 2, 0, 0) - r.y).toFixed(1)}px)`; paint(f); }); });
    };
    const ropeY = (r, x, t, a) => { const u = x / w * 2 - 1; return r.y + r.sag * (1 - u * u) - r.sag * .55 + Math.sin(t * 1.3 + x * .006 + r.n) * a; };
    const back = x => 1 + 2.2 * Math.pow(x - 1, 3) + 1.2 * Math.pow(x - 1, 2);
    const draw = now => {
      const t = (now - t0) / 1000, wind = 1 + blow * 1.7; c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, w, h); const top = box.getBoundingClientRect().top;
      for (const r of rows) {
        if (r.t < 0 && (still || top + r.y < innerHeight * .82)) r.t = now; if (r.t < 0) continue;
        const pull = still ? 1 : io(clamp((now - r.t) / 900)), end = w * pull, a = still ? 0 : 1.6 + blow * 3;
        for (const f of r.flags) {
          if (f.t < 0 && end > f.x + f.w * .5) { f.t = now; f.li.classList.add('up'); } if (f.t < 0) continue;
          const un = still ? 1 : back(clamp((now - f.t) / 1050)), over = ptr && ptr.x > f.x && ptr.x < f.x + f.w && ptr.y > f.y && ptr.y < f.y + f.h; f.calm += ((over ? 1 : 0) - f.calm) * .08;
          const amp = f.h * .032 * wind * (1 - f.calm * .75), sway = f.w * .026 * wind * (1 - f.calm * .75), H = f.h * un, lift = 1 - .035 * blow * (1 + Math.sin(t * 3 + f.i)), n = Math.ceil(f.w / 3), sw = f.w / n, mid = ropeY(r, f.x + f.w / 2, t, a);
          c.globalAlpha = Math.max(0, Math.min(1, un)); c.drawImage(f.sh, f.x - f.q + 9 + sway, mid - f.q + 15, f.w + f.q * 2, H + f.q * 2); c.globalAlpha = 1;
          const folds = c.createLinearGradient(f.x, 0, f.x + f.w, 0), edge = [];
          for (let i = 0; i <= n; i++) {
            const u = i / n, ph = u * 6.6 - t * (2 + blow * 1.2) + f.i * 1.9, wave = Math.sin(ph) + .35 * Math.sin(ph * 2.1 + 1), slope = Math.cos(ph) + .5 * Math.cos(ph * 2.1 + 1), x = f.x + i * sw, y = ropeY(r, x, t, a) + 3, hh = H * lift + amp * wave, sx = sway * (Math.sin(t * 1.1 + f.i) + .6 * wave);
            c.setTransform(d, 0, sx / f.h * d, hh / f.h * d, x * d, y * d); edge.push([x, y, x + sx, y + hh]); if (i % 3 === 0) folds.addColorStop(u, slope > 0 ? `rgba(0,0,0,${(slope * .2 * (1 - f.calm * .6)).toFixed(3)})` : `rgba(255,255,255,${(-slope * .12 * (1 - f.calm * .6)).toFixed(3)})`);
            if (i < n) c.drawImage(f.tex, u * f.tex.width, 0, Math.min(f.tex.width / n * 1.5, f.tex.width * (1 - u)), f.tex.height, 0, 0, i < n - 1 ? sw * 1.5 : sw, f.h);
          }
          c.setTransform(d, 0, 0, d, 0, 0); c.fillStyle = folds; c.beginPath(); for (const q of edge) c.lineTo(q[0], q[1]); for (const q of edge.reverse()) c.lineTo(q[2], q[3]); c.fill();
        }
        c.lineCap = 'round'; const path = off => { c.beginPath(); for (let x = -10; x <= end + 10; x += 12) c.lineTo(x, ropeY(r, x, t, a) + off); c.stroke(); }; c.strokeStyle = '#7d2510'; c.lineWidth = 5; path(1); c.strokeStyle = '#ff5a36'; c.lineWidth = 3.4; path(0); c.strokeStyle = 'rgba(255,240,230,.75)'; c.lineWidth = 1.1; c.setLineDash([3, 6]); path(-.6); c.setLineDash([]);
        for (const f of r.flags) if (f.t >= 0) for (const x of [f.x + 9, f.x + f.w - 9]) { const y = ropeY(r, x, t, a); c.fillStyle = '#0b0d17'; c.beginPath(); c.roundRect(x - 4, y - 7, 8, 17, 3); c.fill(); c.fillStyle = '#ffffff55'; c.fillRect(x - 2, y - 4, 1.5, 10); }
      }
    };
    const loop = now => { const v = Math.min(1, Math.abs(scrollY - lastY) / 45); lastY = scrollY; gust = Math.max(gust * .965, v); blow += (gust - blow) * .07; draw(now); if (on && !still) requestAnimationFrame(loop); };
    const fresh = () => { lay(); if (still || !on) draw(performance.now()); };
    box.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; const o = box.getBoundingClientRect(); ptr = { x: e.clientX - o.left, y: e.clientY - o.top }; }); box.addEventListener('pointerleave', () => { ptr = null; });
    lis.forEach(l => { const m = $('img', l); if (!m.complete) m.onload = () => rows.forEach(r => r.flags.forEach(f => { if (f.img === m) paint(f); })); });
    document.fonts.ready.then(fresh); new ResizeObserver(fresh).observe(box);
    new IntersectionObserver(es => { const v = es[es.length - 1].isIntersecting; if (v && !on) { on = true; lastY = scrollY; if (rows.length) requestAnimationFrame(loop); else { lay(); requestAnimationFrame(loop); } } on = v; }).observe(box);
  })();

  // Mobile menu closes after a choice
  const menu = $('.menu'); $$('.menu a').forEach(a => a.addEventListener('click', () => { menu.open = false; }));
})();
