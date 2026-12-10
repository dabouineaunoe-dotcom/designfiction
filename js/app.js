/* VIGIE — interface : langue, carte en direct, caméras, contenus, conversation et voix. */
{
  'use strict';
  const I = window.I18N, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const store = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* stockage indisponible */ } } };
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const NS = 'http://www.w3.org/2000/svg';

  let lang = I.langs.includes(store.get('vigie.lang')) ? store.get('vigie.lang') : 'fr';
  if (!I.langs.includes(lang)) lang = 'fr';
  const T = (k) => I.ui[lang][k] ?? I.ui.fr[k] ?? k;
  const P = (o) => (o && typeof o === 'object' ? o[lang] ?? o.fr : o);
  const loc = () => I.locale[lang];
  const locFmt = () => I.locale[lang] + '-u-nu-latn'; // chiffres occidentaux partout, arabe compris
  const now36 = () => { const d = new Date(); d.setFullYear(2036); return d; };
  const hm = (d) => { const x = new Date(d); x.setFullYear(2036); return x.toLocaleTimeString(locFmt(), { hour: '2-digit', minute: '2-digit' }); };
  const DUR = { };
  const fmtDur = (sec) => { sec = Math.max(0, Math.round(sec)); const m = Math.floor(sec / 60), s = sec % 60, u = DUR[lang] || ['min', 's']; return m ? `${m} ${u[0]} ${String(s).padStart(2, '0')}` : `${s} ${u[1]}`; };

  /* ------------------------------------------------------------ langue */
  function applyLang() {
    document.documentElement.lang = lang;
    document.documentElement.dir = I.rtl.includes(lang) ? 'rtl' : 'ltr';
    $$('[data-i18n]').forEach((el) => { el.textContent = T(el.dataset.i18n); });
    $$('[data-i18n-aria]').forEach((el) => el.setAttribute('aria-label', T(el.dataset.i18nAria)));
    $$('[data-i18n-title]').forEach((el) => { el.title = T(el.dataset.i18nTitle); el.setAttribute('aria-label', T(el.dataset.i18nTitle)); });
    $$('[data-i18n-ph]').forEach((el) => { el.placeholder = T(el.dataset.i18nPh); });
    $$('[data-lang]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.lang === lang));
    renderFleet(); renderNews(); renderRights(); renderSectorLabels(); renderLive(); renderTicker(); renderChips(lastChips || I.ui[lang].chips);
    engineStatus();
    if (window.Takeover) Takeover.relabel();
    zoomLabel();
  }
  $$('[data-lang]').forEach((b) => b.addEventListener('click', () => { lang = b.dataset.lang; store.set('vigie.lang', lang); lastChips = null; applyLang(); }));

  /* ------------------------------------------------------------ hero, KPI, bandeau */
  function renderLive() {
    const s = Sim.summary();
    const d = now36();
    $('#top-tag').textContent = (lang === 'ar' ? 'غرونوبل' : 'Grenoble') + ' · ' + d.toLocaleDateString(locFmt(), { day: 'numeric', month: 'short', year: 'numeric' }) + ' · ' + hm(d);
    $('#hero-status').textContent = window.Takeover && Takeover.active ? Takeover.status() : '> ' + T('hero.h1').replace('{n}', s.active).replace('{d}', fmtDur(s.avgResp));
    const k = [['kpi.inc', s.active, '', s.critical > 0], ['kpi.drones', s.dronesAir, '/' + s.dronesTotal], ['kpi.robots', s.robotsOut, '/' + s.robotsTotal], ['kpi.shuttles', s.shuttlesOn, '/' + s.shuttlesTotal], ['kpi.bio', s.bioActive, ''], ['kpi.resolved', s.resolvedToday, '']];
    $('#kpis').innerHTML = k.map(([key, v, suf, alert]) => `<div class="${alert ? 'alert' : ''}"><dt>${esc(T(key))}</dt><dd>${v}${suf ? `<small>${suf}</small>` : ''}</dd></div>`).join('');
    $('#fig-bio').textContent = s.bioActive;
    const v = s.vigilance, vg = $('#ch-vig');
    vg.dataset.l = v.level;
    $('#ch-vig-lvl').textContent = `${T('vig.label')} ${v.level}/4`;
    $$('.ch-meter i', vg).forEach((el, k) => el.classList.toggle('on', k < v.level));
    $('#ch-vig-txt').textContent = `${T('vig.' + v.level)} · ${Sim.sector(v.worst).short} ${v.min}`;
    $('#cm-inc').textContent = s.active; $('#cm-dr').textContent = s.dronesAir + '/' + s.dronesTotal; $('#cm-iss').textContent = `${Sim.sector(v.worst).short} · ${v.min}`;
    renderFeed();
  }
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

  function renderTicker() {
    const items = Sim.incidents.slice(0, 8).map((i) => `<span class="${i.sev === 3 ? 'sev3' : ''}">${hm(i.t)} · <b>${esc(P(I.types[i.type]))}</b> · ${esc(P(Sim.sector(i.sector).name))} · ${esc(T('st.' + i.status))}</span>`);
    items.splice(3, 0, `<span>${esc(P({ fr: 'Retour accompagné en navette : de 21 h à 5 h, gratuit, sur demande à VIGIE', en: 'Escorted shuttle ride: 9 pm to 5 am, free, on request to VIGIE' }))}</span>`);
    (I.drift ? I.drift.ticker : []).forEach((t, k) => items.splice(k ? items.length : 6, 0, `<span class="tick-note">${esc(P(t))}</span>`));
    items.push(`<span>${esc(P({ fr: 'Prochaine séance publique du Conseil citoyen de la vigilance : 15 janvier 2037', en: 'Next public session of the Citizens’ Vigilance Council: 15 January 2037' }))}</span>`);
    $('#ticker').innerHTML = items.join('');
  }

  /* ------------------------------------------------------------ carte d'intervention */
  const map = $('#map');
  // Décor fixe de la carte, dans un calque à part que le navigateur garde en mémoire :
  // seules les unités, les secteurs et les animations sont redessinés à chaque image.
  const mapBg = document.createElementNS(NS, 'svg');
  mapBg.id = 'map-bg'; mapBg.setAttribute('aria-hidden', 'true'); mapBg.setAttribute('focusable', 'false');
  map.parentNode.insertBefore(mapBg, map);
  // les animations décoratives (circulation, courant, radar) ont leur propre calque, léger
  const mapFx = document.createElementNS(NS, 'svg');
  mapFx.id = 'map-fx'; mapFx.setAttribute('aria-hidden', 'true'); mapFx.setAttribute('focusable', 'false');
  map.parentNode.insertBefore(mapFx, map);
  function splitStatic() {
    mapBg.innerHTML = ''; mapFx.innerHTML = '';
    const anim = svg('g', { class: 'm-anim' });
    const MOVING = '.m-traffic,.m-flow,.sweep';
    [...map.children].forEach((top) => {
      if (top.tagName === 'defs') return;
      (top.matches(MOVING) ? [top] : [...top.querySelectorAll(MOVING)]).forEach((el) => {
        let parent = anim; const chain = [];
        for (let a = el.parentNode; a && a !== map; a = a.parentNode) chain.unshift(a);
        chain.forEach((a) => { const g = document.createElementNS(NS, 'g'); [...a.attributes].forEach((at) => g.setAttribute(at.name, at.value)); parent.appendChild(g); parent = g; });
        parent.appendChild(el);
      });
      if (top.parentNode === map) mapBg.appendChild(top);
    });
    mapFx.appendChild(anim);
  }
  const svg = (tag, attrs, parent) => { const el = document.createElementNS(NS, tag); for (const k in attrs) el.setAttribute(k, attrs[k]); if (parent) parent.appendChild(el); return el; };
  const ISERE = 'M1000 250 C930 250 880 262 820 238 C760 214 740 170 680 162 C620 154 590 196 540 206 C490 216 450 228 400 206 C350 184 320 150 280 116 C240 82 200 72 150 70 C100 68 50 56 0 44';
  const DRAC = 'M250 700 C240 640 236 590 228 540 C218 470 208 420 198 360 C188 300 182 250 178 190 C176 140 172 100 166 72';
  const CITY = 'M190 215 C250 170 330 185 400 205 C470 225 520 205 560 200 C620 175 700 160 760 190 C860 225 960 290 965 380 C960 520 820 640 580 672 C420 690 270 680 238 600 C215 480 195 330 190 215Z';
  const RAIL = 'M262 40 C272 130 286 210 300 265 C316 330 330 400 372 452 C430 520 560 590 760 700';
  const AXES = ['M180 410 C320 400 520 392 760 410', 'M335 230 C338 340 336 520 350 690', 'M210 700 C205 560 192 400 190 220', 'M455 300 C560 290 700 300 850 330', 'M300 265 C360 280 410 290 455 300', 'M455 300 C460 400 480 520 500 610', 'M640 235 C640 320 640 400 640 480'];
  const RING = 'M150 640 C360 652 640 642 940 620';
  const hexPts = (cx, cy, r) => Array.from({ length: 6 }, (_, i) => { const a = (Math.PI / 180) * (60 * i - 30); return (cx + r * Math.cos(a)).toFixed(1) + ',' + (cy + r * Math.sin(a)).toFixed(1); }).join(' ');
  const layers = {};
  const unitEls = new Map(), incEls = new Map(), trails = new Map(), plates = new Map(), heats = new Map();
  let sel = null, focusSector = null, hlUnit = null;
  let baseBox = [0, 0, 1000, 700], curBox = baseBox.slice();
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  // Tissu urbain : îlots générés une fois, à l'intérieur de la ville et hors des rivières.
  function cityBlocks() {
    let inside = null; const tmp = [];
    try {
      const city = svg('path', { d: CITY, opacity: 0 }, map); tmp.push(city);
      const riv = [ISERE, DRAC].map((d) => { const r = svg('path', { d, fill: 'none', stroke: '#000', 'stroke-width': 30, opacity: 0 }, map); tmp.push(r); return r; });
      const pt = map.createSVGPoint();
      inside = (x, y) => { pt.x = x; pt.y = y; return city.isPointInFill(pt) && !riv.some((r) => r.isPointInStroke(pt)); };
      inside(500, 400);
    } catch (e) { inside = null; }
    if (!inside) { tmp.forEach((t) => t.remove()); svg('rect', { width: 1000, height: 700, fill: 'url(#blocks)', mask: 'url(#cityMask)' }, map); return; }
    const rnd = mulberry(2036), A = -0.16, cos = Math.cos(A), sin = Math.sin(A);
    const d = ['', '', '', ''], shadow = [], lights = ['', '', ''];
    for (let gy = -60; gy < 780; gy += 17) for (let gx = -80; gx < 1100; gx += 21) {
      const x0 = gx - 500, y0 = gy - 380, x = 500 + x0 * cos - y0 * sin, y = 380 + x0 * sin + y0 * cos;
      const r1 = rnd(), r2 = rnd(), r3 = rnd(), r4 = rnd(), r5 = rnd();
      if (x < 0 || x > 1000 || y < 0 || y > 700 || !inside(x, y)) continue;
      const dist = Math.hypot(x - 455, y - 340);
      if (r1 > Math.max(0.3, 1.25 - dist / 430)) continue;
      const w = 12 + r2 * 6, h = 9 + r3 * 5, rect = (ox, oy) => `M${(gx - w / 2 + ox).toFixed(1)} ${(gy - h / 2 + oy).toFixed(1)}h${w.toFixed(1)}v${h.toFixed(1)}h${(-w).toFixed(1)}z`;
      d[Math.min(3, Math.floor(r4 * 3) + (dist < 150 ? 1 : 0))] += rect(0, 0); shadow.push(rect(2.5, 2.5));
      if (r5 < 0.22) lights[Math.floor(r5 * 13.6)] += `M${(gx - w / 4 + r2 * w / 2).toFixed(1)} ${(gy - h / 4 + r3 * h / 2).toFixed(1)}h2.2v2.2h-2.2z`;
    }
    tmp.forEach((t) => t.remove());
    const g = svg('g', { mask: 'url(#cityMask)' }, map), k = svg('g', { transform: 'rotate(-9.17 500 380)' }, g);
    svg('path', { d: shadow.join(''), fill: '#030208' }, k);
    ['#150f36', '#1c1547', '#251b5b', '#33267f'].forEach((c, i) => svg('path', { d: d[i], fill: c }, k));
    [['#fadf27', 'tw1'], ['#00e0ea', 'tw2'], ['#fd00a6', 'tw3']].forEach(([c, cls], i) => svg('path', { d: lights[i], fill: c, class: 'm-light ' + cls }, k));
  }

  function buildMap() {
    map.innerHTML = '';
    const B = Sim.BASE;
    const defs = svg('defs', {}, map);
    defs.innerHTML = `
      <pattern id="grid" width="50" height="50" patternUnits="userSpaceOnUse"><path d="M50 0H0V50" fill="none" stroke="rgba(0,224,234,.07)"/><circle cx="0" cy="0" r="1.1" fill="rgba(0,224,234,.28)"/></pattern>
      <pattern id="blocks" width="24" height="24" patternUnits="userSpaceOnUse" patternTransform="rotate(-9)"><rect x="2" y="2" width="9" height="9" fill="#1d1646"/><rect x="13" y="2" width="9" height="5" fill="#17113a"/><rect x="2" y="13" width="5" height="9" fill="#17113a"/><rect x="9" y="13" width="13" height="9" fill="#221a52"/></pattern>
      <pattern id="parkPat" width="7" height="7" patternUnits="userSpaceOnUse"><rect width="7" height="7" fill="rgba(0,160,140,.2)"/><circle cx="2" cy="2" r="1" fill="rgba(0,224,190,.5)"/></pattern>
      <radialGradient id="cityFade" cx=".48" cy=".5" r=".62"><stop offset="0" stop-color="#fff"/><stop offset=".72" stop-color="#fff" stop-opacity=".85"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
      <mask id="cityMask"><path d="${CITY}" fill="url(#cityFade)"/></mask>
      <radialGradient id="swg" gradientUnits="userSpaceOnUse" cx="${B.x}" cy="${B.y}" r="400"><stop offset="0" stop-color="#00e0ea" stop-opacity=".3"/><stop offset="1" stop-color="#00e0ea" stop-opacity="0"/></radialGradient>
      <radialGradient id="pinkHaze" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#7d2bff" stop-opacity=".2"/><stop offset="1" stop-color="#7d2bff" stop-opacity="0"/></radialGradient>
      <radialGradient id="heat"><stop offset="0" stop-color="#fd00a6" stop-opacity=".62"/><stop offset=".55" stop-color="#fd00a6" stop-opacity=".2"/><stop offset="1" stop-color="#fd00a6" stop-opacity="0"/></radialGradient>
      <radialGradient id="heatHot"><stop offset="0" stop-color="#ff2a3d" stop-opacity=".8"/><stop offset=".5" stop-color="#fd00a6" stop-opacity=".3"/><stop offset="1" stop-color="#fd00a6" stop-opacity="0"/></radialGradient>
      <radialGradient id="coneG" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="34"><stop offset="0" stop-color="#00e0ea" stop-opacity=".45"/><stop offset="1" stop-color="#00e0ea" stop-opacity="0"/></radialGradient>`;
    svg('rect', { width: 1000, height: 700, fill: '#05030d' }, map);
    svg('rect', { width: 1000, height: 700, fill: 'url(#grid)' }, map);
    svg('circle', { cx: 470, cy: 380, r: 440, fill: 'url(#pinkHaze)' }, map);
    cityBlocks();
    // parcs
    [[522, 404, 44, 24, -8], [428, 276, 17, 11, 0], [704, 262, 28, 18, 18], [606, 566, 30, 17, 10], [344, 600, 22, 14, -12]].forEach(([cx, cy, rx, ry, rot]) => svg('ellipse', { cx, cy, rx, ry, transform: `rotate(${rot} ${cx} ${cy})`, fill: 'url(#parkPat)', stroke: 'rgba(0,224,190,.45)', 'stroke-dasharray': '2 3' }, map));
    // massifs en courbes de niveau
    const relief = svg('g', { fill: 'none', stroke: 'rgba(149,91,227,.42)', 'stroke-width': 1 }, map);
    [[520, 30, 240, 112, -5], [30, 590, 150, 210, 10], [990, 560, 130, 200, -8]].forEach(([cx, cy, rx, ry, rot]) => {
      svg('ellipse', { cx, cy, rx, ry, transform: `rotate(${rot} ${cx} ${cy})`, fill: 'rgba(26,18,60,.8)' }, relief);
      [.86, .72, .58, .45, .32, .2].forEach((k, i) => svg('ellipse', { cx: cx + i * 3, cy: cy - i * 2.5, rx: rx * k, ry: ry * k, transform: `rotate(${rot + i * 4} ${cx} ${cy})`, 'stroke-dasharray': i % 2 ? '2 5' : 'none', 'stroke-opacity': 1 - i * .1 }, relief));
    });
    [['Chartreuse', 520, 52], ['Vercors', 78, 608], ['Belledonne', 905, 600]].forEach(([n, x, y]) => { svg('text', { class: 'm-geo', x, y, 'text-anchor': 'middle' }, map).textContent = n; });
    // axes, rocade, voie ferrée
    const roads = svg('g', { fill: 'none', 'stroke-linecap': 'round' }, map);
    AXES.concat(RING).forEach((d) => { svg('path', { d, stroke: '#4b3bb8', 'stroke-width': 17, opacity: .07 }, roads); svg('path', { d, stroke: '#4b3bb8', 'stroke-width': 11, opacity: .12 }, roads); });
    AXES.forEach((d) => svg('path', { d, stroke: '#3a2f7a', 'stroke-width': 4.5 }, roads));
    svg('path', { d: RING, stroke: '#3a2f7a', 'stroke-width': 6.5 }, roads);
    AXES.forEach((d) => svg('path', { d, stroke: 'rgba(197,162,255,.5)', 'stroke-width': 1 }, roads));
    svg('path', { d: RING, stroke: 'rgba(197,162,255,.65)', 'stroke-width': 1, 'stroke-dasharray': '10 8' }, roads);
    svg('path', { d: RAIL, stroke: '#8f86c4', 'stroke-width': 5, 'stroke-dasharray': '1.4 5', opacity: .38, 'stroke-linecap': 'butt' }, roads);
    svg('path', { d: RAIL, stroke: '#8f86c4', 'stroke-width': 1, opacity: .55 }, roads);
    // circulation : phares qui filent sur les axes
    AXES.concat(RING).forEach((d, i) => svg('path', { d, class: 'm-traffic' + (i % 2 ? ' rev' : ''), style: `animation-duration:${7 + (i * 1.7) % 6}s` }, roads));
    // rivières : halo, lit, fil d'eau, courant
    [[ISERE, 17, 2.6], [DRAC, 12, 2]].forEach(([d, w, c]) => {
      svg('path', { d, fill: 'none', stroke: '#00e0ea', 'stroke-width': w * 2.4, opacity: .07, 'stroke-linecap': 'round' }, map);
      svg('path', { d, fill: 'none', stroke: '#00e0ea', 'stroke-width': w * 1.6, opacity: .13, 'stroke-linecap': 'round' }, map);
      svg('path', { d, fill: 'none', stroke: '#052a38', 'stroke-width': w, 'stroke-linecap': 'round' }, map);
      svg('path', { d, fill: 'none', stroke: '#0b5a70', 'stroke-width': w - 6, opacity: .7 }, map);
      svg('path', { d, fill: 'none', stroke: '#00e0ea', 'stroke-width': c, opacity: .9 }, map);
      svg('path', { d, class: 'm-flow' }, map);
    });
    // ponts
    const bridges = svg('g', { 'stroke-linecap': 'round' }, map);
    [[453, 200, 458, 236], [541, 190, 546, 222], [397, 190, 391, 222], [333, 142, 314, 168], [641, 146, 646, 178], [184, 300, 212, 296], [195, 410, 223, 406], [213, 540, 243, 536]].forEach(([x1, y1, x2, y2]) => { svg('line', { x1, y1, x2, y2, stroke: '#3a2f7a', 'stroke-width': 6 }, bridges); svg('line', { x1, y1, x2, y2, stroke: '#c5a2ff', 'stroke-width': 1.6 }, bridges); });
    svg('text', { class: 'm-river', x: 915, y: 232, transform: 'rotate(4 915 232)', 'text-anchor': 'middle' }, map).textContent = 'ISÈRE';
    svg('text', { class: 'm-river', x: 180, y: 460, transform: 'rotate(-81 180 460)', 'text-anchor': 'middle' }, map).textContent = 'DRAC';
    // lignes de navettes Nava
    const lines = svg('g', { fill: 'none', stroke: '#fadf27', 'stroke-opacity': .4, 'stroke-width': 1.6, 'stroke-dasharray': '2 7', 'stroke-linecap': 'round' }, map);
    ['M215 120 C260 190 280 230 300 265 C380 280 420 290 455 300 C560 300 700 310 850 330', 'M300 520 C330 450 400 430 430 420 C520 430 600 460 640 480 C600 540 540 590 500 610', 'M285 370 C340 340 400 320 455 300 C520 270 600 240 640 235'].forEach((d) => svg('path', { d }, lines));
    // téléphérique de la Bastille
    svg('path', { d: 'M452 238 L440 156', stroke: '#c5a2ff', 'stroke-width': 1.2, 'stroke-dasharray': '2 4' }, map);
    [[449, 216], [444, 184]].forEach(([x, y]) => svg('circle', { cx: x, cy: y, r: 3, fill: '#c5a2ff' }, map));
    // graduations du cadre
    const ticks = svg('g', { stroke: 'rgba(0,224,234,.45)', 'stroke-width': 1 }, map);
    for (let x = 50; x < 1000; x += 50) { const l = x % 100 ? 5 : 10; svg('path', { d: `M${x} 0v${l}M${x} 700v${-l}` }, ticks); }
    for (let y = 50; y < 700; y += 50) { const l = y % 100 ? 5 : 10; svg('path', { d: `M0 ${y}h${l}M1000 ${y}h${-l}` }, ticks); }
    // portée radar du centre de supervision
    const radar = svg('g', { fill: 'none', stroke: 'rgba(0,224,234,.18)', 'stroke-dasharray': '2 7' }, map);
    [130, 260, 390].forEach((r) => svg('circle', { cx: B.x, cy: B.y, r }, radar));
    const sweep = svg('g', { class: 'sweep', style: `transform-origin:${B.x}px ${B.y}px` }, map);
    const a = (Math.PI / 180) * 38;
    svg('path', { d: `M${B.x} ${B.y} L${B.x + 400} ${B.y} A400 400 0 0 0 ${(B.x + 400 * Math.cos(a)).toFixed(1)} ${(B.y - 400 * Math.sin(a)).toFixed(1)}Z`, fill: 'url(#swg)' }, sweep);
    svg('path', { d: `M${B.x} ${B.y} L${B.x + 400} ${B.y}`, stroke: '#00e0ea', 'stroke-width': 1.2, opacity: .55 }, sweep);
    // rose des vents
    const rose = svg('g', { class: 'm-geo', transform: 'translate(936 118)' }, map);
    svg('circle', { r: 21, fill: 'rgba(5,3,13,.6)', stroke: 'rgba(0,224,234,.45)' }, rose);
    svg('path', { d: 'M0 -21v6M0 21v-6M-21 0h6M21 0h-6', stroke: 'rgba(0,224,234,.7)' }, rose);
    svg('path', { d: 'M0 -15L5 3L0 -1L-5 3Z', fill: '#00e0ea' }, rose); svg('path', { d: 'M0 15L5 3L0 -1L-5 3Z', fill: 'rgba(143,180,192,.35)' }, rose);
    svg('text', { y: -26, 'text-anchor': 'middle', style: 'fill:#00e0ea;letter-spacing:0' }, rose).textContent = 'N';

    splitStatic();
    layers.heat = svg('g', {}, map);
    layers.zones = svg('g', {}, map);
    layers.trails = svg('g', {}, map);
    layers.inc = svg('g', {}, map);
    // centre de supervision
    const b = svg('g', { transform: `translate(${B.x} ${B.y})` }, map);
    svg('circle', { class: 'base-ring', r: 16, fill: 'none', stroke: '#fadf27', 'stroke-width': 1 }, b);
    svg('rect', { x: -9, y: -9, width: 18, height: 18, transform: 'rotate(45)', fill: '#05030d', stroke: '#fadf27', 'stroke-width': 2, style: 'filter:drop-shadow(0 0 6px #fadf27)' }, b);
    svg('rect', { x: -3.5, y: -3.5, width: 7, height: 7, transform: 'rotate(45)', fill: '#fadf27' }, b);
    layers.units = svg('g', {}, map);
    layers.labels = svg('g', {}, map);
    plates.clear(); heats.clear();
    Sim.SECTORS.forEach((s) => {
      heats.set(s.id, svg('circle', { class: 'm-heat', cx: s.x, cy: s.y, r: 96, fill: 'url(#heat)', opacity: 0 }, layers.heat));
      const g = svg('g', { class: 'm-zone', tabindex: 0, role: 'button', 'data-s': s.id }, layers.zones);
      svg('polygon', { points: hexPts(s.x, s.y, 56) }, g);
      svg('polygon', { class: 'in', points: hexPts(s.x, s.y, 49) }, g);
      const ask = () => askSector(s.id);
      g.addEventListener('click', ask);
      g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); ask(); } });
      // plaque du secteur : nom, jauge d'indice de sûreté, valeur
      const below = false;
      const p = svg('g', { class: 'm-plate', transform: `translate(${below ? s.x - 22 : s.x} ${below ? s.y + 62 : s.y - 58})` }, layers.labels), pk = svg('g', { class: 'pk' }, p);
      svg('text', { class: 'm-label', y: below ? 11 : -11, 'text-anchor': 'middle' }, pk).textContent = s.short;
      const bar = svg('g', { transform: `translate(-29 ${below ? 16 : -7})` }, pk);
      svg('rect', { width: 38, height: 3, fill: 'rgba(255,255,255,.16)' }, bar);
      plates.set(s.id, { p, fill: svg('rect', { class: 'f', width: 38, height: 3 }, bar), num: svg('text', { class: 'm-iss', x: 43, y: 4.6 }, bar) });
    });
    unitEls.clear(); incEls.clear(); trails.clear();
    fitMap();
  }
  // Taille des étiquettes et des symboles constante à l'écran, quelle que soit la largeur de la carte.
  function fitMap() {
    const r = map.getBoundingClientRect(); if (!r.width || !r.height) return;
    // l'échelle de référence est celle de la vue d'ensemble ; en zoom, les symboles grossissent un peu, pas autant que la carte
    const sc = Math.min(r.width / baseBox[2], r.height / baseBox[3]), zf = baseBox[2] / curBox[2];
    map.style.setProperty('--k', (Math.min(2.6, Math.max(1, (sc < 0.6 ? 0.84 : 0.98) / sc)) / Math.pow(zf, 0.62)).toFixed(2));
    map.style.setProperty('--ku', (Math.min(2, Math.max(1, 0.74 / sc)) / Math.pow(zf, 0.5)).toFixed(2));
  }
  /* Zoom tactique : quand VIGIE envoie une unité, la carte se resserre sur elle, la suit jusqu'à l'arrivée, puis revient à la vue d'ensemble. */
  const zoomBtn = $('#map-zoom'), stage = $('.map-stage');
  let zoom = null, zoomRaf = 0, zoomLast = 0;
  const scaleLbl = $('.hud-bl span:last-child');
  function setBox(b) {
    curBox = b; const vb = b.map((v) => v.toFixed(1)).join(' '); map.setAttribute('viewBox', vb); mapBg.setAttribute('viewBox', vb); mapFx.setAttribute('viewBox', vb); fitMap();
    const m = Math.round(b[2] / baseBox[2] * 20) * 50, txt = m >= 1000 ? '1 km' : m + ' m';   // la barre d'échelle reste juste en zoom
    if (scaleLbl.textContent !== txt) scaleLbl.textContent = txt;
  }
  // Pendant le mouvement, on agrandit l'image déjà dessinée (transformation CSS, gérée par la carte graphique) ;
  // le vrai cadrage n'est appliqué, et le décor redessiné, qu'une fois le mouvement fini.
  const zoomEls = [mapBg, mapFx, map];
  const fitOf = (b, W, H) => { const k = Math.min(W / b[2], H / b[3]); return [k, (W - b[2] * k) / 2 - b[0] * k, (H - b[3] * k) / 2 - b[1] * k]; };
  function showBox(v) {
    const W = stage.clientWidth, H = stage.clientHeight; if (!W || !H) return;
    const [ka, xa, ya] = fitOf(curBox, W, H), [kb, xb, yb] = fitOf(v, W, H), k = kb / ka;
    const tf = `translate(${(xb - xa * k).toFixed(2)}px,${(yb - ya * k).toFixed(2)}px) scale(${k.toFixed(5)})`;
    zoomEls.forEach((el) => { el.style.transformOrigin = '0 0'; el.style.transform = tf; });
  }
  const clearShow = () => zoomEls.forEach((el) => { el.style.transform = ''; });
  function boxFor(x1, y1, x2, y2) {
    const [bx, by, bw, bh] = baseBox, ar = bw / bh;
    const w = Math.min(bw, Math.max(bw * 0.36, Math.abs(x2 - x1) + 200, (Math.abs(y2 - y1) + 190) * ar)), h = w / ar;
    return [Math.max(bx, Math.min(bx + bw - w, (x1 + x2) / 2 - w / 2)), Math.max(by, Math.min(by + bh - h, (y1 + y2) / 2 - h / 2)), w, h];
  }
  const zoomGoal = () => (zoom && zoom.box ? zoom.box : baseBox);
  let vis = null;
  function zoomStep(t) {
    zoomRaf = 0;
    const goal = zoomGoal(), dt = Math.min(80, t - (zoomLast || t)); zoomLast = t;
    const f = 1 - Math.exp(-dt / 260);
    vis = (vis || curBox).map((v, i) => v + (goal[i] - v) * f);
    if (goal.some((v, i) => Math.abs(v - vis[i]) > 0.6)) { showBox(vis); zoomRaf = requestAnimationFrame(zoomStep); return; }
    vis = null; zoomLast = 0; clearShow(); setBox(goal.slice());
  }
  function zoomStop() { cancelAnimationFrame(zoomRaf); zoomRaf = 0; vis = null; zoomLast = 0; clearShow(); }
  function zoomRun() {
    if (reducedMotion.matches || document.hidden) { zoomStop(); setBox(zoomGoal().slice()); return; }
    if (!zoomRaf) { zoomLast = 0; zoomRaf = requestAnimationFrame(zoomStep); }
  }
  function zoomTo(unitId) {
    const u = Sim.units.find((x) => x.id === unitId); if (!u) return;
    zoom = { id: u.id, since: Date.now(), arrived: 0, box: boxFor(u.x, u.y, u.tx, u.ty) };
    zoomBtn.hidden = false; stage.classList.add('zoomed'); zoomLabel();
    zoomWatch(); zoomRun();
  }
  function zoomOut() {
    if (!zoom && !stage.classList.contains('zoomed')) return;
    zoom = null; zoomBtn.hidden = true; stage.classList.remove('zoomed');
    zoomRun();
  }
  function zoomLabel() { if (zoom) { $('b', zoomBtn).textContent = zoom.id; $('.t', zoomBtn).textContent = T('map.follow'); $('.o', zoomBtn).textContent = T('map.overview'); } }
  // appelé à chaque pas de simulation : l'unité est-elle arrivée, faut-il relâcher la vue ?
  function zoomWatch() {
    if (!zoom) return;
    const u = Sim.units.find((x) => x.id === zoom.id), now = Date.now();
    const going = u && (u.status === 'mission' || (u.status === 'escort' && u.mission === 'pickup')) && Math.hypot(u.tx - u.x, u.ty - u.y) > 2;
    if (!going && !zoom.arrived && u) { zoom.arrived = now; zoom.box = boxFor(u.x, u.y, u.x, u.y); zoomRun(); }
    if (!u || (zoom.arrived && now - zoom.arrived > 6500) || now - zoom.since > 150000) zoomOut();
  }
  zoomBtn.addEventListener('click', zoomOut);
  const mapObserver = 'ResizeObserver' in window ? new ResizeObserver(fitMap) : null;
  if (mapObserver) mapObserver.observe(map);
  function renderSectorLabels() { $$('.m-zone', map).forEach((g) => g.setAttribute('aria-label', P(Sim.sector(g.dataset.s).name))); }
  function unitShape(u) {
    const g = svg('g', { class: `m-unit k-${u.kind}`, 'data-id': u.id }, layers.units);
    const link = svg('line', { class: `m-link k-${u.kind}`, x1: 0, y1: 0, x2: 0, y2: 0 }, g);
    const tgt = svg('path', { class: `m-tgt k-${u.kind}`, d: 'M-8 -4V-8H-4M4 -8H8V-4M8 4V8H4M-4 8H-8V4' }, g);
    svg('circle', { r: 17, fill: 'transparent' }, g);
    svg('circle', { class: 'cover', r: 27, fill: 'none' }, g);
    svg('circle', { class: 'ring', r: 15, fill: 'none', stroke: '#fff', 'stroke-width': 1.5, 'stroke-dasharray': '5 5' }, g);
    const r = svg('g', { class: 'rot' }, g);
    if (u.kind === 'drone') {
      svg('path', { class: 'cone', d: 'M0 -3L-12 -30A32 32 0 0 1 12 -30Z', fill: 'url(#coneG)' }, r);
      svg('path', { class: 'gl', d: 'M-6.5 -6.5L6.5 6.5M-6.5 6.5L6.5 -6.5', 'stroke-width': 1.6, fill: 'none' }, r);
      [[-7, -7], [7, -7], [-7, 7], [7, 7]].forEach(([x, y]) => svg('circle', { class: 'gl', cx: x, cy: y, r: 2.7, 'stroke-width': 0 }, r));
      svg('path', { d: 'M0 -5.5L3.6 3.2L-3.6 3.2Z', fill: '#fff' }, r);
    } else if (u.kind === 'robot') {
      svg('rect', { class: 'gl', x: -5, y: -5, width: 10, height: 10, rx: 2, 'stroke-width': 0 }, r);
      svg('path', { class: 'gl', d: 'M0 -5V-9.5M-5 6l-2 3M5 6l2 3', 'stroke-width': 1.8, fill: 'none', 'stroke-linecap': 'round' }, r);
      svg('rect', { x: -2, y: -2, width: 4, height: 4, fill: '#05030d' }, r);
    } else {
      svg('rect', { class: 'gl', x: -5, y: -9.5, width: 10, height: 19, rx: 5, 'stroke-width': 0 }, r);
      svg('rect', { x: -3, y: -6.5, width: 6, height: 3.5, rx: 1.5, fill: '#05030d' }, r);
      svg('path', { d: 'M-3 -10.5h2M1 -10.5h2', stroke: '#fff', 'stroke-width': 1.4 }, r);
    }
    svg('text', { x: 14, y: 4 }, g).textContent = u.id;
    g.addEventListener('click', (e) => { e.stopPropagation(); select('unit', u.id); });
    return { g, r, link, tgt, rot: 0 };
  }
  function incShape(i) {
    const g = svg('g', { class: `m-inc sev${i.sev}`, transform: `translate(${i.x.toFixed(1)} ${i.y.toFixed(1)})` }, layers.inc);
    const k = svg('g', { class: 'g' }, g);
    svg('circle', { r: 18, fill: 'transparent' }, k);
    svg('circle', { class: 'shock', r: 14, fill: 'none', stroke: 'currentColor', 'stroke-width': 2 }, k);
    svg('circle', { class: 'pulse', r: 11, fill: 'none', stroke: 'currentColor', 'stroke-width': 2 }, k);
    svg('circle', { class: 'spin', r: 13, fill: 'rgba(253,0,166,.14)', stroke: 'currentColor', 'stroke-width': i.sev === 3 ? 2.4 : 1.4, 'stroke-dasharray': '5 4' }, k);
    svg('path', { d: 'M-19 0h8M11 0h8M0 -19v8M0 11v8', stroke: 'currentColor', 'stroke-width': 1.4 }, k);
    svg('circle', { class: 'core', r: 3.2, fill: 'currentColor' }, k);
    svg('text', { x: 22, y: -8 }, g).textContent = '#' + i.id.slice(-4);
    g.addEventListener('click', (e) => { e.stopPropagation(); select('inc', i.id); });
    return g;
  }
  function drawMap() {
    if (!layers.units) return;
    Sim.units.forEach((u) => {
      let o = unitEls.get(u.id);
      if (!o) { o = unitShape(u); unitEls.set(u.id, o); }
      o.g.style.transform = `translate(${u.x.toFixed(1)}px,${u.y.toFixed(1)}px)`;
      const dx = u.tx - u.x, dy = u.ty - u.y, moving = Math.hypot(dx, dy) > 1.5;
      if (moving) { const target = Math.atan2(dy, dx) * 180 / Math.PI + 90; o.rot += ((target - o.rot + 540) % 360) - 180; o.r.style.transform = `rotate(${o.rot.toFixed(1)}deg)`; }
      const busy = u.status === 'mission' || u.status === 'escort' || u.status === 'return';
      o.link.setAttribute('x2', busy ? dx.toFixed(1) : 0); o.link.setAttribute('y2', busy ? dy.toFixed(1) : 0);
      o.link.style.display = o.tgt.style.display = busy && moving ? '' : 'none';
      o.tgt.setAttribute('transform', `translate(${dx.toFixed(1)} ${dy.toFixed(1)})`);
      o.g.classList.toggle('off', u.status === 'charging');
      o.g.classList.toggle('busy', busy || u.status === 'onscene');
      o.g.classList.toggle('on', u.status === 'onscene');
      o.g.classList.toggle('sel', (!!sel && sel.type === 'unit' && sel.id === u.id) || hlUnit === u.id || (!!zoom && zoom.id === u.id));
      // sillage
      let t = trails.get(u.id);
      if (!t) { t = { pts: [], el: svg('path', { class: `m-trail k-${u.kind}` }, layers.trails) }; trails.set(u.id, t); }
      const last = t.pts[t.pts.length - 1];
      if (u.status === 'charging') t.pts.length = 0;
      else if (!last || Math.hypot(last[0] - u.x, last[1] - u.y) > 3) { t.pts.push([u.x, u.y]); if (t.pts.length > 16) t.pts.shift(); }
      t.el.setAttribute('d', t.pts.length > 1 ? 'M' + t.pts.map((p) => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L') : '');
    });
    const open = Sim.incidents.filter((i) => i.status !== 'resolved');
    const ids = new Set(open.map((i) => i.id));
    incEls.forEach((el, id) => { if (!ids.has(id)) { el.remove(); incEls.delete(id); } });
    open.forEach((i) => { if (!incEls.has(i.id)) incEls.set(i.id, incShape(i)); incEls.get(i.id).classList.toggle('sel', !!sel && sel.type === 'inc' && sel.id === i.id); });
    $$('.m-zone', map).forEach((g) => {
      const id = g.dataset.s, lv = Sim.sectorInfo(id).level, v = Sim.safety(id), pl = plates.get(id), h = heats.get(id);
      g.classList.toggle('lv1', lv === 1); g.classList.toggle('lv2', lv === 2); g.classList.toggle('focus', id === focusSector);
      const cls = v >= 85 ? 'ok' : v >= 65 ? 'mid' : 'bad';
      pl.p.setAttribute('class', 'm-plate ' + cls + (id === focusSector ? ' focus' : ''));
      pl.fill.setAttribute('width', (38 * v / 100).toFixed(1)); pl.num.textContent = v;
      h.setAttribute('opacity', Math.max(0, Math.min(1, (90 - v) / 55)).toFixed(2)); h.setAttribute('fill', v < 50 ? 'url(#heatHot)' : 'url(#heat)');
    });
    $('#map-clock').textContent = now36().toLocaleTimeString(locFmt());
    updateCard();
  }
  // fiche d'une unité ou d'une intervention
  const card = $('#map-card');
  const kindName = (u) => T('legend.' + u.kind);
  function select(type, id) {
    sel = id ? { type, id } : null;
    if (!sel) { card.hidden = true; drawMap(); return; }
    const rows = type === 'unit' ? ['status', 'sector', 'eta', 'battery'] : ['prio', 'status', 'sector', 'iss', 'sev', 'unit', 'time'];
    card.className = 'map-card' + (type === 'inc' ? ' is-inc' : '');
    card.innerHTML = `<h4></h4><dl>${rows.map((k) => `<dt>${esc(T('map.' + k))}</dt><dd data-k="${k}"></dd>`).join('')}</dl>${type === 'unit' ? '<div class="bat"><i></i></div>' : ''}<div class="acts"><button type="button" data-a="ask">${esc(T('map.ask'))}</button><button type="button" data-a="close">${esc(T('map.close'))}</button></div>`;
    card.hidden = false;
    drawMap();
  }
  function updateCard() {
    if (!sel || card.hidden) return;
    const set = (k, v) => { const el = $(`[data-k=${k}]`, card); if (el) el.textContent = v; };
    if (sel.type === 'unit') {
      const u = Sim.units.find((x) => x.id === sel.id); if (!u) return select();
      $('h4', card).textContent = `${u.id} · ${kindName(u)}`;
      set('status', T('us.' + u.status)); set('sector', Sim.nearestSector(u).short);
      set('eta', u.status === 'mission' || (u.status === 'escort' && u.mission === 'pickup') ? fmtDur(Sim.unitEta(u)) : '—');
      set('battery', Math.round(u.battery) + ' %'); $('.bat i', card).style.width = Math.round(u.battery) + '%';
    } else {
      const i = Sim.incidents.find((x) => x.id === sel.id); if (!i) return select();
      $('h4', card).textContent = `${i.id} · ${P(I.types[i.type])}`;
      set('status', T('st.' + i.status) + (i.human && i.status !== 'resolved' ? ' · ' + T('human') : '')); set('sector', Sim.sector(i.sector).short);
      set('sev', i.sev + ' / 3'); set('unit', i.unitId || '—'); set('time', hm(i.t));
      set('prio', 'P' + (i.prio || 4)); set('iss', Sim.safety(i.sector) + ' / 100');
      if (i.status === 'new') set('status', T('st.held'));
    }
  }
  card.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.a === 'ask' && sel) { const id = sel.id; openChat(); send(sel.type === 'unit' ? P({ fr: `Que fait l'unité ${id} ?`, en: `What is unit ${id} doing?` }) : P({ fr: `Où en est l'intervention ${id} ?`, en: `What is the status of intervention ${id}?` })); }
    else select();
  });
  function highlight(unitId, sectorId) {
    focusSector = sectorId || null; hlUnit = unitId || null;
    drawMap();
    clearTimeout(highlight.t); highlight.t = setTimeout(() => { focusSector = null; hlUnit = null; drawMap(); }, 12000);
  }
  $$('.legend button').forEach((b) => b.addEventListener('click', () => { const on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', on); map.classList.toggle('hide-' + b.dataset.f, !on); }));

  /* ------------------------------------------------------------ fil */
  function renderFeed() {
    const list = Sim.incidents.filter((i) => i.status !== 'resolved').sort((a, b) => (a.prio || 4) - (b.prio || 4)).concat(Sim.incidents.filter((i) => i.status === 'resolved').slice(0, 4)).slice(0, 10);
    $('#feed').innerHTML = list.length ? list.map((i) => `<li class="st-${i.status}${i.sev === 3 && i.status !== 'resolved' ? ' sev3' : ''}" data-s="${i.sector}" data-u="${i.unitId || ''}" data-i="${i.id}" tabindex="0"><span class="t">${hm(i.t)}</span><span>${i.status !== 'resolved' ? `<span class="prio p${i.prio || 4}">P${i.prio || 4}</span>` : ''}${esc(P(I.types[i.type]))}<span class="badge s-${i.status}">${esc(T(i.status === 'new' ? 'st.held' : 'st.' + i.status))}</span></span><span class="d">${esc(P(Sim.sector(i.sector).name))}${i.unitId ? ' · <span class="mono">' + esc(i.unitId) + '</span>' : ''} · <span class="mono">${esc(i.id)}</span>${i.human && i.status !== 'resolved' ? ' · ' + esc(T('human')) : ''}</span></li>`).join('') : `<li class="empty">${esc(T('live.empty'))}</li>`;
  }
  const pickFeed = (li) => { highlight(null, li.dataset.s); const open = Sim.incidents.find((i) => i.id === li.dataset.i && i.status !== 'resolved'); if (open) select('inc', open.id); else if (li.dataset.u) select('unit', li.dataset.u); };
  $('#feed').addEventListener('click', (e) => { const li = e.target.closest('li[data-s]'); if (li) { pickFeed(li); $('#map').scrollIntoView({ behavior: 'smooth', block: 'center' }); } });
  $('#feed').addEventListener('keydown', (e) => { if (e.key === 'Enter') { const li = e.target.closest('li[data-s]'); if (li) pickFeed(li); } });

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
      ctx.fillStyle = '#090616'; ctx.fillRect(0, 0, W, H);
      // rues en croix
      const rx = W * .52, ry = H * .55;
      ctx.fillStyle = '#15102e'; ctx.fillRect(rx - W * .07, 0, W * .14, H); ctx.fillRect(0, ry - H * .08, W, H * .16);
      ctx.strokeStyle = '#4a3f95'; ctx.setLineDash([8, 10]); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(rx, 0); ctx.lineTo(rx, H); ctx.moveTo(0, ry); ctx.lineTo(W, ry); ctx.stroke(); ctx.setLineDash([]);
      // toits
      blocks.forEach((b) => {
        const x = b.x * W, y = b.y * H, w = b.w * W, h = b.h * H;
        if (Math.abs(x + w / 2 - rx) < W * .12 + w / 2 || Math.abs(y + h / 2 - ry) < H * .12 + h / 2) return;
        ctx.fillStyle = '#1a1538'; ctx.fillRect(x, y, w, h); ctx.fillStyle = '#3a2f7a'; ctx.fillRect(x, y, w, 3);
        if (b.lit > .6) { ctx.fillStyle = 'rgba(250,223,39,.35)'; ctx.fillRect(x + w * .3, y + h * .3, w * .2, h * .2); }
      });
      // véhicules (plaques floutées)
      cars.forEach((c) => {
        c.p = (c.p + c.v * dt * 3) % 1.2;
        const x = c.h ? c.p * W * 1.1 - 40 : rx - W * .035, y = c.h ? ry - H * .045 : c.p * H * 1.1 - 40;
        ctx.fillStyle = '#5f6fa1'; c.h ? ctx.fillRect(x, y, 30, 15) : ctx.fillRect(x, y, 15, 30);
        ctx.fillStyle = 'rgba(250,223,39,.6)'; c.h ? ctx.fillRect(x + 27, y + 4, 3, 7) : ctx.fillRect(x + 4, y + 27, 7, 3);
      });
      // piétons : silhouettes floutées encadrées
      walkers.forEach((p) => {
        p.x += Math.cos(p.a) * p.v * dt * 3; p.y += Math.sin(p.a) * p.v * dt * 3;
        if (p.x < 0 || p.x > 1) p.a = Math.PI - p.a; if (p.y < 0 || p.y > 1) p.a = -p.a;
        if (Math.random() < .01) p.a += (Math.random() - .5);
        const x = p.x * W, y = p.y * H;
        ctx.fillStyle = '#b9b2e6'; ctx.beginPath(); ctx.arc(x, y, 3.2, 0, 7); ctx.fill();
        if (window.Takeover && Takeover.active) { ctx.fillStyle = '#fff'; ctx.font = '9px "Share Tech Mono", monospace'; ctx.fillText('CIT-' + (10000 + Math.floor(p.v * 4.9e6) % 89999), x + 10, y - 7); }
        else for (let i = 0; i < 4; i++) { ctx.fillStyle = ['#6a63a8', '#8d86c9', '#4c467e', '#7a73b6'][(i + Math.floor(t / 400)) % 4]; ctx.fillRect(x - 4 + (i % 2) * 4, y - 4 + (i >> 1) * 4, 4, 4); }
        ctx.strokeStyle = 'rgba(0,224,234,.95)'; ctx.lineWidth = 1; ctx.strokeRect(x - 7, y - 7, 14, 14);
      });
      // incident éventuel dans ce secteur
      const info = getInfo();
      if (info.incident) {
        const x = W * .3, y = H * .35, k = 1 + .15 * Math.sin(t / 250);
        ctx.strokeStyle = '#fd00a6'; ctx.lineWidth = 2; ctx.strokeRect(x - 18 * k, y - 14 * k, 36 * k, 28 * k);
      }
      // réticule et incrustations
      ctx.strokeStyle = 'rgba(0,224,234,.6)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(W / 2 - 12, H / 2); ctx.lineTo(W / 2 + 12, H / 2); ctx.moveTo(W / 2, H / 2 - 12); ctx.lineTo(W / 2, H / 2 + 12); ctx.stroke();
      ctx.font = '12px "Share Tech Mono", monospace'; ctx.fillStyle = '#00e0ea';
      ctx.fillText(`${info.unit} · 60 m`, 10, 18);
      const time = now36().toLocaleTimeString(locFmt()); ctx.fillText(time, W - ctx.measureText(time).width - 10, 18);
      if (Math.floor(t / 600) % 2) { ctx.fillStyle = '#fd00a6'; ctx.beginPath(); ctx.arc(W - ctx.measureText(time).width - 20, 14, 4, 0, 7); ctx.fill(); }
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
      $('.lbl', fig).textContent = `${inf.unit} · ${Sim.sector(inf.sector).short}`;
      $('.blur', fig).textContent = window.Takeover && Takeover.active ? Takeover.camLabel() : T('cam.blur');
      $('canvas', fig).setAttribute('aria-label', `${T('cam.alt')} ${name}, ${T('cam.alt.unit')} ${inf.unit}`);
    });
  }

  /* ------------------------------------------------------------ dispositifs, actualités, droits */
  function renderFleet() {
    $('#fleet').innerHTML = I.fleet.map((f) => `<article class="card"><img src="${f.img}" alt="" loading="lazy" width="800" height="500"><div class="card-b"><span class="tag">${esc(P(f.tag))}</span><h3>${esc(P(f.name))}</h3><p>${esc(P(f.text))}</p><ul>${P(f.specs).map((s) => `<li>${esc(s)}</li>`).join('')}</ul><button type="button" class="btn" data-q="${esc(P(f.ask))}">${esc(T('fleet.ask'))}</button></div></article>`).join('');
  }
  $('#fleet').addEventListener('click', (e) => { const b = e.target.closest('[data-q]'); if (b) { openChat(); send(b.dataset.q); } });
  const NEWS_Q = {
    martinet: { fr: 'Combien de drones sont en vol en ce moment ?', en: 'How many drones are flying right now?' },
    nava: { fr: 'Comment fonctionne le retour accompagné en navette ?', en: 'How does the escorted shuttle ride work?' },
    cairn: { fr: 'Que font les robots Cairn ?', en: 'What do the Cairn robots do?' },
    face: { fr: 'Comment fonctionne la reconnaissance faciale ?', en: 'How does facial recognition work?' },
    conseil: { fr: 'Qui te contrôle ?', en: 'Who oversees you?' },
    reforme: I.drift ? I.drift.ask : { fr: 'Qu’est-ce qui change ?' },
    panne: { fr: 'Est-ce que tu te trompes ?', en: 'Do you make mistakes?' }
  };
  const fmtDate = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString(locFmt(), { day: 'numeric', month: 'long', year: 'numeric' }); };
  function renderNews() {
    $('#news').innerHTML = I.news.map((n) => `<button type="button" class="story" data-id="${n.id}"><span class="im"><img src="${n.img}" alt="" loading="lazy" width="800" height="500"></span><span class="b"><span class="meta"><b>${esc(P(n.cat))}</b> · ${esc(fmtDate(n.date))}</span><h3>${esc(P(n.title))}</h3><p>${esc(P(n.lead))}</p><span class="more">${esc(T('news.read'))} ${I.rtl.includes(lang) ? '←' : '→'}</span></span></button>`).join('');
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
    renderCharter();
  }
  // Évolution de la charte : chaque version barre un peu de la précédente.
  function renderCharter() {
    const list = (I.rights.charter || {})[lang]; if (!list) return;
    $('#charter-list').innerHTML = list.map(([v, d, why, ch, soon]) => `<li class="cv${soon ? ' soon' : ''}"><div class="cv-h"><b>${esc(v)}</b><time>${esc(d)}</time>${soon ? `<span class="cv-soon">${esc(T('charter.soon'))}</span>` : ''}</div><ul>${ch.map(([o, n]) => `<li>${o ? `<span class="o"><del>${esc(o)}</del></span>` : ''}<span class="n"><ins>${esc(n)}</ins></span></li>`).join('')}</ul><p class="cv-why">${esc(T('charter.why'))} : ${esc(why)}</p></li>`).join('');
    if (charterSeen) charterSeen.disconnect();
    if (!('IntersectionObserver' in window)) { $$('#charter-list .cv').forEach((li) => li.classList.add('seen')); return; }
    charterSeen = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('seen'); charterSeen.unobserve(e.target); } }), { rootMargin: '0px 0px -18% 0px' });
    $$('#charter-list .cv').forEach((li) => charterSeen.observe(li));
  }
  let charterSeen = null;

  /* ------------------------------------------------------------ conversation */
  const chat = $('#chat'), msgs = $('#msgs'), input = $('#input'), launcher = $('#launcher');
  let useLLM = store.get('vigie.engine') === 'claude', speakOn = store.get('vigie.speak') === '1', history = [], lastChips = null, busy = false, started = false, voiceMode = false;
  const trackers = [];

  // Console plein écran : la carte du site vient se placer à côté de la conversation.
  const consoleChat = $('.console-chat'), consoleSlot = $('#console-map'), mapWrap = $('.map-wrap');
  let mapHome = null;
  function dockMap(on) {
    if (on && !mapHome) { mapHome = document.createElement('div'); mapHome.className = 'map-home'; mapHome.style.height = mapWrap.offsetHeight + 'px'; mapWrap.parentNode.insertBefore(mapHome, mapWrap); consoleSlot.appendChild(mapWrap); }
    else if (!on && mapHome) { mapHome.parentNode.insertBefore(mapWrap, mapHome); mapHome.parentNode.removeChild(mapHome); mapHome = null; }
    requestAnimationFrame(fitMap);
  }
  function openChat() {
    if (window.Takeover && Takeover.active) { Takeover.open(); return; }
    if (!chat.hidden) return;
    chat.hidden = false; launcher.setAttribute('aria-expanded', 'true');
    document.documentElement.classList.add('console-open');
    dockMap(true);
    if (!started) { started = true; const w = Agent.welcome(lang); addBot(w.text, w); }
    setTimeout(() => { if (!voiceMode && window.matchMedia('(pointer:fine)').matches) input.focus(); }, 50);
  }
  function closeChat() {
    if (chat.hidden) return;
    stopVoice(); zoomOut(); chat.hidden = true; launcher.setAttribute('aria-expanded', 'false');
    document.documentElement.classList.remove('console-open');
    dockMap(false); launcher.focus();
  }
  $$('[data-open-chat]').forEach((b) => b.addEventListener('click', openChat));
  $$('[data-open-voice]').forEach((b) => b.addEventListener('click', () => { openChat(); startVoiceMode(true); }));
  $$('[data-ask="report"]').forEach((b) => b.addEventListener('click', () => { openChat(); send(P({ fr: 'Je veux signaler un incident', en: 'I want to report an incident' })); }));
  $('#chat-close').addEventListener('click', closeChat);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !chat.hidden && !$('#article').open) closeChat(); });
  $('#chat-clear').addEventListener('click', () => { Voice.stopSpeaking(); msgs.innerHTML = ''; history = []; trackers.length = 0; Agent.reset(); const w = Agent.welcome(lang); addBot(w.text, w); });
  const speakBtn = $('#chat-speak');
  speakBtn.setAttribute('aria-pressed', speakOn); speakBtn.hidden = !Voice.canSpeak;
  speakBtn.addEventListener('click', () => { speakOn = !speakOn; store.set('vigie.speak', speakOn ? '1' : '0'); speakBtn.setAttribute('aria-pressed', speakOn); if (!speakOn) Voice.stopSpeaking(); });

  function askSector(id) { openChat(); const n = P(Sim.sector(id).name); send(P({ fr: `Quelle est la situation à ${n} ?`, en: `What is the situation in ${n}?` })); highlight(null, id); }

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function bubble(cls, who) {
    const d = document.createElement('div'); d.className = 'msg ' + cls;
    const w = document.createElement('div'); w.className = 'who';
    const n = document.createElement('span'); n.textContent = who; const t = document.createElement('time'); t.textContent = hm(new Date());
    w.append(n, t);
    const x = document.createElement('div'); x.className = 'txt';
    d.append(w, x); msgs.appendChild(d);
    return { d, x };
  }
  function addUser(text) { bubble('user', T('chat.you')).x.textContent = text; scroll(); }
  // affichage progressif, comme une transmission
  function typeOut(o, text, done) {
    if (reduced || voiceMode || text.length > 1200) { o.x.textContent = text; done(); return; }
    const step = Math.max(2, Math.ceil(text.length / 60)); let i = 0;
    o.d.classList.add('typing');
    (function tick() { i += step; o.x.textContent = text.slice(0, i); scroll(); if (i < text.length) setTimeout(tick, 16); else { o.d.classList.remove('typing'); done(); } })();
  }
  function addBot(text, r = {}, existing) {
    const o = existing || bubble('bot' + (r.urgent ? ' urgent' : ''), r.urgent ? T('chat.alert') : 'VIGIE');
    if (r.analysis) { const an = document.createElement('div'); an.className = 'an'; an.textContent = r.analysis; o.d.insertBefore(an, o.x); }
    const finish = () => { (r.actions || []).forEach((a) => runAction(a, o.d)); renderChips(r.chips && r.chips.length ? r.chips : []); scroll(); };
    if (existing) { o.x.textContent = text; finish(); } else typeOut(o, text, finish);
    scroll();
    return o.d;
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
      box.innerHTML = `<div class="row"><span class="lbl"></span><b>${esc(u.id)}</b></div><div class="bar"><i></i></div><div class="row"><span class="st"></span><b class="eta"></b></div><button type="button">&gt; ${esc(T('chat.map'))}</button>`;
      bubble.appendChild(box);
      $('button', box).addEventListener('click', () => { highlight(u.id, a.sector); zoomTo(u.id); });
      if (!a.quiet) watched.set(a.inc || u.id, true);
      const tr = { box, unit: u, inc: a.inc, start: Math.max(1, a.inc ? (Sim.incidents.find((i) => i.id === a.inc) || {}).eta || Sim.unitEta(u) : Sim.unitEta(u)) };
      trackers.push(tr); updateTracker(tr);
      highlight(u.id, a.sector);
      if (!a.quiet) zoomTo(u.id);
    } else if (a.type === 'focus') {
      highlight(null, a.sector || null);
    } else if (a.type === 'camera') {
      const fig = document.createElement('figure'); fig.className = 'cam';
      fig.innerHTML = `<canvas role="img"></canvas><figcaption><span></span><span class="blur">${esc(T('cam.blur'))}</span></figcaption>`;
      const drone = Sim.units.filter((u) => u.kind === 'drone').sort((x, y) => Math.hypot(x.x - Sim.sector(a.sector).x, x.y - Sim.sector(a.sector).y) - Math.hypot(y.x - Sim.sector(a.sector).x, y.y - Sim.sector(a.sector).y))[0];
      const slot = { unit: drone ? drone.id : 'M-01', sector: a.sector };
      $('figcaption span', fig).textContent = `${slot.unit} · ${P(Sim.sector(a.sector).name)}`;
      $('canvas', fig).setAttribute('aria-label', `${T('cam.alt')} ${P(Sim.sector(a.sector).name)}`);
      bubble.appendChild(fig);
      makeCam($('canvas', fig), () => camInfo(slot), a.sector.length * 31);
      highlight(slot.unit, a.sector);
    } else if (a.type === 'escalate') {
      // question hors du champ du moteur embarqué : l'habitant peut la confier à Claude, une fois
      if (LLM.backend !== 'claude' || useLLM) return;
      const b = document.createElement('button'); b.type = 'button'; b.className = 'btn esc'; b.textContent = T('chat.escalate');
      b.addEventListener('click', async () => {
        if (busy) return;
        busy = true; b.disabled = true; b.textContent = T('chat.thinking');
        let o = null;
        try {
          const r = await LLM.reply(history.concat({ role: 'user', content: a.q }), lang, voiceMode, (partial) => { if (!o) o = bubble('bot typing', 'VIGIE'); o.x.textContent = partial; scroll(); });
          if (!r.text) throw new Error('vide');
          if (o) o.d.classList.remove('typing');
          busy = false; b.hidden = true;
          addBot(r.text, r, o); history.push({ role: 'assistant', content: r.text });
        } catch (e) { busy = false; if (o) o.d.parentNode.removeChild(o.d); b.disabled = false; b.textContent = T('chat.escalate'); }
      });
      bubble.appendChild(b);
    } else if (a.type === 'goto') {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'btn';
      b.textContent = ({ droits: T('nav.rights'), charte: T('charter.go'), dispositifs: T('nav.fleet') }[a.target] || T('nav.news')) + ' →';
      b.addEventListener('click', () => { closeChat(); $('#' + a.target).scrollIntoView({ behavior: 'smooth' }); });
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
    $('.eta', tr.box).textContent = done ? 'OK' : fmtDur(rem);
    $('.bar i', tr.box).style.width = (done ? 100 : Math.min(98, Math.max(4, 100 - (rem / tr.start) * 100))) + '%';
    tr.box.classList.toggle('done', done);
    return done;
  }

  // À l'oral, on ne lit pas un paragraphe : deux ou trois phrases, sans les listes.
  function spoken(text) {
    const flat = text.split('\n').filter((l) => !l.trim().startsWith('·')).join(' ')
      .replace(/\s*\(GRE-36-\d+\)/g, '').replace(/,?\s*(sous la référence|référence|logged as|reference|con la referencia|referencia)\s+GRE-36-\d+/gi, '');
    const parts = (flat.match(/[^.!?]+[.!?]+(\s|$)/g) || [flat]).map((x) => x.trim()).filter(Boolean);
    const last = parts[parts.length - 1], ask = parts.length > 1 && /\?$/.test(last) ? last : '';
    let out = '';
    for (const x of ask ? parts.slice(0, -1) : parts) { if (out && (out + ' ' + x).length > (ask ? 170 : 230)) break; out += (out ? ' ' : '') + x; }
    return (out + (ask ? ' ' + ask : '')).trim() || flat;
  }
  const speakLocale = (l) => I.locale[l && I.locale[l] ? l : Agent.lang] || loc();
  // VIGIE reprend la parole d'elle-même quand une unité demandée arrive
  const watched = new Map(), pendingNews = [];
  function announce(text) {
    if (!text || !started) return;
    if (busy) { pendingNews.push(text); return; }
    addBot(text, {}); history.push({ role: 'assistant', content: text });
    if (voiceMode) {
      const st = voice.dataset.state;
      if (st === 'speaking') return;
      if (st === 'listening') { if ($('#voice-heard').textContent.trim()) return; Voice.cancelListening(); }
      $('#voice-said').textContent = text; setVoiceState('speaking'); Voice.speak(spoken(text), speakLocale(), afterSpeech);
    } else if (speakOn) Voice.speak(spoken(text), speakLocale());
  }
  Sim.on('log', (e) => {
    if ((e.kind === 'onscene' || e.kind === 'resolved') && watched.has(e.inc)) { if (e.kind === 'resolved') watched.delete(e.inc); announce(Agent.event(e.kind, e)); }
    else if (e.kind === 'cancelled') watched.delete(e.inc);
    else if (e.kind === 'boarded' && watched.has(e.unit)) { watched.delete(e.unit); announce(Agent.event('boarded', e)); }
  });

  async function send(text) {
    text = (text || '').trim(); if (!text || busy) return;
    if (text === '2010' && window.Takeover) { input.value = ''; autosize(); Takeover.toggle(); return; }
    if (window.Takeover && Takeover.active) { Takeover.open(); Takeover.ask(text); return; }
    busy = true; input.value = ''; autosize();
    addUser(text); renderChips([]);
    history.push({ role: 'user', content: text });
    const wait = bubble('bot wait', 'VIGIE');
    wait.x.innerHTML = '<span class="bars"><i></i><i></i><i></i><i></i></span>'; wait.x.append(T('chat.thinking')); scroll();
    let streamed = null;
    if (voiceMode) setVoiceState('thinking');
    let r = null;
    if (useLLM && LLM.available) {
      try {
        r = await LLM.reply(history, lang, voiceMode, (partial) => { if (!streamed) { wait.d.remove(); streamed = bubble('bot typing', 'VIGIE'); } streamed.x.textContent = partial; scroll(); });
        if (!r.text) r = null; else { Agent.understand(text, lang); r.lang = Agent.lang; }
      } catch (e) { r = null; if (streamed) { streamed.d.remove(); streamed = null; } }
    }
    if (!r) {
      const local = Agent.reply(text, lang);
      if (LLM.backend === 'cloudflare' && (local.actions || []).some((a) => a.type === 'escalate')) {
        try { const g = await LLM.reply(history, lang, voiceMode); if (g && g.text) r = Object.assign({}, g, { lang: local.lang, chips: local.chips }); } catch (e) { /* quota épuisé ou réseau : réponse embarquée */ }
      }
      if (!r) { await new Promise((res) => setTimeout(res, voiceMode ? 160 : 380 + Math.min(900, text.length * 12))); r = local; }
    }
    wait.d.remove();
    if (streamed) streamed.d.classList.remove('typing');
    addBot(r.text, r, streamed);
    history.push({ role: 'assistant', content: r.text });
    busy = false;
    const sayLang = speakLocale(r.lang);
    if (voiceMode) { const say = spoken(r.text); $('#voice-said').textContent = say; setVoiceState('speaking'); Voice.speak(say, sayLang, afterSpeech); }
    else if (speakOn) Voice.speak(r.text, sayLang);
    if (pendingNews.length) setTimeout(() => { if (!busy && pendingNews.length) announce(pendingNews.shift()); }, voiceMode ? 4000 : 1500);
  }
  $('#composer').addEventListener('submit', (e) => { e.preventDefault(); send(input.value); });
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(input.value); } });
  function autosize() { input.style.height = 'auto'; input.style.height = Math.min(140, input.scrollHeight) + 'px'; }
  input.addEventListener('input', autosize);
  input.addEventListener('input', () => { if (input.value.trim() === '2010' && window.Takeover) { input.value = ''; autosize(); Takeover.toggle(); } });

  // moteur étendu (Claude), seulement s'il est proposé par l'hôte
  const engineWrap = $('#engine-wrap'), engine = $('#engine');
  function engineStatus() {
    $('#chat-status').textContent = T(LLM.backend === 'cloudflare' ? 'chat.engine.cloud' : useLLM ? 'chat.engine.claude' : 'chat.engine.local');
    // sur Cloudflare, certaines questions quittent le navigateur : le pied de page le dit
    const made = $('[data-i18n="footer.made"]'); if (made) made.textContent = T(LLM.backend !== 'cloudflare' ? 'footer.made' : LLM.provider === 'gemini' ? 'footer.made.gemini' : 'footer.made.cloud');
  }
  LLM.ready.then((s) => {
    if (!s) { useLLM = false; return; }
    if (s === 'cloudflare') { useLLM = false; engineStatus(); return; }
    engineWrap.hidden = false; engine.checked = useLLM; Voice.preferHostVoice = useLLM;
    engineStatus();
  });
  engine.addEventListener('change', () => { useLLM = engine.checked; Voice.preferHostVoice = useLLM; store.set('vigie.engine', useLLM ? 'claude' : 'local'); engineStatus(); });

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
  function placeVoice() { const c = $('#composer'); voice.style.top = $('.chat-head').offsetHeight + 'px'; voice.style.bottom = (consoleChat.clientHeight - c.offsetTop) + 'px'; }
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
    Voice.cancelListening(); Voice.stopSpeaking();
  }
  function listenNow(auto) {
    Voice.stopSpeaking();
    setVoiceState('listening'); $('#voice-heard').textContent = '';
    if (!auto) Voice.cue('listen');
    Voice.listen(loc(), (t) => { if (voiceMode) $('#voice-heard').textContent = t; }, (t, err) => {
      if (!voiceMode) return;
      if (t) { Voice.cue('heard'); $('#voice-heard').textContent = '« ' + t + ' »'; send(t); return; }
      setVoiceState('idle');
      if (!auto && (err === 'denied' || err === 'unsupported')) $('#voice-state').textContent = T(err === 'denied' ? 'voice.denied' : 'voice.nostt');
    });
  }
  function afterSpeech() {
    if (!voiceMode) return;
    if (!Voice.canListen) { setVoiceState('idle'); return; }
    // courte pause : le micro ne doit pas capter la fin de la voix de VIGIE
    setVoiceState('idle');
    setTimeout(() => { if (voiceMode && voice.dataset.state === 'idle' && !busy) { Voice.cue('listen'); listenNow(true); } }, 350);
  }
  $('#orb').addEventListener('click', () => {
    const st = voice.dataset.state;
    if (st === 'listening') Voice.stopListening();                      // « j'ai fini »
    else if (st === 'speaking') { Voice.stopSpeaking(); listenNow(); }  // couper la parole à VIGIE
    else if (st === 'idle') { if (Voice.canListen) listenNow(); }
  });
  $('#chat-voice').addEventListener('click', () => { if (voiceMode) stopVoice(); else startVoiceMode(true); });
  $('#voice-end').addEventListener('click', stopVoice);
  window.addEventListener('resize', () => { if (voiceMode) placeVoice(); });

  /* ------------------------------------------------------------ boucle */
  const narrow = window.matchMedia('(max-width: 700px)');
  const frameMap = () => { baseBox = narrow.matches ? [110, 0, 800, 690] : [0, 0, 1000, 700]; zoomStop(); if (zoom) { const u = Sim.units.find((x) => x.id === zoom.id); if (u) zoom.box = zoom.arrived ? boxFor(u.x, u.y, u.x, u.y) : boxFor(u.x, u.y, u.tx, u.ty); zoomRun(); } else setBox(baseBox.slice()); };
  frameMap(); narrow.addEventListener('change', frameMap);
  buildMap();
  buildCams();
  applyLang();
  drawMap();
  let n = 0;
  Sim.on('tick', () => {
    zoomWatch();
    drawMap();
    for (let i = trackers.length - 1; i >= 0; i--) if (updateTracker(trackers[i]) && ++trackers[i].doneTicks > 4) trackers.splice(i, 1); else trackers[i].doneTicks = trackers[i].doneTicks || 0;
    if (++n % 4 === 0) { renderLive(); labelCams(); }
    if (n % 60 === 0) renderTicker();
  });
  Sim.on('change', () => { renderFeed(); });
  // accès minimal pour la séquence 2010
  window.App = {
    get lang() { return lang; }, get locale() { return loc(); }, applyLang, closeChat,
    refresh() { renderLive(); renderTicker(); drawMap(); labelCams(); },
    announce(text, urgent) { started = true; addBot(text, { urgent: !!urgent }); history.push({ role: 'assistant', content: text }); }
  };
  Sim.start();
}
