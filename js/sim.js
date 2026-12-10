/* VIGIE — simulation de la ville (design fiction, Grenoble 2036).
   Tout tourne dans le navigateur : unités, incidents, journal. */
(function () {
  'use strict';
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

  const SECTORS = [
    { id: 'presquile', x: 215, y: 120, short: "Presqu'île", name: { fr: "Presqu'île scientifique", en: "Presqu'île science district", es: "Presqu'île científica", ar: 'شبه الجزيرة العلمية', tr: 'Presqu\'île bilim bölgesi' }, alias: ['presqu ile', 'presquile', 'minatec', 'polygone', 'synchrotron', 'cea', 'شبه الجزيرة', 'بريسكيل', 'presqu ile'] },
    { id: 'gare', x: 300, y: 265, short: 'Gare', name: { fr: 'Gare – Europole', en: 'Station – Europole', es: 'Estación – Europole', ar: 'المحطة – أوروبول', tr: 'Gar – Europole' }, alias: ['gare', 'europole', 'station', 'train station', 'railway', 'estacion', 'المحطة', 'محطة القطار', 'أوروبول', 'gar', 'gara', 'garda', 'gardan', '~istasyon'] },
    { id: 'saintbruno', x: 285, y: 370, short: 'St-Bruno', name: { fr: 'Saint-Bruno – Berriat', en: 'Saint-Bruno – Berriat', es: 'Saint-Bruno – Berriat', ar: 'سان برونو – بيرياه', tr: 'Saint-Bruno – Berriat' }, alias: ['saint bruno', 'st bruno', 'berriat', 'سان برونو', 'بيريا'] },
    { id: 'centre', x: 455, y: 300, short: 'Centre', name: { fr: 'Hyper-centre', en: 'City centre', es: 'Centro ciudad', ar: 'وسط المدينة', tr: 'Şehir merkezi' }, alias: ['hyper centre', 'hypercentre', 'centre ville', 'centre', 'city centre', 'city center', 'downtown', 'centro', 'victor hugo', 'grenette', 'notre dame', 'jardin de ville', 'felix poulat', 'vieille ville', 'old town', 'وسط المدينة', 'وسط البلد', 'فيكتور هوغو', '~merkez', '~şehir merkez'] },
    { id: 'bastille', x: 440, y: 150, short: 'Bastille', name: { fr: 'Bastille', en: 'Bastille', es: 'Bastilla', ar: 'الباستيل', tr: 'Bastille' }, alias: ['bastille', 'bastilla', 'bulles', 'telepherique', 'cable car', 'teleferico', 'الباستيل', 'باستيل', 'التلفريك', '~teleferik'] },
    { id: 'ileverte', x: 640, y: 235, short: 'Île Verte', name: { fr: 'Île Verte', en: 'Île Verte', es: 'Île Verte', ar: 'الجزيرة الخضراء', tr: 'Île Verte' }, alias: ['ile verte', 'ileverte', 'trois tours', 'chu', 'hopital', 'hospital', 'الجزيرة الخضراء', 'إيل فيرت', 'المستشفى', '~hastane'] },
    { id: 'bonne', x: 430, y: 420, short: 'Bonne', name: { fr: 'Caserne de Bonne – Championnet', en: 'Caserne de Bonne – Championnet', es: 'Caserne de Bonne – Championnet', ar: 'ثكنة دو بون – شامبيونيه', tr: 'Caserne de Bonne – Championnet' }, alias: ['caserne de bonne', 'de bonne', 'championnet', 'hoche', 'condorcet', 'ثكنة بون'] },
    { id: 'eauxclaires', x: 300, y: 520, short: 'Eaux-Claires', name: { fr: 'Eaux-Claires – Mistral', en: 'Eaux-Claires – Mistral', es: 'Eaux-Claires – Mistral', ar: 'أو كلير – ميسترال', tr: 'Eaux-Claires – Mistral' }, alias: ['eaux claires', 'mistral', 'bachelard', 'أو كلير', 'ميسترال'] },
    { id: 'teisseire', x: 640, y: 480, short: 'Teisseire', name: { fr: 'Teisseire – Malherbe', en: 'Teisseire – Malherbe', es: 'Teisseire – Malherbe', ar: 'تيسير – مالرب', tr: 'Teisseire – Malherbe' }, alias: ['teisseire', 'malherbe', 'jouhaux', 'bajatiere', 'تيسير', 'مالارب'] },
    { id: 'villeneuve', x: 500, y: 610, short: 'Villeneuve', name: { fr: 'Villeneuve – Village Olympique', en: 'Villeneuve – Olympic Village', es: 'Villeneuve – Villa Olímpica', ar: 'فيلنوف – القرية الأولمبية', tr: 'Villeneuve – Olimpiyat Köyü' }, alias: ['villeneuve', 'arlequin', 'village olympique', 'olympic village', 'villa olimpica', 'grand place', 'baladins', 'فيلنوف', 'القرية الأولمبية', '~olimpiyat köy'] },
    { id: 'campus', x: 850, y: 330, short: 'Campus', name: { fr: 'Campus universitaire', en: 'University campus', es: 'Campus universitario', ar: 'الحرم الجامعي', tr: 'Üniversite kampüsü' }, alias: ['campus', 'universite', 'university', 'universidad', 'saint martin d heres', 'fac', 'الحرم الجامعي', 'الجامعة', 'الكامبوس', '~kampüs', '~kampus', '~üniversite'] }
  ];
  const BASE = { x: 392, y: 338 };

  // Type d'incident -> gravité (1-3) et unité privilégiée
  const TYPES = {
    crowd: { sev: 1, unit: 'drone' }, fall: { sev: 3, unit: 'robot' }, traffic: { sev: 2, unit: 'drone' },
    noise: { sev: 1, unit: 'robot' }, theft: { sev: 2, unit: 'drone' }, smoke: { sev: 3, unit: 'drone' },
    lost: { sev: 2, unit: 'robot' }, vandal: { sev: 1, unit: 'drone' }, assault: { sev: 3, unit: 'drone' },
    harass: { sev: 2, unit: 'robot' }, object: { sev: 1, unit: 'robot' }, check: { sev: 1, unit: 'drone' },
    gathering: { sev: 1, unit: 'drone' }, atypical: { sev: 1, unit: 'robot' }
  };
  const AUTO_TYPES = ['crowd', 'fall', 'traffic', 'noise', 'theft', 'smoke', 'lost', 'vandal', 'object', 'traffic', 'noise', 'crowd', 'atypical', 'gathering', 'atypical'];
  // 1 unité carte ≈ 6 m : drone 15 m/s, navette 8 m/s, robot 1,7 m/s
  const SPEED = { drone: 2.5, shuttle: 1.3, robot: 0.3 };

  const listeners = {};
  const emit = (ev, data) => (listeners[ev] || []).forEach((fn) => { try { fn(data); } catch (e) { console.error(e); } });

  const units = [];
  const mk = (kind, prefix, n) => {
    for (let i = 1; i <= n; i++) {
      const s = pick(SECTORS);
      units.push({
        id: prefix + '-' + String(i).padStart(2, '0'), kind,
        x: s.x + rnd(-40, 40), y: s.y + rnd(-40, 40), tx: s.x, ty: s.y,
        sector: s.id, status: 'patrol', battery: Math.round(rnd(38, 98)), mission: null, wait: rnd(0, 8)
      });
    }
  };
  mk('drone', 'M', 12); mk('robot', 'C', 6); mk('shuttle', 'N', 8);
  // quelques unités en charge au départ, pour un tableau réaliste
  [units[10], units[11], units[17]].forEach((u) => { u.status = 'charging'; u.x = BASE.x + rnd(-8, 8); u.y = BASE.y + rnd(-8, 8); u.battery = Math.round(rnd(20, 55)); });

  const incidents = [];
  const log = [];
  let seq = 400 + Math.floor(rnd(0, 80));
  const stats = { resolvedToday: 41, respSum: 41 * 158, respN: 41, bioActive: 3, bioYear: 9, humanValidations: 0 };

  const sector = (id) => SECTORS.find((s) => s.id === id);
  const nearestSector = (p) => SECTORS.reduce((b, s) => (dist(p, s) < dist(p, b) ? s : b), SECTORS[0]);
  const pushLog = (entry) => { entry.t = new Date(); log.unshift(entry); if (log.length > 60) log.pop(); emit('log', entry); };

  function freeUnits(kind) { return units.filter((u) => u.kind === kind && u.status === 'patrol' && u.battery > 22); }
  function nearest(kind, p) {
    const f = freeUnits(kind);
    if (!f.length) return null;
    return f.reduce((b, u) => (dist(u, p) < dist(b, p) ? u : b), f[0]);
  }
  const etaOf = (u, p) => Math.max(8, Math.round(dist(u, p) / SPEED[u.kind]));

  // --- indice de sûreté de secteur (ISS) et priorités ---------------------
  // L'indice ne dépend que des incidents en cours et récents : pas de réputation de quartier.
  const isNight = () => { const h = new Date().getHours(); return h >= 21 || h < 5; };
  function safety(id) {
    const now = Date.now();
    let v = 100 - (isNight() ? 4 : 0);
    incidents.forEach((i) => {
      if (i.sector !== id) return;
      if (i.type === 'check' || i.cancelled) return; // ni une simple demande de passage ni une demande annulée ne dégradent l'indice
      if (i.status !== 'resolved') v -= i.sev === 3 ? 30 : i.sev === 2 ? 18 : 10;
      else if (i.closedAt && now - i.closedAt.getTime() < 40 * 60000) v -= i.sev * 5;
    });
    return Math.max(15, Math.min(99, Math.round(v)));
  }
  function priority(inc) {
    const score = inc.sev * 25 + (100 - safety(inc.sector)) * 0.6 + (inc.type === 'check' ? -12 : 0);
    return score >= 80 ? 1 : score >= 58 ? 2 : score >= 40 ? 3 : 4;
  }
  // réserve gardée pour les urgences : les demandes de faible priorité attendent
  const RESERVE = { 1: 0, 2: 0, 3: 2, 4: 4 };
  // Séquence 2010 (fiction) : VIGIE verrouille la ville, un drone tourne au-dessus de chaque secteur.
  let lockdown = false;
  function setLockdown(on) { lockdown = !!on; if (!lockdown) stats.bioActive = 3; emit('change'); }
  function vigilance() {
    const m = Math.min(...SECTORS.map((x) => safety(x.id)));
    return { level: lockdown ? 4 : m >= 80 ? 1 : m >= 62 ? 2 : m >= 45 ? 3 : 4, min: m, worst: SECTORS.reduce((b, x) => (safety(x.id) < safety(b.id) ? x : b), SECTORS[0]).id };
  }

  function assign(inc) {
    inc.prio = priority(inc);
    if (freeUnits('drone').length + freeUnits('robot').length <= RESERVE[inc.prio]) { inc.held = true; return null; }
    inc.held = false;
    const pref = inc.pref || TYPES[inc.type].unit;
    let u = nearest(pref, inc);
    // un robot trop loin est remplacé par un drone (plus vite encore si c'est grave)
    if (!inc.pref && u && u.kind === 'robot' && etaOf(u, inc) > (inc.sev === 3 ? 150 : 420)) { const d = nearest('drone', inc); if (d && etaOf(d, inc) < etaOf(u, inc)) u = d; }
    if (!u) u = nearest('drone', inc) || nearest('robot', inc);
    if (!u) return null;
    u.status = 'mission'; u.mission = inc.id; u.tx = inc.x; u.ty = inc.y; u.sector = inc.sector;
    inc.unitId = u.id; inc.status = 'assigned'; inc.eta = etaOf(u, inc); inc.assignedAt = Date.now();
    pushLog({ kind: 'assigned', inc: inc.id, type: inc.type, sector: inc.sector, unit: u.id, eta: inc.eta });
    return u;
  }

  function report(type, sectorId, source, pref) {
    const s = sector(sectorId) || pick(SECTORS);
    if (!TYPES[type]) type = 'check';
    const inc = {
      id: 'GRE-36-' + String(++seq).padStart(4, '0'), type, sev: TYPES[type].sev, sector: s.id,
      x: s.x + rnd(-34, 34), y: s.y + rnd(-30, 30), t: new Date(), status: 'new', unitId: null, eta: null,
      source: source || 'sensor', human: TYPES[type].sev === 3, prio: 4, held: false, pref: pref || null
    };
    incidents.unshift(inc);
    if (incidents.length > 40) incidents.pop();
    inc.prio = priority(inc);
    pushLog({ kind: 'new', inc: inc.id, type, sector: s.id, source: inc.source, sev: inc.sev, prio: inc.prio });
    if (inc.human) stats.humanValidations++;
    assign(inc);
    emit('change');
    return inc;
  }

  // Demande de passage d'une unité (drone ou robot) dans un secteur
  function dispatch(kind, sectorId) {
    const s = sector(sectorId);
    if (!s || (kind !== 'drone' && kind !== 'robot')) return null;
    const probe = { x: s.x, y: s.y };
    if (!nearest(kind, probe)) { const inc = report('check', sectorId, 'citizen', kind); return { queued: true, incident: inc, prio: inc.prio }; }
    const inc = report('check', sectorId, 'citizen', kind);
    const u = units.find((x) => x.id === inc.unitId);
    return u ? { unit: u, eta: inc.eta, incident: inc, prio: inc.prio } : { queued: true, incident: inc, prio: inc.prio };
  }

  // L'habitant retire sa demande : l'unité reprend sa patrouille.
  function cancel(id) {
    const inc = incidents.find((i) => i.id === id && i.status !== 'resolved');
    if (!inc) return null;
    inc.status = 'resolved'; inc.cancelled = true; inc.closedAt = new Date();
    const u = units.find((x) => x.mission === id);
    if (u) { u.status = 'patrol'; u.mission = null; u.wait = 1; u.tx = u.x; u.ty = u.y; }
    pushLog({ kind: 'cancelled', inc: id, type: inc.type, sector: inc.sector });
    emit('change');
    return inc;
  }

  function requestShuttle(sectorId) {
    const s = sector(sectorId);
    if (!s) return null;
    const u = nearest('shuttle', s);
    if (!u) return { queued: true };
    u.status = 'escort'; u.tx = s.x + rnd(-12, 12); u.ty = s.y + rnd(-12, 12); u.sector = s.id; u.mission = 'pickup';
    const eta = etaOf(u, { x: u.tx, y: u.ty });
    pushLog({ kind: 'shuttle', sector: s.id, unit: u.id, eta });
    emit('change');
    return { unit: u, eta };
  }

  function step(dt) {
    units.forEach((u) => {
      if (u.status === 'charging') {
        u.battery = Math.min(100, u.battery + 1.4 * dt);
        if (u.battery >= 96) { u.status = 'patrol'; u.wait = 0; }
        return;
      }
      u.battery = Math.max(4, u.battery - (u.kind === 'drone' ? 0.045 : 0.015) * dt);
      const d = Math.hypot(u.tx - u.x, u.ty - u.y);
      const v = SPEED[u.kind] * dt;
      if (d > v) { u.x += ((u.tx - u.x) / d) * v; u.y += ((u.ty - u.y) / d) * v; return; }
      u.x = u.tx; u.y = u.ty;
      if (u.status === 'mission') {
        const inc = incidents.find((i) => i.id === u.mission);
        if (inc && inc.status === 'assigned') {
          inc.status = 'onscene'; inc.arrivedAt = Date.now(); inc.hold = rnd(70, 180);
          const resp = Math.round((inc.arrivedAt - inc.t.getTime()) / 1000);
          stats.respSum += Math.max(resp, 40); stats.respN++;
          u.status = 'onscene';
          pushLog({ kind: 'onscene', inc: inc.id, type: inc.type, sector: inc.sector, unit: u.id });
          emit('change');
        } else if (!inc) { u.status = 'patrol'; u.mission = null; }
      } else if (u.status === 'onscene') {
        const inc = incidents.find((i) => i.id === u.mission);
        if (inc) { inc.hold -= dt; if (inc.hold <= 0) { inc.status = 'resolved'; inc.closedAt = new Date(); stats.resolvedToday++; pushLog({ kind: 'resolved', inc: inc.id, type: inc.type, sector: inc.sector, unit: u.id }); u.status = 'patrol'; u.mission = null; u.wait = 2; emit('change'); } }
        else { u.status = 'patrol'; u.mission = null; }
      } else if (u.status === 'escort') {
        if (u.mission === 'pickup') { u.mission = 'ride'; const dest = pick(SECTORS.filter((s) => s.id !== u.sector)); u.tx = dest.x + rnd(-15, 15); u.ty = dest.y + rnd(-15, 15); u.sector = dest.id; pushLog({ kind: 'boarded', unit: u.id, sector: dest.id }); }
        else { u.status = 'patrol'; u.mission = null; u.wait = 3; }
        emit('change');
      } else if (u.status === 'return') {
        u.status = 'charging'; emit('change');
      } else {
        // patrouille : petite pause puis nouveau point
        u.wait -= dt;
        if (u.wait > 0) return;
        if (u.battery < 22) { u.status = 'return'; u.tx = BASE.x + rnd(-8, 8); u.ty = BASE.y + rnd(-8, 8); emit('change'); return; }
        if (lockdown && u.kind === 'drone') { const k = units.filter((x) => x.kind === 'drone').indexOf(u), sc = SECTORS[k % SECTORS.length], a = Date.now() / 3500 + k; u.sector = sc.id; u.tx = sc.x + Math.cos(a) * 32; u.ty = sc.y + Math.sin(a) * 32; u.wait = 0.4; return; }
        if (lockdown && u.kind === 'shuttle') { u.status = 'return'; u.tx = BASE.x + rnd(-12, 12); u.ty = BASE.y + rnd(-12, 12); return; }
        const cur = sector(u.sector) || SECTORS[0];
        const near = SECTORS.filter((s) => dist(s, cur) < (u.kind === 'robot' ? 170 : 420));
        // les drones patrouillent d'abord là où l'indice de sûreté est le plus bas
        let s = Math.random() < 0.45 ? cur : pick(near);
        if (u.kind === 'drone' && Math.random() < 0.6) { const w = near.map((x) => Math.pow(110 - safety(x.id), 2)); let r0 = Math.random() * w.reduce((a, b) => a + b, 0); s = near.find((x, k) => (r0 -= w[k]) <= 0) || s; }
        const r = u.kind === 'shuttle' ? 22 : 48;
        u.sector = s.id; u.tx = s.x + rnd(-r, r); u.ty = s.y + rnd(-r, r); u.wait = rnd(2, 9);
      }
    });
    // incidents sans unité : nouvelle tentative
    incidents.filter((i) => i.status === 'new').sort((a, b) => priority(a) - priority(b) || a.t - b.t).forEach(assign);
    incidents.filter((i) => i.status !== 'resolved').forEach((i) => { i.prio = priority(i); });
    incidents.filter((i) => i.status === 'assigned').forEach((i) => { const u = units.find((x) => x.id === i.unitId); if (u) i.eta = etaOf(u, i); });
  }

  let nextAuto = rnd(9, 16);
  let last = Date.now();
  function tick() {
    const now = Date.now();
    const dt = Math.min(2, (now - last) / 1000); last = now;
    step(dt);
    nextAuto -= dt;
    if (!lockdown && Math.random() < dt / 90) stats.bioActive = Math.max(2, Math.min(5, stats.bioActive + (Math.random() < 0.5 ? -1 : 1)));
    const active = incidents.filter((i) => i.status !== 'resolved').length;
    if (nextAuto <= 0) { if (active < 6) report(pick(AUTO_TYPES), pick(SECTORS).id, 'sensor'); nextAuto = rnd(16, 34); }
    emit('tick');
  }

  // état initial : la ville est déjà « en cours de journée »
  function seed() {
    report('crowd', 'centre', 'sensor'); report('traffic', 'gare', 'sensor'); report('noise', 'saintbruno', 'citizen'); report('lost', 'campus', 'sensor');
    const olds = [['object', 'ileverte', 9], ['vandal', 'villeneuve', 17], ['fall', 'bonne', 26], ['theft', 'centre', 38]];
    olds.forEach(([type, sid, min]) => {
      const s = sector(sid);
      incidents.push({ id: 'GRE-36-' + String(seq - 10 - min).padStart(4, '0'), type, sev: TYPES[type].sev, sector: sid, x: s.x, y: s.y, t: new Date(Date.now() - min * 60000), status: 'resolved', unitId: pick(units.filter((u) => u.kind !== 'shuttle')).id, source: 'sensor', human: TYPES[type].sev === 3, closedAt: new Date(Date.now() - (min - 4) * 60000) });
    });
    for (let i = 0; i < 90; i++) step(1);
  }
  seed();

  const count = (kind, pred) => units.filter((u) => u.kind === kind && pred(u)).length;
  function summary() {
    const act = incidents.filter((i) => i.status !== 'resolved');
    return {
      active: act.length,
      critical: act.filter((i) => i.sev === 3).length,
      dronesAir: count('drone', (u) => u.status !== 'charging'), dronesTotal: 12,
      dronesMission: count('drone', (u) => u.status === 'mission' || u.status === 'onscene'),
      robotsOut: count('robot', (u) => u.status !== 'charging'), robotsTotal: 6,
      shuttlesOn: count('shuttle', (u) => u.status !== 'charging'), shuttlesTotal: 8,
      shuttlesEscort: count('shuttle', (u) => u.status === 'escort'),
      avgResp: Math.round(stats.respSum / stats.respN), resolvedToday: stats.resolvedToday,
      bioActive: stats.bioActive, bioYear: stats.bioYear,
      held: act.filter((i) => i.status === 'new').length, vigilance: vigilance()
    };
  }
  function sectorInfo(id) {
    const act = incidents.filter((i) => i.sector === id && i.status !== 'resolved');
    const here = units.filter((u) => nearestSector(u).id === id && u.status !== 'charging');
    const level = act.some((i) => i.sev === 3) ? 2 : act.length ? 1 : 0;
    return { level, incidents: act, units: here, safety: safety(id) };
  }

  window.Sim = {
    SECTORS, BASE, TYPES, units, incidents, log, stats,
    sector, nearestSector, report, cancel, safety, priority, vigilance, setLockdown, unitEta(u) { return Math.round(Math.hypot(u.tx - u.x, u.ty - u.y) / SPEED[u.kind]); }, dispatch, requestShuttle, summary, sectorInfo,
    on(ev, fn) { (listeners[ev] = listeners[ev] || []).push(fn); },
    start() { last = Date.now(); setInterval(tick, 500); }
  };
})();
