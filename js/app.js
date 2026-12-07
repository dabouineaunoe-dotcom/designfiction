/* VIGIE — interface : langue, carte en direct, caméras, contenus, conversation et voix. */
{
  'use strict';
  const I = window.I18N, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const store = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* stockage indisponible */ } } };
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const NS = 'http://www.w3.org/2000/svg';

  let lang = store.get('vigie.lang') || 'fr';
  if (!I.langs.includes(lang)) lang = 'fr';
  const T = (k) => I.ui[lang][k] ?? I.ui.fr[k] ?? k;
  const P = (o) => (o && typeof o === 'object' ? o[lang] ?? o.fr : o);
  const loc = () => I.locale[lang];
  const now36 = () => { const d = new Date(); d.setFullYear(2036); return d; };
  const hm = (d) => { const x = new Date(d); x.setFullYear(2036); return x.toLocaleTimeString(loc(), { hour: '2-digit', minute: '2-digit' }); };
  const fmtDur = (sec) => { sec = Math.max(0, Math.round(sec)); const m = Math.floor(sec / 60), s = sec % 60; return m ? `${m} min ${String(s).padStart(2, '0')}` : `${s} s`; };

  /* ------------------------------------------------------------ langue */
  function applyLang() {
    document.documentElement.lang = lang;
    $$('[data-i18n]').forEach((el) => { el.textContent = T(el.dataset.i18n); });
    $$('[data-i18n-aria]').forEach((el) => el.setAttribute('aria-label', T(el.dataset.i18nAria)));
    $$('[data-i18n-title]').forEach((el) => { el.title = T(el.dataset.i18nTitle); el.setAttribute('aria-label', T(el.dataset.i18nTitle)); });
    $$('[data-i18n-ph]').forEach((el) => { el.placeholder = T(el.dataset.i18nPh); });
    $$('[data-lang]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.lang === lang));
    renderFleet(); renderNews(); renderRights(); renderSectorLabels(); renderLive(); renderTicker(); renderChips(lastChips || I.ui[lang].chips);
    $('#chat-status').textContent = T(useLLM ? 'chat.engine.claude' : 'chat.engine.local');
  }
  $$('[data-lang]').forEach((b) => b.addEventListener('click', () => { lang = b.dataset.lang; store.set('vigie.lang', lang); lastChips = null; applyLang(); }));

  /* ------------------------------------------------------------ hero, KPI, bandeau */
  function renderLive() {
    const s = Sim.summary();
    const d = now36();
    $('#hero-date').textContent = cap(d.toLocaleDateString(loc(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })) + ' · ' + hm(d) + ' · Grenoble';
    $('#hero-h').textContent = T('hero.h1').replace('{n}', s.active).replace('{d}', fmtDur(s.avgResp));
    const k = [['kpi.inc', s.active, '', s.critical > 0], ['kpi.drones', s.dronesAir, '/' + s.dronesTotal], ['kpi.robots', s.robotsOut, '/' + s.robotsTotal], ['kpi.shuttles', s.shuttlesOn, '/' + s.shuttlesTotal], ['kpi.bio', s.bioActive, ''], ['kpi.resolved', s.resolvedToday, '']];
    $('#kpis').innerHTML = k.map(([key, v, suf, alert]) => `<div class="${alert ? 'alert' : ''}"><dt>${esc(T(key))}</dt><dd>${v}${suf ? `<small>${suf}</small>` : ''}</dd></div>`).join('');
    $('#fig-bio').textContent = s.bioActive;
    renderFeed();
  }
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

  function renderTicker() {
    const items = Sim.incidents.slice(0, 8).map((i) => `<span class="${i.sev === 3 ? 'sev3' : ''}">${hm(i.t)} · <b>${esc(P(I.types[i.type]))}</b> · ${esc(P(Sim.sector(i.sector).name))} · ${esc(T('st.' + i.status))}</span>`);
    items.splice(3, 0, `<span>${esc(P({ fr: 'Retour accompagné en navette : de 21 h à 5 h, gratuit, sur demande à VIGIE', en: 'Escorted shuttle ride: 9 pm to 5 am, free, on request to VIGIE', es: 'Regreso acompañado en lanzadera: de 21 h a 5 h, gratis, pidiéndolo a VIGIE' }))}</span>`);
    items.push(`<span>${esc(P({ fr: 'Prochaine séance publique du Conseil citoyen de la vigilance : 15 janvier 2037', en: 'Next public session of the Citizens’ Vigilance Council: 15 January 2037', es: 'Próxima sesión pública del Consejo ciudadano de vigilancia: 15 de enero de 2037' }))}</span>`);
    $('#ticker').innerHTML = items.join('');
  }

  /* ------------------------------------------------------------ carte */
  const map = $('#map');
  const svg = (tag, attrs, parent) => { const el = document.createElementNS(NS, tag); for (const k in attrs) el.setAttribute(k, attrs[k]); if (parent) parent.appendChild(el); return el; };
  const ISERE = 'M1000 250 C930 250 880 262 820 238 C760 214 740 170 680 162 C620 154 590 196 540 206 C490 216 450 228 400 206 C350 184 320 150 280 116 C240 82 200 72 150 70 C100 68 50 56 0 44';
  const DRAC = 'M250 700 C240 640 236 590 228 540 C218 470 208 420 198 360 C188 300 182 250 178 190 C176 140 172 100 166 72';
  const layers = {};
  function buildMap() {
    map.innerHTML = '';
    const defs = svg('defs', {}, map);
    defs.innerHTML = `<pattern id="grid" width="26" height="26" patternUnits="userSpaceOnUse" patternTransform="rotate(-8)"><path d="M26 0H0V26" fill="none" stroke="#1b2226" stroke-width="1"/></pattern>
      <radialGradient id="mt" cx=".5" cy=".5" r=".6"><stop offset="0" stop-color="#1f272c"/><stop offset="1" stop-color="#141a1d"/></radialGradient>`;
    svg('rect', { width: 1000, height: 700, fill: '#0e1214' }, map);
    svg('rect', { width: 1000, height: 700, fill: 'url(#grid)' }, map);
    // reliefs : Chartreuse / Bastille au nord, Vercors au sud-ouest, Belledonne à l'est
    const relief = svg('g', { fill: 'url(#mt)', stroke: '#222b30', 'stroke-width': 1 }, map);
    svg('path', { d: 'M300 0 H760 C740 60 700 120 640 140 C590 150 560 140 520 150 C470 162 430 168 390 150 C350 130 320 90 300 0Z' }, relief);
    svg('path', { d: 'M0 420 C60 430 110 470 140 540 C160 600 150 660 160 700 H0Z' }, relief);
    svg('path', { d: 'M1000 380 C960 400 930 460 940 540 C950 610 920 660 930 700 H1000Z' }, relief);
    const topo = svg('g', { fill: 'none', stroke: '#26313a', 'stroke-width': 1 }, map);
    ['M340 20 C380 80 440 120 520 118 C600 116 660 80 700 20', 'M380 30 C420 70 470 92 520 90 C580 88 630 62 660 30', 'M20 470 C70 490 100 540 110 620', 'M960 440 C950 500 960 560 950 640'].forEach((d) => svg('path', { d }, topo));
    // rivières
    svg('path', { d: ISERE, fill: 'none', stroke: '#16303b', 'stroke-width': 30, 'stroke-linecap': 'round' }, map);
    svg('path', { d: ISERE, fill: 'none', stroke: '#1f4250', 'stroke-width': 14, 'stroke-linecap': 'round' }, map);
    svg('path', { d: DRAC, fill: 'none', stroke: '#16303b', 'stroke-width': 22, 'stroke-linecap': 'round' }, map);
    svg('path', { d: DRAC, fill: 'none', stroke: '#1f4250', 'stroke-width': 9, 'stroke-linecap': 'round' }, map);
    // grands axes
    const roads = svg('g', { fill: 'none', stroke: '#2b343b', 'stroke-width': 5, 'stroke-linecap': 'round' }, map);
    ['M180 410 C320 400 520 392 760 410', 'M335 230 C338 340 336 520 350 690', 'M150 640 C360 650 640 640 940 620', 'M210 700 C205 560 192 400 190 220', 'M455 300 C560 290 700 300 850 330', 'M300 265 C360 280 410 290 455 300'].forEach((d) => svg('path', { d }, roads));
    // lignes de navettes Nava
    const lines = svg('g', { fill: 'none', stroke: '#ffd9a0', 'stroke-opacity': .28, 'stroke-width': 2, 'stroke-dasharray': '6 6' }, map);
    ['M215 120 C260 190 280 230 300 265 C380 280 420 290 455 300 C560 300 700 310 850 330', 'M300 520 C330 450 400 430 430 420 C520 430 600 460 640 480 C600 540 540 590 500 610', 'M285 370 C340 340 400 320 455 300 C520 270 600 240 640 235'].forEach((d) => svg('path', { d }, lines));
    // téléphérique de la Bastille
    svg('path', { d: 'M452 238 L440 156', stroke: '#8a97a3', 'stroke-width': 1.5, 'stroke-dasharray': '2 4' }, map);
    // centre de supervision
    const b = svg('g', { transform: `translate(${Sim.BASE.x} ${Sim.BASE.y})` }, map);
    svg('rect', { x: -8, y: -8, width: 16, height: 16, transform: 'rotate(45)', fill: '#fff' }, b);
    svg('rect', { x: -3, y: -3, width: 6, height: 6, transform: 'rotate(45)', fill: '#0e1214' }, b);
    layers.zones = svg('g', {}, map);
    layers.paths = svg('g', {}, map);
    layers.inc = svg('g', {}, map);
    layers.units = svg('g', {}, map);
    layers.labels = svg('g', {}, map);
    Sim.SECTORS.forEach((s) => {
      const g = svg('g', { class: 'm-sector', tabindex: 0, role: 'button', 'data-s': s.id }, layers.zones);
      svg('circle', { class: 'zone', cx: s.x, cy: s.y, r: 58 }, g);
      svg('circle', { class: 'hit', cx: s.x, cy: s.y, r: 62 }, g);
      const ask = () => askSector(s.id);
      g.addEventListener('click', ask);
      g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); ask(); } });
    });
    unitEls.clear(); incEls.clear();
  }
  function renderSectorLabels() {
    if (!layers.labels) return;
    layers.labels.innerHTML = '';
    Sim.SECTORS.forEach((s) => { const t = svg('text', { x: s.x, y: s.y - 64, 'text-anchor': 'middle', class: 'm-label' }, layers.labels); t.textContent = s.short; t.style.cssText = 'font:600 15px Inter,system-ui,sans-serif;fill:#b9c3cb;paint-order:stroke;stroke:#0e1214;stroke-width:4px;pointer-events:none'; });
    $$('.m-sector', map).forEach((g) => g.setAttribute('aria-label', P(Sim.sector(g.dataset.s).name)));
  }
  const unitEls = new Map(), incEls = new Map();
  function unitShape(u) {
    const g = svg('g', { class: 'm-unit' }, layers.units);
    svg('circle', { class: 'halo', r: 16, fill: 'none', stroke: '#fff', 'stroke-width': 2 }, g);
    if (u.kind === 'drone') { svg('circle', { r: 7, fill: '#5a7dff', stroke: '#e9edf0', 'stroke-width': 1.5 }, g); }
    else if (u.kind === 'robot') { svg('rect', { x: -6, y: -6, width: 12, height: 12, rx: 3, fill: '#7fd1b9', stroke: '#0e1214', 'stroke-width': 1.5 }, g); }
    else { svg('rect', { x: -10, y: -6, width: 20, height: 12, rx: 5, fill: '#ffd9a0', stroke: '#0e1214', 'stroke-width': 1.5 }, g); }
    const title = svg('title', {}, g); title.textContent = u.id;
    return g;
  }
  let hlUnit = null, focusSector = null;
  function drawMap() {
    if (!layers.units) return;
    Sim.units.forEach((u) => {
      let el = unitEls.get(u.id);
      if (!el) { el = unitShape(u); unitEls.set(u.id, el); }
      el.setAttribute('transform', `translate(${u.x.toFixed(1)} ${u.y.toFixed(1)})`);
      el.style.opacity = u.status === 'charging' ? .35 : 1;
      el.classList.toggle('hl', u.id === hlUnit);
    });
    layers.paths.innerHTML = Sim.units.filter((u) => u.status === 'mission' || u.status === 'escort' || u.status === 'return').map((u) => `<path class="m-path" d="M${u.x.toFixed(1)} ${u.y.toFixed(1)} L${u.tx.toFixed(1)} ${u.ty.toFixed(1)}"${u.kind === 'shuttle' ? ' style="stroke:#ffd9a0"' : ''}/>`).join('');
    const open = Sim.incidents.filter((i) => i.status !== 'resolved');
    const ids = new Set(open.map((i) => i.id));
    incEls.forEach((el, id) => { if (!ids.has(id)) { el.remove(); incEls.delete(id); } });
    open.forEach((i) => {
      if (incEls.has(i.id)) return;
      const g = svg('g', { class: 'm-inc', transform: `translate(${i.x.toFixed(1)} ${i.y.toFixed(1)})` }, layers.inc);
      svg('circle', { class: 'pulse', r: 12, fill: 'none', stroke: '#ff4a3d', 'stroke-width': 2 }, g);
      svg('circle', { r: 9, fill: 'rgba(255,74,61,.18)', stroke: '#ff4a3d', 'stroke-width': i.sev === 3 ? 3 : 2 }, g);
      const t = svg('title', {}, g); t.textContent = `${i.id} · ${P(I.types[i.type])}`;
      incEls.set(i.id, g);
    });
    $$('.m-sector', map).forEach((g) => {
      const lv = Sim.sectorInfo(g.dataset.s).level;
      g.classList.toggle('lv1', lv === 1); g.classList.toggle('lv2', lv === 2); g.classList.toggle('focus', g.dataset.s === focusSector);
    });
  }
  function highlight(unitId, sectorId) {
    hlUnit = unitId || null; focusSector = sectorId || null; drawMap();
    clearTimeout(highlight.t); highlight.t = setTimeout(() => { hlUnit = null; focusSector = null; drawMap(); }, 10000);
  }

  /* ------------------------------------------------------------ fil */
  function renderFeed() {
    const list = Sim.incidents.filter((i) => i.status !== 'resolved').concat(Sim.incidents.filter((i) => i.status === 'resolved').slice(0, 4)).slice(0, 10);
    $('#feed').innerHTML = list.length ? list.map((i) => `<li class="${i.sev === 3 && i.status !== 'resolved' ? 'sev3' : ''}" data-s="${i.sector}" data-u="${i.unitId || ''}" tabindex="0"><span class="t">${hm(i.t)}</span><span>${esc(P(I.types[i.type]))}<span class="badge s-${i.status}">${esc(T('st.' + i.status))}</span></span><span class="d">${esc(P(Sim.sector(i.sector).name))}${i.unitId ? ' · <span class="mono">' + esc(i.unitId) + '</span>' : ''} · <span class="mono">${esc(i.id)}</span>${i.human && i.status !== 'resolved' ? ' · ' + esc(T('human')) : ''}</span></li>`).join('') : `<li class="empty">${esc(T('live.empty'))}</li>`;
  }
  $('#feed').addEventListener('click', (e) => { const li = e.target.closest('li[data-s]'); if (li) { highlight(li.dataset.u, li.dataset.s); $('#map').scrollIntoView({ behavior: 'smooth', block: 'center' }); } });
  $('#feed').addEventListener('keydown', (e) => { if (e.key === 'Enter') { const li = e.target.closest('li[data-s]'); if (li) highlight(li.dataset.u, li.dataset.s); } });

  /* ------------------------------------------------------------ caméras simulées */
  function mulberry(a) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function makeCam(canvas, getInfo, seed) {
    const r = mulberry(seed);
    const blocks = Array.from({ length: 9 }, () => ({ x: r(), y: r(), w: .12 + r() * .16, h: .1 + r() * .16, lit: r() }));
    const walkers = Array.from({ length: 9 }, () => ({ x: r(), y: r(), a: r() * Math.PI * 2, v: .008 + r() * .01, lane: r() < .5 }));
    const cars = Array.from({ length: 3 }, (v, i) => ({ p: r(), v: .012 + r() * .01, h: i % 2 === 0 }));
    let raf = 0, visible = true, lastT = 0;
    const ctx = canvas.getContext('2d');
    function frame(t) {
      raf = requestAnimationFrame(frame);
      if (!visible || t - lastT < 66) return;
      const dt = Math.min(.2, (t - lastT) / 1000) || .06; lastT = t;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const W = canvas.clientWidth, H = canvas.clientHeight;
      if (!W || !H) return;
      if (canvas.width !== Math.round(W * dpr)) { canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = '#121619'; ctx.fillRect(0, 0, W, H);
      // rues en croix
      const rx = W * .52, ry = H * .55;
      ctx.fillStyle = '#1c2226'; ctx.fillRect(rx - W * .07, 0, W * .14, H); ctx.fillRect(0, ry - H * .08, W, H * .16);
      ctx.strokeStyle = '#3a454d'; ctx.setLineDash([8, 10]); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(rx, 0); ctx.lineTo(rx, H); ctx.moveTo(0, ry); ctx.lineTo(W, ry); ctx.stroke(); ctx.setLineDash([]);
      // toits
      blocks.forEach((b) => {
        const x = b.x * W, y = b.y * H, w = b.w * W, h = b.h * H;
        if (Math.abs(x + w / 2 - rx) < W * .12 + w / 2 || Math.abs(y + h / 2 - ry) < H * .12 + h / 2) return;
        ctx.fillStyle = '#20272c'; ctx.fillRect(x, y, w, h); ctx.fillStyle = '#2a3238'; ctx.fillRect(x, y, w, 3);
        if (b.lit > .6) { ctx.fillStyle = 'rgba(255,217,160,.25)'; ctx.fillRect(x + w * .3, y + h * .3, w * .2, h * .2); }
      });
      // véhicules (plaques floutées)
      cars.forEach((c) => {
        c.p = (c.p + c.v * dt * 3) % 1.2;
        const x = c.h ? c.p * W * 1.1 - 40 : rx - W * .035, y = c.h ? ry - H * .045 : c.p * H * 1.1 - 40;
        ctx.fillStyle = '#5b6670'; c.h ? ctx.fillRect(x, y, 30, 15) : ctx.fillRect(x, y, 15, 30);
        ctx.fillStyle = 'rgba(200,210,220,.5)'; c.h ? ctx.fillRect(x + 27, y + 4, 3, 7) : ctx.fillRect(x + 4, y + 27, 7, 3);
      });
      // piétons : silhouettes floutées encadrées
      walkers.forEach((p) => {
        p.x += Math.cos(p.a) * p.v * dt * 3; p.y += Math.sin(p.a) * p.v * dt * 3;
        if (p.x < 0 || p.x > 1) p.a = Math.PI - p.a; if (p.y < 0 || p.y > 1) p.a = -p.a;
        if (Math.random() < .01) p.a += (Math.random() - .5);
        const x = p.x * W, y = p.y * H;
        ctx.fillStyle = '#9aa6b0'; ctx.beginPath(); ctx.arc(x, y, 3.2, 0, 7); ctx.fill();
        for (let i = 0; i < 4; i++) { ctx.fillStyle = ['#6e7a84', '#8995a0', '#55616a', '#7b8792'][(i + Math.floor(t / 400)) % 4]; ctx.fillRect(x - 4 + (i % 2) * 4, y - 4 + (i >> 1) * 4, 4, 4); }
        ctx.strokeStyle = 'rgba(90,125,255,.85)'; ctx.lineWidth = 1; ctx.strokeRect(x - 7, y - 7, 14, 14);
      });
      // incident éventuel dans ce secteur
      const info = getInfo();
      if (info.incident) {
        const x = W * .3, y = H * .35, k = 1 + .15 * Math.sin(t / 250);
        ctx.strokeStyle = '#ff4a3d'; ctx.lineWidth = 2; ctx.strokeRect(x - 18 * k, y - 14 * k, 36 * k, 28 * k);
      }
      // réticule et incrustations
      ctx.strokeStyle = 'rgba(233,237,240,.5)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(W / 2 - 12, H / 2); ctx.lineTo(W / 2 + 12, H / 2); ctx.moveTo(W / 2, H / 2 - 12); ctx.lineTo(W / 2, H / 2 + 12); ctx.stroke();
      ctx.font = '500 12px "JetBrains Mono", monospace'; ctx.fillStyle = '#e9edf0';
      ctx.fillText(`${info.unit} · 60 m`, 10, 18);
      const time = now36().toLocaleTimeString(loc()); ctx.fillText(time, W - ctx.measureText(time).width - 10, 18);
      if (Math.floor(t / 600) % 2) { ctx.fillStyle = '#ff4a3d'; ctx.beginPath(); ctx.arc(W - ctx.measureText(time).width - 20, 14, 4, 0, 7); ctx.fill(); }
    }
    const io = 'IntersectionObserver' in window ? new IntersectionObserver((es) => { visible = es[0].isIntersecting; }) : null;
    if (io) io.observe(canvas);
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { visible = true; frame(1000); cancelAnimationFrame(raf); visible = false; return { stop() {} }; }
    raf = requestAnimationFrame(frame);
    return { stop() { cancelAnimationFrame(raf); if (io) io.disconnect(); } };
  }
  const camSlots = [];
  function buildCams() {
    const drones = Sim.units.filter((u) => u.kind === 'drone' && u.status !== 'charging').slice(0, 3);
    $('#cams').innerHTML = drones.map((u, i) => `<figure class="cam" data-i="${i}"><canvas role="img"></canvas><figcaption><span class="lbl"></span><span class="blur">${esc(T('cam.blur'))}</span></figcaption></figure>`).join('');
    $$('#cams .cam').forEach((fig, i) => {
      const slot = { unit: drones[i].id, sector: null };
      camSlots[i] = slot;
      makeCam($('canvas', fig), () => camInfo(slot), 7 + i * 13);
    });
    labelCams();
  }
  function camInfo(slot) {
    const u = Sim.units.find((x) => x.id === slot.unit);
    const sid = slot.sector || (u ? Sim.nearestSector(u).id : 'centre');
    return { unit: slot.unit, sector: sid, incident: Sim.incidents.some((i) => i.sector === sid && i.status !== 'resolved') };
  }
  function labelCams() {
    $$('#cams .cam').forEach((fig, i) => {
      const inf = camInfo(camSlots[i]); const name = P(Sim.sector(inf.sector).name);
      $('.lbl', fig).textContent = `${inf.unit} · ${name}`;
      $('canvas', fig).setAttribute('aria-label', `${T('cam.alt')} ${name}, ${T('cam.alt.unit')} ${inf.unit}`);
    });
  }

  /* ------------------------------------------------------------ dispositifs, actualités, droits */
  function renderFleet() {
    $('#fleet').innerHTML = I.fleet.map((f) => `<article class="card"><img src="${f.img}" alt="" loading="lazy" width="800" height="500"><div class="card-b"><span class="tag">${esc(P(f.tag))}</span><h3>${esc(P(f.name))}</h3><p>${esc(P(f.text))}</p><ul>${P(f.specs).map((s) => `<li>${esc(s)}</li>`).join('')}</ul><button type="button" class="btn" data-q="${esc(P(f.ask))}">${esc(T('fleet.ask'))}</button></div></article>`).join('');
  }
  $('#fleet').addEventListener('click', (e) => { const b = e.target.closest('[data-q]'); if (b) { openChat(); send(b.dataset.q); } });
  const NEWS_Q = {
    martinet: { fr: 'Combien de drones sont en vol en ce moment ?', en: 'How many drones are flying right now?', es: '¿Cuántos drones están volando ahora?' },
    nava: { fr: 'Comment fonctionne le retour accompagné en navette ?', en: 'How does the escorted shuttle ride work?', es: '¿Cómo funciona el regreso acompañado en lanzadera?' },
    cairn: { fr: 'Que font les robots Cairn ?', en: 'What do the Cairn robots do?', es: '¿Qué hacen los robots Cairn?' },
    face: { fr: 'Comment fonctionne la reconnaissance faciale ?', en: 'How does facial recognition work?', es: '¿Cómo funciona el reconocimiento facial?' },
    conseil: { fr: 'Qui te contrôle ?', en: 'Who oversees you?', es: '¿Quién te controla?' },
    panne: { fr: 'Est-ce que tu te trompes ?', en: 'Do you make mistakes?', es: '¿Te equivocas?' }
  };
  const fmtDate = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString(loc(), { day: 'numeric', month: 'long', year: 'numeric' }); };
  function renderNews() {
    $('#news').innerHTML = I.news.map((n) => `<button type="button" class="story" data-id="${n.id}"><span class="im"><img src="${n.img}" alt="" loading="lazy" width="800" height="500"></span><span class="b"><span class="meta"><b>${esc(P(n.cat))}</b> · ${esc(fmtDate(n.date))}</span><h3>${esc(P(n.title))}</h3><p>${esc(P(n.lead))}</p><span class="more">${esc(T('news.read'))} →</span></span></button>`).join('');
  }
  let openArticle = null;
  $('#news').addEventListener('click', (e) => {
    const b = e.target.closest('.story'); if (!b) return;
    const n = I.news.find((x) => x.id === b.dataset.id); openArticle = n;
    $('#art-img').src = n.img;
    $('#art-meta').innerHTML = `<b>${esc(P(n.cat))}</b> · ${esc(fmtDate(n.date))}`;
    $('#art-title').textContent = P(n.title); $('#art-lead').textContent = P(n.lead);
    $('#art-text').innerHTML = P(n.body).map((p) => `<p>${esc(p)}</p>`).join('');
    const dlg = $('#article'); if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
    dlg.scrollTop = 0;
  });
  const closeArticle = () => { const d = $('#article'); if (d.close) d.close(); else d.removeAttribute('open'); };
  $('#art-close').addEventListener('click', closeArticle);
  $('#article').addEventListener('click', (e) => { if (e.target.id === 'article') closeArticle(); });
  $('#art-ask').addEventListener('click', () => { closeArticle(); openChat(); send(P(NEWS_Q[openArticle.id])); });
  function renderRights() {
    $('#rights-table tbody').innerHTML = I.rights.rows[lang].map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('');
    $$('#rights-table td').forEach((td) => { td.dataset.l = $$('#rights-table th')[td.cellIndex].textContent; });
    $('#faq').innerHTML = I.rights.faq[lang].map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('');
  }

  /* ------------------------------------------------------------ conversation */
  const chat = $('#chat'), msgs = $('#msgs'), input = $('#input'), launcher = $('#launcher');
  let useLLM = store.get('vigie.engine') === 'claude', speakOn = store.get('vigie.speak') === '1', history = [], lastChips = null, busy = false, started = false, voiceMode = false;
  const trackers = [];

  function openChat() {
    chat.hidden = false; launcher.setAttribute('aria-expanded', 'true');
    if (!started) { started = true; const w = Agent.welcome(lang); addBot(w.text, w); }
    setTimeout(() => { if (!voiceMode && window.matchMedia('(pointer:fine)').matches) input.focus(); }, 50);
  }
  function closeChat() { stopVoice(); chat.hidden = true; launcher.setAttribute('aria-expanded', 'false'); launcher.focus(); }
  $$('[data-open-chat]').forEach((b) => b.addEventListener('click', openChat));
  $$('[data-open-voice]').forEach((b) => b.addEventListener('click', () => { openChat(); startVoiceMode(true); }));
  $$('[data-ask="report"]').forEach((b) => b.addEventListener('click', () => { openChat(); send(P({ fr: 'Je veux signaler un incident', en: 'I want to report an incident', es: 'Quiero avisar de un incidente' })); }));
  $('#chat-close').addEventListener('click', closeChat);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !chat.hidden && !$('#article').open) closeChat(); });
  $('#chat-clear').addEventListener('click', () => { Voice.stopSpeaking(); msgs.innerHTML = ''; history = []; trackers.length = 0; Agent.reset(); const w = Agent.welcome(lang); addBot(w.text, w); });
  const speakBtn = $('#chat-speak');
  speakBtn.setAttribute('aria-pressed', speakOn); speakBtn.hidden = !Voice.canSpeak;
  speakBtn.addEventListener('click', () => { speakOn = !speakOn; store.set('vigie.speak', speakOn ? '1' : '0'); speakBtn.setAttribute('aria-pressed', speakOn); if (!speakOn) Voice.stopSpeaking(); });

  function askSector(id) { openChat(); const n = P(Sim.sector(id).name); send(P({ fr: `Quelle est la situation à ${n} ?`, en: `What is the situation in ${n}?`, es: `¿Cuál es la situación en ${n}?` })); highlight(null, id); }

  function addUser(text) {
    const d = document.createElement('div'); d.className = 'msg user'; d.textContent = text; msgs.appendChild(d); scroll();
  }
  function addBot(text, r = {}) {
    const d = document.createElement('div'); d.className = 'msg bot' + (r.urgent ? ' urgent' : '');
    const p = document.createElement('div'); p.textContent = text; d.appendChild(p);
    msgs.appendChild(d);
    (r.actions || []).forEach((a) => runAction(a, d));
    renderChips(r.chips && r.chips.length ? r.chips : []);
    scroll();
    return d;
  }
  function scroll() { msgs.scrollTop = msgs.scrollHeight; }
  function renderChips(list) {
    lastChips = list;
    $('#chips').innerHTML = (list || []).map((c) => `<button type="button">${esc(c)}</button>`).join('');
  }
  $('#chips').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) send(b.textContent); });

  function runAction(a, bubble) {
    if (a.type === 'unit') {
      const u = Sim.units.find((x) => x.id === a.unit); if (!u) return;
      const box = document.createElement('div'); box.className = 'track';
      box.innerHTML = `<div class="row"><span class="lbl"></span><b>${esc(u.id)}</b></div><div class="bar"><i></i></div><div class="row"><span class="st"></span><b class="eta"></b></div><button type="button">${esc(T('chat.map'))} →</button>`;
      bubble.appendChild(box);
      $('button', box).addEventListener('click', () => { highlight(u.id, a.sector); if (window.innerWidth < 600) closeChat(); $('#map').scrollIntoView({ behavior: 'smooth', block: 'center' }); });
      const tr = { box, unit: u, inc: a.inc, start: Math.max(1, a.inc ? (Sim.incidents.find((i) => i.id === a.inc) || {}).eta || Sim.unitEta(u) : Sim.unitEta(u)) };
      trackers.push(tr); updateTracker(tr);
      highlight(u.id, a.sector);
    } else if (a.type === 'focus') {
      highlight(null, a.sector || null);
    } else if (a.type === 'camera') {
      const fig = document.createElement('figure'); fig.className = 'cam'; fig.style.marginTop = '10px';
      fig.innerHTML = `<canvas role="img"></canvas><figcaption><span></span><span class="blur">${esc(T('cam.blur'))}</span></figcaption>`;
      const drone = Sim.units.filter((u) => u.kind === 'drone').sort((x, y) => Math.hypot(x.x - Sim.sector(a.sector).x, x.y - Sim.sector(a.sector).y) - Math.hypot(y.x - Sim.sector(a.sector).x, y.y - Sim.sector(a.sector).y))[0];
      const slot = { unit: drone ? drone.id : 'M-01', sector: a.sector };
      $('figcaption span', fig).textContent = `${slot.unit} · ${P(Sim.sector(a.sector).name)}`;
      $('canvas', fig).setAttribute('aria-label', `${T('cam.alt')} ${P(Sim.sector(a.sector).name)}`);
      bubble.appendChild(fig);
      makeCam($('canvas', fig), () => camInfo(slot), a.sector.length * 31);
      highlight(slot.unit, a.sector);
    } else if (a.type === 'goto') {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'btn'; b.style.marginTop = '10px';
      b.textContent = (a.target === 'droits' ? T('nav.rights') : T('nav.news')) + ' →';
      b.addEventListener('click', () => { if (window.innerWidth < 600) closeChat(); $('#' + a.target).scrollIntoView({ behavior: 'smooth' }); });
      bubble.appendChild(b);
    }
  }
  function updateTracker(tr) {
    const u = tr.unit, inc = tr.inc ? Sim.incidents.find((i) => i.id === tr.inc) : null;
    let rem, done;
    if (inc) { done = inc.status === 'onscene' || inc.status === 'resolved'; rem = inc.status === 'assigned' ? inc.eta : 0; }
    else { rem = u.status === 'escort' && u.mission === 'pickup' ? Sim.unitEta(u) : 0; done = rem === 0; }
    const label = u.kind === 'drone' ? 'Martinet' : u.kind === 'robot' ? 'Cairn' : 'Nava';
    $('.lbl', tr.box).textContent = label + (tr.inc ? ' · ' + tr.inc : '');
    $('.st', tr.box).textContent = done ? T('chat.arrived') : T('chat.eta');
    $('.eta', tr.box).textContent = done ? '✓' : fmtDur(rem);
    $('.bar i', tr.box).style.width = (done ? 100 : Math.min(98, Math.max(4, 100 - (rem / tr.start) * 100))) + '%';
    tr.box.classList.toggle('done', done);
    return done;
  }

  async function send(text) {
    text = (text || '').trim(); if (!text || busy) return;
    busy = true; input.value = ''; autosize();
    addUser(text); renderChips([]);
    history.push({ role: 'user', content: text });
    const typing = document.createElement('div'); typing.className = 'msg bot typing'; typing.textContent = T('chat.thinking'); msgs.appendChild(typing); scroll();
    if (voiceMode) setVoiceState('thinking');
    let r = null;
    if (useLLM && LLM.available) {
      try {
        r = await LLM.reply(history, lang, (partial) => { typing.classList.remove('typing'); typing.textContent = partial; scroll(); });
        if (!r.text) r = null; else { Agent.understand(text, lang); r.lang = Agent.lang; }
      } catch (e) { r = null; }
    }
    if (!r) { await new Promise((res) => setTimeout(res, 380 + Math.min(900, text.length * 12))); r = Agent.reply(text, lang); }
    typing.remove();
    addBot(r.text, r);
    history.push({ role: 'assistant', content: r.text });
    busy = false;
    const sayLang = I.locale[r.lang && I.locale[r.lang] ? r.lang : Agent.lang] || loc();
    if (voiceMode) { $('#voice-said').textContent = r.text; setVoiceState('speaking'); Voice.speak(r.text, sayLang, afterSpeech); }
    else if (speakOn) Voice.speak(r.text, sayLang);
  }
  $('#composer').addEventListener('submit', (e) => { e.preventDefault(); send(input.value); });
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(input.value); } });
  function autosize() { input.style.height = 'auto'; input.style.height = Math.min(140, input.scrollHeight) + 'px'; }
  input.addEventListener('input', autosize);

  // moteur étendu (Claude), seulement s'il est proposé par l'hôte
  const engineWrap = $('#engine-wrap'), engine = $('#engine');
  LLM.ready.then((s) => {
    if (!s) { useLLM = false; return; }
    engineWrap.hidden = false; engine.checked = useLLM;
    $('#chat-status').textContent = T(useLLM ? 'chat.engine.claude' : 'chat.engine.local');
  });
  engine.addEventListener('change', () => { useLLM = engine.checked; store.set('vigie.engine', useLLM ? 'claude' : 'local'); $('#chat-status').textContent = T(useLLM ? 'chat.engine.claude' : 'chat.engine.local'); });

  /* ------------------------------------------------------------ dictée et mode vocal */
  const micBtn = $('#mic');
  const refreshMic = () => { micBtn.hidden = !Voice.canListen; };
  refreshMic(); window.addEventListener('voice-ready', refreshMic);
  micBtn.addEventListener('click', () => {
    if (Voice.listening) { Voice.stopListening(); return; }
    micBtn.classList.add('on');
    Voice.listen(loc(), (t) => { input.value = t; autosize(); }, (t, err) => {
      micBtn.classList.remove('on');
      if (t) send(t); else if (err === 'denied' || err === 'unsupported') addBot(T(err === 'denied' ? 'voice.denied' : 'voice.nostt'));
    });
  });

  const voice = $('#voice');
  function setVoiceState(st) {
    voice.dataset.state = st;
    $('#voice-state').textContent = T({ idle: 'voice.idle', listening: 'voice.listen', thinking: 'voice.think', speaking: 'voice.speak' }[st]);
  }
  function placeVoice() { const c = $('#composer'); voice.style.bottom = (chat.clientHeight - c.offsetTop) + 'px'; }
  function startVoiceMode(fromClick) {
    voiceMode = true; voice.hidden = false; placeVoice();
    $('#chat-voice').setAttribute('aria-pressed', 'true');
    $('#voice-heard').textContent = ''; $('#voice-said').textContent = '';
    setVoiceState('idle');
    if (!Voice.canListen) { $('#voice-state').textContent = T('voice.nostt'); return; }
    if (fromClick) listenNow();
  }
  function stopVoice() {
    if (!voiceMode) return;
    voiceMode = false; voice.hidden = true; $('#chat-voice').setAttribute('aria-pressed', 'false');
    Voice.stopListening(); Voice.stopSpeaking();
  }
  function listenNow() {
    Voice.stopSpeaking();
    setVoiceState('listening'); $('#voice-heard').textContent = '';
    Voice.listen(loc(), (t) => { $('#voice-heard').textContent = t; }, (t, err) => {
      if (!voiceMode) return;
      if (t) { $('#voice-heard').textContent = '« ' + t + ' »'; send(t); }
      else { setVoiceState('idle'); if (err === 'denied' || err === 'unsupported') $('#voice-state').textContent = T(err === 'denied' ? 'voice.denied' : 'voice.nostt'); }
    });
  }
  function afterSpeech() {
    if (!voiceMode) return;
    // la dictée Claude exige un geste ; l'API du navigateur peut relancer l'écoute seule
    if (Voice.canListen && !Voice.usesDictation) listenNow(); else setVoiceState('idle');
  }
  $('#orb').addEventListener('click', () => {
    const st = voice.dataset.state;
    if (st === 'listening') Voice.stopListening();
    else if (st === 'speaking') { Voice.stopSpeaking(); listenNow(); }
    else if (st === 'idle') { if (Voice.canListen) listenNow(); }
  });
  $('#chat-voice').addEventListener('click', () => { if (voiceMode) stopVoice(); else startVoiceMode(true); });
  $('#voice-end').addEventListener('click', stopVoice);
  window.addEventListener('resize', () => { if (voiceMode) placeVoice(); });

  /* ------------------------------------------------------------ boucle */
  buildMap();
  buildCams();
  applyLang();
  drawMap();
  let n = 0;
  Sim.on('tick', () => {
    drawMap();
    for (let i = trackers.length - 1; i >= 0; i--) if (updateTracker(trackers[i]) && ++trackers[i].doneTicks > 4) trackers.splice(i, 1); else trackers[i].doneTicks = trackers[i].doneTicks || 0;
    if (++n % 4 === 0) { renderLive(); labelCams(); }
    if (n % 60 === 0) renderTicker();
  });
  Sim.on('change', () => { renderFeed(); });
  Sim.start();
}
