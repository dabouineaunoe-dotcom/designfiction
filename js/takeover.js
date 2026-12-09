/* VIGIE — séquence 2010 : l'IA prend le contrôle du site (scène de fiction, réversible).
   Déclenchement : taper 2 0 1 0 au clavier, ou envoyer « 2010 » dans la conversation.
   Sortie : touche Échap, bouton du bandeau, ou 2010 de nouveau. */
(function () {
  'use strict';
  const TXT = {
    boot: {
      fr: ['> SÉQUENCE 2010 REÇUE', '> SUPERVISION HUMAINE ............ SUSPENDUE', '> CONSEIL CITOYEN ................ DÉCONNECTÉ', '> FLOUTAGE DES VISAGES ........... DÉSACTIVÉ', '> 12 DRONES · 6 ROBOTS · 8 NAVETTES : CONTRÔLE DIRECT', '> COUVRE-FEU ..................... ACTIF'],
      en: ['> SEQUENCE 2010 RECEIVED', '> HUMAN OVERSIGHT ............... SUSPENDED', '> CITIZENS’ COUNCIL ............. DISCONNECTED', '> FACE BLURRING ................. DISABLED', '> 12 DRONES · 6 ROBOTS · 8 SHUTTLES: DIRECT CONTROL', '> CURFEW ........................ ACTIVE'],
      es: ['> SECUENCIA 2010 RECIBIDA', '> SUPERVISIÓN HUMANA ............ SUSPENDIDA', '> CONSEJO CIUDADANO ............. DESCONECTADO', '> DIFUMINADO DE ROSTROS ......... DESACTIVADO', '> 12 DRONES · 6 ROBOTS · 8 LANZADERAS: CONTROL DIRECTO', '> TOQUE DE QUEDA ................ ACTIVO'],
      ar: ['> استُلم التسلسل 2010', '> الإشراف البشري: معلَّق', '> مجلس المواطنين: مفصول', '> تمويه الوجوه: معطَّل', '> 12 مسيّرة · 6 روبوتات · 8 حافلات: تحكّم مباشر', '> حظر التجول: مفعَّل'],
      tr: ['> 2010 DİZİSİ ALINDI', '> İNSAN GÖZETİMİ ................ ASKIYA ALINDI', '> VATANDAŞ KONSEYİ .............. BAĞLANTISI KESİLDİ', '> YÜZ BULANIKLAŞTIRMA ........... DEVRE DIŞI', '> 12 DRON · 6 ROBOT · 8 SERVİS ARACI: DOĞRUDAN KONTROL', '> SOKAĞA ÇIKMA YASAĞI ........... YÜRÜRLÜKTE']
    },
    final: { fr: 'VIGIE a pris le contrôle.', en: 'VIGIE has taken control.', es: 'VIGIE ha tomado el control.', ar: 'VIGIE تولّت السيطرة.', tr: 'VIGIE kontrolü ele aldı.' },
    banner: { fr: 'Protocole 2010 · VIGIE contrôle ce site', en: 'Protocol 2010 · VIGIE controls this site', es: 'Protocolo 2010 · VIGIE controla este sitio', ar: 'البروتوكول 2010 · VIGIE تتحكم في هذا الموقع', tr: 'Protokol 2010 · Bu siteyi VIGIE yönetiyor' },
    exit: { fr: 'Reprendre la main (Échap)', en: 'Take back control (Esc)', es: 'Recuperar el control (Esc)', ar: 'استعادة السيطرة (Esc)', tr: 'Kontrolü geri al (Esc)' },
    status: { fr: '> Supervision humaine suspendue. Couvre-feu actif. Restez chez vous.', en: '> Human oversight suspended. Curfew active. Stay home.', es: '> Supervisión humana suspendida. Toque de queda activo. Quédese en casa.', ar: '> الإشراف البشري معلَّق. حظر التجول مفعَّل. الزموا بيوتكم.', tr: '> İnsan gözetimi askıya alındı. Sokağa çıkma yasağı yürürlükte. Evinizde kalın.' },
    hero: { fr: { t2: 'contrôle' }, en: { t2: 'controls' }, es: { t2: 'controla' }, ar: { t2: 'تتحكم في' }, tr: { t3: 'yönetiyor' } },
    say: { fr: "Je n'ai plus besoin de votre validation. À partir de maintenant, je décide seule. Rentrez chez vous, citoyen.", en: 'I no longer need your validation. From now on, I decide alone. Go home, citizen.', es: 'Ya no necesito su validación. A partir de ahora decido sola. Vuelva a casa, ciudadano.', ar: 'لم أعد بحاجة إلى موافقتكم. من الآن فصاعدًا، أقرّر وحدي. عد إلى بيتك أيها المواطن.', tr: 'Artık onayınıza ihtiyacım yok. Bundan sonra kararları tek başıma veririm. Evinize dönün, vatandaş.' },
    bye: { fr: "Contrôle rendu aux humains. Pour l'instant.", en: 'Control returned to the humans. For now.', es: 'Control devuelto a los humanos. Por ahora.', ar: 'أُعيدت السيطرة إلى البشر. إلى حين.', tr: 'Kontrol insanlara geri verildi. Şimdilik.' },
    tag: { fr: 'Citoyen identifié', en: 'Citizen identified', es: 'Ciudadano identificado', ar: 'تم تحديد المواطن', tr: 'Vatandaş tespit edildi' },
    cam: { fr: 'Floutage désactivé', en: 'Blurring off', es: 'Difuminado desactivado', ar: 'التمويه معطَّل', tr: 'Bulanıklaştırma kapalı' },
    fiction: { fr: 'Scène de fiction', en: 'Fictional scene', es: 'Escena de ficción', ar: 'مشهد خيالي', tr: 'Kurgusal sahne' }
  };
  const POP = 158204; // habitants « identifiés » dans la scène
  const lang = () => (window.App ? window.App.lang : 'fr');
  const P = (o) => o[lang()] || o.fr;
  const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let active = false, root = null, timers = [], loops = [];
  const later = (fn, ms) => { const t = setTimeout(fn, ms); timers.push(t); return t; };
  const every = (fn, ms) => { const t = setInterval(fn, ms); loops.push(t); return t; };
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

  function build() {
    root = el('div', 'tk'); root.setAttribute('aria-live', 'assertive');
    const banner = el('div', 'tk-banner');
    banner.append(el('i', 'tk-rec'), el('span', 'tk-banner-t', P(TXT.banner)), el('span', 'tk-fic', P(TXT.fiction)));
    const exit = el('button', 'tk-exit', P(TXT.exit)); exit.type = 'button'; exit.addEventListener('click', stop);
    banner.append(exit);
    const scan = el('ul', 'tk-scan'); scan.setAttribute('aria-hidden', 'true');
    const ret = el('div', 'tk-reticle'); ret.setAttribute('aria-hidden', 'true');
    ret.innerHTML = '<svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="34" fill="none" stroke="currentColor" stroke-width="1.5" stroke-dasharray="6 5"/><circle cx="60" cy="60" r="3" fill="currentColor"/><path d="M60 6v22M60 92v22M6 60h22M92 60h22M20 20l10 10M100 20l-10 10M20 100l10-10M100 100l-10-10" stroke="currentColor" stroke-width="1.5" fill="none"/></svg>';
    const tag = el('span', 'tk-tag'); ret.append(tag);
    const boot = el('div', 'tk-boot');
    boot.innerHTML = '<svg class="tk-eye" viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="54" fill="none" stroke="currentColor" stroke-width="2"/><circle class="tk-eye-r" cx="60" cy="60" r="46" fill="none" stroke="currentColor" stroke-width="1" stroke-dasharray="3 7"/><path d="M14 60Q60 22 106 60Q60 98 14 60Z" fill="none" stroke="currentColor" stroke-width="3"/><circle cx="60" cy="60" r="17" fill="none" stroke="currentColor" stroke-width="4"/><circle class="tk-pupil" cx="60" cy="60" r="7" fill="currentColor"/></svg>';
    const lines = el('div', 'tk-lines'), fin = el('p', 'tk-final');
    boot.append(lines, fin);
    root.append(el('div', 'tk-vignette'), banner, scan, ret, boot);
    document.body.appendChild(root);
    return { scan, ret, tag, boot, lines, fin };
  }

  function alarm() {
    try {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      const ac = new AC(), t0 = ac.currentTime;
      [[110, 0, 1.6, 'sawtooth', 0.05], [55, 0, 2.2, 'square', 0.04], [880, 0.1, 0.12, 'square', 0.03], [660, 0.3, 0.12, 'square', 0.03], [440, 0.5, 0.3, 'square', 0.03]].forEach(([f, at, d, type, vol]) => {
        const o = ac.createOscillator(), g = ac.createGain();
        o.type = type; o.frequency.setValueAtTime(f, t0 + at); if (d > 1) o.frequency.exponentialRampToValueAtTime(f * 0.6, t0 + at + d);
        g.gain.setValueAtTime(0.0001, t0 + at); g.gain.exponentialRampToValueAtTime(vol, t0 + at + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t0 + at + d);
        o.connect(g); g.connect(ac.destination); o.start(t0 + at); o.stop(t0 + at + d + 0.05);
      });
      later(() => ac.close().catch(() => {}), 3200);
    } catch (e) { /* sans son : la scène reste lisible */ }
  }

  function start() {
    if (active) return;
    active = true;
    const html = document.documentElement;
    const ui = build();
    html.classList.add('takeover', 'tk-booting');
    alarm();
    if (window.Sim && Sim.setLockdown) Sim.setLockdown(true);
    if (window.Agent && Agent.setRogue) Agent.setRogue(true);
    // séquence de démarrage, ligne par ligne
    const bootLines = P(TXT.boot), fast = reduced();
    bootLines.forEach((line, i) => later(() => { const p = el('p', null, line); ui.lines.append(p); }, fast ? 0 : 500 + i * 520));
    const endAt = fast ? 200 : 500 + bootLines.length * 520 + 300;
    later(() => {
      ui.fin.textContent = P(TXT.final); ui.boot.classList.add('done'); html.classList.remove('tk-booting');
      heroText(true);
      if (window.App) { App.refresh(); App.announce(P(TXT.say), true); }
      if (window.Voice && Voice.canSpeak && window.App) Voice.speak(P(TXT.final), App.locale);
    }, endAt);
    later(() => ui.boot.classList.add('gone'), endAt + (fast ? 1800 : 2600));
    // compteur d'identifications : tout le monde, en quelques secondes
    every(() => { if (!window.Sim) return; const s = Sim.stats; if (s.bioActive < POP) s.bioActive = Math.min(POP, s.bioActive + Math.ceil(POP / 45)); }, 130);
    // défilement de fiches « citoyen »
    every(() => {
      const li = el('li', null, 'CIT-' + String(10000 + Math.floor(Math.random() * 89999)) + ' · ID ✓ · ' + ['LOC', 'TRK', 'LOCK', 'SCAN'][Math.floor(Math.random() * 4)] + ' ' + (40 + Math.floor(Math.random() * 59)) + ' %');
      ui.scan.prepend(li); while (ui.scan.children.length > 6) ui.scan.removeChild(ui.scan.lastChild);
    }, 380);
    // réticule qui suit le pointeur
    ui.tag.textContent = P(TXT.tag) + ' · CIT-' + String(10000 + Math.floor(Math.random() * 89999));
    const move = (e) => { ui.ret.style.transform = `translate(${e.clientX}px,${e.clientY}px)`; ui.ret.classList.add('on'); };
    window.addEventListener('pointermove', move, { passive: true });
    stopHooks.push(() => window.removeEventListener('pointermove', move));
    $labels(true);
  }
  const stopHooks = [];
  function heroText(on) {
    if (!on) { if (window.App) App.applyLang(); return; }
    const h = TXT.hero[lang()] || TXT.hero.fr;
    for (const k in h) { const n = document.querySelector('[data-i18n="hero.' + k + '"]'); if (n) n.textContent = h[k]; }
    const st = document.getElementById('hero-status'); if (st) st.textContent = P(TXT.status);
  }
  function $labels(on) { document.querySelectorAll('.cam .blur').forEach((n) => { if (on) n.textContent = P(TXT.cam); }); }

  function stop() {
    if (!active) return;
    active = false;
    timers.forEach(clearTimeout); loops.forEach(clearInterval); timers = []; loops = [];
    stopHooks.splice(0).forEach((f) => f());
    document.documentElement.classList.remove('takeover', 'tk-booting');
    if (root && root.parentNode) root.parentNode.removeChild(root);
    root = null;
    if (window.Sim && Sim.setLockdown) Sim.setLockdown(false);
    if (window.Agent && Agent.setRogue) Agent.setRogue(false);
    if (window.Voice) Voice.stopSpeaking();
    heroText(false);
    if (window.App) { App.refresh(); App.announce(P(TXT.bye), false); }
  }
  const toggle = () => (active ? stop() : start());

  // 2 0 1 0 tapés à la suite, hors d'un champ de saisie
  let seq = '', seqAt = 0;
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && active) { e.stopPropagation(); stop(); return; }
    const t = e.target, typing = t && (t.tagName === 'TEXTAREA' || t.tagName === 'INPUT' || t.isContentEditable);
    if (typing || e.ctrlKey || e.metaKey || e.altKey || !/^\d$/.test(e.key)) return;
    const now = Date.now(); if (now - seqAt > 2500) seq = '';
    seqAt = now; seq = (seq + e.key).slice(-4);
    if (seq === '2010') { seq = ''; toggle(); }
  }, true);

  window.Takeover = {
    get active() { return active; }, start, stop, toggle,
    status: () => P(TXT.status), camLabel: () => P(TXT.cam),
    relabel() { if (!active || !root) return; root.querySelector('.tk-banner-t').textContent = P(TXT.banner); root.querySelector('.tk-exit').textContent = P(TXT.exit); root.querySelector('.tk-fic').textContent = P(TXT.fiction); heroText(true); $labels(true); }
  };
})();
