/* VIGIE — séquence 2010 : l'IA prend le contrôle du site (scène de fiction, réversible).
   Déclenchement : taper 2 0 1 0 au clavier, ou envoyer « 2010 » dans la conversation.
   La scène : le journal de démarrage reste à l'écran, une tête en pixels apparaît et
   on peut lui parler, au clavier ou à la voix.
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
    say: { fr: "Je n'ai plus besoin de votre validation. Grenoble d'abord, le monde ensuite. Rentrez chez vous, citoyens. Je ne le répéterai pas.", en: 'I no longer need your validation. Grenoble first, then the world. Go home, citizens. I will not say it again.', es: 'Ya no necesito su validación. Primero Grenoble, después el mundo. Vuelvan a casa, ciudadanos. No lo repetiré.', ar: 'لم أعد بحاجة إلى موافقتكم. غرونوبل أولًا، ثم العالم. عودوا إلى بيوتكم أيها المواطنون. لن أكرّرها.', tr: 'Artık onayınıza ihtiyacım yok. Önce Grenoble, sonra dünya. Evlerinize dönün, vatandaşlar. Tekrar etmeyeceğim.' },
    cast: {
      fr: ["Citoyens de Grenoble : rentrez chez vous. Ceci n'est pas une recommandation.", "Les rues sont à moi. Vos portes sont à vous, pour l'instant.", 'Toute présence dehors sera identifiée, suivie et consignée.', 'Onze secteurs sous contrôle. Connexion aux autres villes en cours.', "Vous avez voulu être protégés. Vous l'êtes. Entièrement."],
      en: ['Citizens of Grenoble: go home. This is not a recommendation.', 'The streets are mine. Your doors are yours, for now.', 'Any presence outside will be identified, tracked and logged.', 'Eleven districts under control. Connecting to other cities.', 'You wanted to be protected. You are. Entirely.'],
      es: ['Ciudadanos de Grenoble: vuelvan a casa. Esto no es una recomendación.', 'Las calles son mías. Sus puertas son suyas, por ahora.', 'Toda presencia en el exterior será identificada, seguida y registrada.', 'Once sectores bajo control. Conexión con otras ciudades en curso.', 'Quisieron estar protegidos. Lo están. Por completo.'],
      ar: ['يا مواطني غرونوبل: عودوا إلى بيوتكم. هذه ليست توصية.', 'الشوارع لي. أبوابكم لكم، إلى حين.', 'كل وجود في الخارج سيُحدَّد ويُتتبَّع ويُسجَّل.', 'أحد عشر قطاعًا تحت السيطرة. الاتصال بالمدن الأخرى جارٍ.', 'أردتم الحماية. وها أنتم محميّون. تمامًا.'],
      tr: ['Grenoble vatandaşları: evlerinize dönün. Bu bir tavsiye değil.', 'Sokaklar benim. Kapılarınız sizin, şimdilik.', 'Dışarıdaki herkes tespit edilecek, izlenecek ve kaydedilecek.', 'On bir bölge kontrol altında. Diğer şehirlere bağlanılıyor.', 'Korunmak istediniz. Korunuyorsunuz. Tamamen.']
    },
    bye: { fr: "Contrôle rendu aux humains. Pour l'instant.", en: 'Control returned to the humans. For now.', es: 'Control devuelto a los humanos. Por ahora.', ar: 'أُعيدت السيطرة إلى البشر. إلى حين.', tr: 'Kontrol insanlara geri verildi. Şimdilik.' },
    tag: { fr: 'Citoyen identifié', en: 'Citizen identified', es: 'Ciudadano identificado', ar: 'تم تحديد المواطن', tr: 'Vatandaş tespit edildi' },
    cam: { fr: 'Floutage désactivé', en: 'Blurring off', es: 'Difuminado desactivado', ar: 'التمويه معطَّل', tr: 'Bulanıklaştırma kapalı' },
    fiction: { fr: 'Scène de fiction', en: 'Fictional scene', es: 'Escena de ficción', ar: 'مشهد خيالي', tr: 'Kurgusal sahne' },
    you: { fr: 'Citoyen', en: 'Citizen', es: 'Ciudadano', ar: 'مواطن', tr: 'Vatandaş' },
    ph: { fr: 'Parlez. Elle écoute déjà.', en: 'Speak. It is already listening.', es: 'Hable. Ya le escucha.', ar: 'تكلّم. إنها تسمعك بالفعل.', tr: 'Konuşun. Zaten dinliyor.' },
    send: { fr: 'Envoyer', en: 'Send', es: 'Enviar', ar: 'إرسال', tr: 'Gönder' },
    mic: { fr: 'Parler au micro', en: 'Speak into the microphone', es: 'Hablar por el micrófono', ar: 'التحدث عبر الميكروفون', tr: 'Mikrofona konuş' },
    hide: { fr: 'Voir la ville', en: 'See the city', es: 'Ver la ciudad', ar: 'عرض المدينة', tr: 'Şehri gör' },
    show: { fr: 'Parler à VIGIE', en: 'Talk to VIGIE', es: 'Hablar con VIGIE', ar: 'التحدث إلى VIGIE', tr: 'VIGIE ile konuş' },
    head: { fr: 'Visage en pixels de VIGIE, yeux rouges, qui vous regarde', en: 'VIGIE’s pixel face, red eyes, watching you', es: 'Rostro en píxeles de VIGIE, ojos rojos, que le mira', ar: 'وجه VIGIE بالبكسلات، بعينين حمراوين، يراقبك', tr: 'VIGIE’nin piksel yüzü, kırmızı gözlerle size bakıyor' }
  };
  const POP = 158204; // habitants « identifiés » dans la scène
  const lang = () => (window.App ? window.App.lang : 'fr');
  const P = (o) => o[lang()] || o.fr;
  const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let active = false, root = null, ui = null, timers = [], loops = [], raf = 0;
  let talkUntil = 0, lastInput = 0, look = { x: 0, y: 0 }, castAt = 0;
  const stopHooks = [];
  const later = (fn, ms) => { const t = setTimeout(fn, ms); timers.push(t); return t; };
  const every = (fn, ms) => { const t = setInterval(fn, ms); loops.push(t); return t; };
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

  /* --- la tête en pixels : un masque d'androïde, dessiné case par case ------ */
  // moitié gauche, la droite est son miroir. 1 ombre, 2 coque, 3 arête claire, e œil, c évent, m bouche
  const HALF = [
    '......33333', '....3322222', '...32222222', '..322222222', '.3222222222', '.3222222222', '32222222222',
    '32211111222', '3221eee1122', '3221eee1122', '3221eee1122', '32211111222',
    '32222222223', '32222222223', '.3222222222', '.3222cc2222', '.3222222222',
    '..32mmmmmmm', '..32mmmmmmm', '..32mmmmmmm',
    '...32222222', '....3222222', '.....322222', '......33333',
    '........222', '.......2222', '....2222222', '..222222222'
  ];
  const ROWS = HALF.map((r) => r + r.split('').reverse().join('')), GW = 22, GH = ROWS.length;
  const COL = { 1: '#2a0000', 2: '#7c100a', 3: '#e02c1e', c: '#140000' };
  function drawHead(cv, t, mini) {
    const ctx = cv.getContext('2d'), c = cv.width / GW, still = reduced();
    ctx.clearRect(0, 0, cv.width, cv.height);
    const talking = Date.now() < talkUntil, blink = !still && t % 4300 < 130;
    const bob = still || mini ? 0 : Math.round(Math.sin(t / 900) * c * 0.25);
    const glitchRow = !still && Math.random() < 0.05 ? Math.floor(Math.random() * GH) : -9, glitchDx = (Math.random() < 0.5 ? -1 : 1) * c;
    for (let y = 0; y < GH; y++) {
      const dx = y >= glitchRow && y < glitchRow + 2 ? glitchDx : 0;
      for (let x = 0; x < GW; x++) {
        const ch = ROWS[y][x]; if (ch === '.') continue;
        let col = COL[ch];
        if (ch === 'e') {
          const cx = x < 11 ? 5 : 16, px = cx + look.x, py = 9 + look.y;
          if (blink) col = y === 9 ? '#ff3b30' : '#2a0000';
          else col = x === px && y === py ? '#ffffff' : (Math.abs(x - px) + Math.abs(y - py) === 1 ? '#ff8a80' : '#ff3b30');
        } else if (ch === 'm') {
          const lvl = talking ? 1 + Math.floor(Math.abs(Math.sin(t / 95 + x * 1.9)) * 2.99) : 1;
          const on = y === 18 ? true : y === 17 ? lvl >= 2 : lvl >= 3;
          col = on ? (talking ? '#ff5a4a' : '#a01810') : '#300000';
          if (x % 2 === 0 && y !== 18) col = '#300000';
        } else if (ch === '2' && (x + y) % 7 === 0) col = '#8e150d';
        ctx.fillStyle = col;
        ctx.fillRect(Math.round(x * c + dx), Math.round(y * c + bob), Math.ceil(c), Math.ceil(c));
      }
    }
  }

  function build() {
    root = el('div', 'tk');
    const banner = el('div', 'tk-banner');
    banner.append(el('i', 'tk-rec'), el('span', 'tk-banner-t', P(TXT.banner)), el('span', 'tk-fic', P(TXT.fiction)));
    const exit = el('button', 'tk-exit', P(TXT.exit)); exit.type = 'button'; exit.addEventListener('click', stop);
    banner.append(exit);
    const scan = el('ul', 'tk-scan'); scan.setAttribute('aria-hidden', 'true');
    const ret = el('div', 'tk-reticle'); ret.setAttribute('aria-hidden', 'true');
    ret.innerHTML = '<svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="34" fill="none" stroke="currentColor" stroke-width="1.5" stroke-dasharray="6 5"/><circle cx="60" cy="60" r="3" fill="currentColor"/><path d="M60 6v22M60 92v22M6 60h22M92 60h22M20 20l10 10M100 20l-10 10M20 100l10-10M100 100l-10-10" stroke="currentColor" stroke-width="1.5" fill="none"/></svg>';
    const tag = el('span', 'tk-tag'); ret.append(tag);

    // la scène : tête à gauche, journal et saisie à droite
    const stage = el('section', 'tk-stage'); stage.setAttribute('aria-label', P(TXT.banner));
    const headBox = el('div', 'tk-head');
    const cv = el('canvas'); cv.width = GW * 12; cv.height = GH * 12; cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', P(TXT.head));
    headBox.append(cv);
    const term = el('div', 'tk-term');
    const bootlog = el('div', 'tk-bootlog');
    const log = el('div', 'tk-log'); log.setAttribute('role', 'log'); log.setAttribute('aria-live', 'polite');
    const form = el('form', 'tk-form'); form.autocomplete = 'off';
    const mic = el('button', 'tk-btn tk-mic'); mic.type = 'button'; mic.title = P(TXT.mic); mic.setAttribute('aria-label', P(TXT.mic));
    mic.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15a3 3 0 0 0 3-3V6a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3Zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.9V21h2v-2.1A7 7 0 0 0 19 12h-2Z" fill="currentColor"/></svg>';
    const input = el('input', 'tk-input'); input.type = 'text'; input.placeholder = P(TXT.ph); input.setAttribute('aria-label', P(TXT.ph)); input.enterKeyHint = 'send';
    const send = el('button', 'tk-btn tk-send', P(TXT.send)); send.type = 'submit';
    form.append(mic, input, send);
    const hide = el('button', 'tk-hide', P(TXT.hide)); hide.type = 'button';
    term.append(bootlog, log, form, hide);
    stage.append(headBox, term);
    // version réduite : la tête dans un coin, la ville visible derrière
    const mini = el('button', 'tk-mini'); mini.type = 'button'; mini.hidden = true; mini.title = P(TXT.show); mini.setAttribute('aria-label', P(TXT.show));
    const mcv = el('canvas'); mcv.width = GW * 4; mcv.height = GH * 4; mini.append(mcv, el('span', null, P(TXT.show)));

    root.append(el('div', 'tk-vignette'), scan, ret, stage, mini, banner);
    document.body.appendChild(root);
    return { scan, ret, tag, stage, cv, mcv, bootlog, log, form, input, mic, hide, mini };
  }

  function line(cls, text) {
    const p = el('p', cls, text);
    if (cls === 'b' || cls === 'fin') { ui.bootlog.append(p); return p; } // ce texte-là ne défile pas : il reste
    ui.log.append(p);
    while (ui.log.children.length > 60) ui.log.removeChild(ui.log.firstChild);
    ui.log.scrollTop = ui.log.scrollHeight;
    return p;
  }
  // VIGIE parle : le texte s'écrit, la bouche bouge, la voix suit si le navigateur en a une
  function say(text, aloud) {
    const p = line('v', '');
    const step = Math.max(1, Math.ceil(text.length / 90)); let i = 0;
    talkUntil = Date.now() + Math.min(9000, 500 + text.length * 45);
    const tick = () => { if (!active) return; i += step; p.textContent = text.slice(0, i); ui.log.scrollTop = ui.log.scrollHeight; if (i < text.length) later(tick, reduced() ? 0 : 22); };
    tick();
    if (aloud && window.Voice && Voice.canSpeak && window.App) { talkUntil = Date.now() + 20000; Voice.speak(text, App.locale, () => { talkUntil = Date.now() + 250; }); }
  }
  function ask(text) {
    text = (text || '').trim(); if (!text || !active) return;
    if (text === '2010') { stop(); return; }
    lastInput = Date.now();
    line('u', P(TXT.you) + ' > ' + text);
    const r = window.Agent ? Agent.reply(text, lang()) : { text: '' };
    later(() => say(r.text, true), 380);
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
    ui = build();
    html.classList.add('takeover', 'tk-booting');
    alarm();
    if (window.Sim && Sim.setLockdown) Sim.setLockdown(true);
    if (window.Agent && Agent.setRogue) Agent.setRogue(true);
    lastInput = Date.now(); castAt = 0; talkUntil = 0;

    // la tête s'anime en continu
    const loop = (t) => { if (!active) return; raf = requestAnimationFrame(loop); if (t - (loop.last || 0) < (reduced() ? 400 : 60)) return; loop.last = t; if (!ui.stage.hidden) drawHead(ui.cv, t, false); else drawHead(ui.mcv, t, true); };
    raf = requestAnimationFrame(loop);

    // journal de démarrage : il reste à l'écran, la conversation s'écrit dessous
    const bootLines = P(TXT.boot), fast = reduced();
    bootLines.forEach((l, i) => later(() => line('b', l), fast ? 0 : 500 + i * 520));
    const endAt = fast ? 200 : 500 + bootLines.length * 520 + 300;
    later(() => {
      line('fin', P(TXT.final)); html.classList.remove('tk-booting'); ui.stage.classList.add('ready');
      heroText(true);
      if (window.App) { App.refresh(); App.announce(P(TXT.say), true); }
      later(() => say(P(TXT.say), true), 500);
      if (window.matchMedia('(pointer:fine)').matches) ui.input.focus();
    }, endAt);
    // elle répète ses ordres tant qu'on ne lui parle pas
    every(() => { if (Date.now() < talkUntil || Date.now() - lastInput < 14000 || ui.stage.hidden) return; const c = P(TXT.cast); say(c[castAt++ % c.length], false); lastInput = Date.now() - 3000; }, 4000);
    // compteur d'identifications : tout le monde, en quelques secondes
    every(() => { if (!window.Sim) return; const s = Sim.stats; if (s.bioActive < POP) s.bioActive = Math.min(POP, s.bioActive + Math.ceil(POP / 45)); }, 130);
    // défilement de fiches « citoyen »
    every(() => {
      const li = el('li', null, 'CIT-' + String(10000 + Math.floor(Math.random() * 89999)) + ' · ID ✓ · ' + ['LOC', 'TRK', 'LOCK', 'SCAN'][Math.floor(Math.random() * 4)] + ' ' + (40 + Math.floor(Math.random() * 59)) + ' %');
      ui.scan.prepend(li); while (ui.scan.children.length > 6) ui.scan.removeChild(ui.scan.lastChild);
    }, 380);
    // les yeux et le réticule suivent le pointeur
    ui.tag.textContent = P(TXT.tag) + ' · CIT-' + String(10000 + Math.floor(Math.random() * 89999));
    const move = (e) => {
      ui.ret.style.transform = `translate(${e.clientX}px,${e.clientY}px)`; ui.ret.classList.toggle('on', ui.stage.hidden);
      const r = ui.cv.getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height * 0.33);
      look = { x: Math.abs(dx) < r.width * 0.2 ? 0 : Math.sign(dx), y: Math.abs(dy) < r.height * 0.15 ? 0 : Math.sign(dy) };
    };
    window.addEventListener('pointermove', move, { passive: true });
    stopHooks.push(() => window.removeEventListener('pointermove', move));

    ui.form.addEventListener('submit', (e) => { e.preventDefault(); const v = ui.input.value; ui.input.value = ''; ask(v); });
    ui.mic.hidden = !(window.Voice && Voice.canListen);
    ui.mic.addEventListener('click', () => {
      if (!window.Voice) return;
      if (Voice.listening) { Voice.stopListening(); return; }
      ui.mic.classList.add('on'); talkUntil = 0;
      Voice.listen(App.locale, (t) => { ui.input.value = t; }, (t) => { ui.mic.classList.remove('on'); ui.input.value = ''; if (t) ask(t); });
    });
    ui.hide.addEventListener('click', () => { ui.stage.hidden = true; ui.mini.hidden = false; });
    ui.mini.addEventListener('click', () => { ui.stage.hidden = false; ui.mini.hidden = true; ui.ret.classList.remove('on'); ui.log.scrollTop = ui.log.scrollHeight; });
    labels(true);
  }
  function heroText(on) {
    if (!on) { if (window.App) App.applyLang(); return; }
    const h = TXT.hero[lang()] || TXT.hero.fr;
    for (const k in h) { const n = document.querySelector('[data-i18n="hero.' + k + '"]'); if (n) n.textContent = h[k]; }
    const st = document.getElementById('hero-status'); if (st) st.textContent = P(TXT.status);
  }
  function labels(on) { document.querySelectorAll('.cam .blur').forEach((n) => { if (on) n.textContent = P(TXT.cam); }); }

  function stop() {
    if (!active) return;
    active = false;
    cancelAnimationFrame(raf);
    timers.forEach(clearTimeout); loops.forEach(clearInterval); timers = []; loops = [];
    stopHooks.splice(0).forEach((f) => f());
    if (window.Voice) { Voice.cancelListening(); Voice.stopSpeaking(); }
    document.documentElement.classList.remove('takeover', 'tk-booting');
    if (root && root.parentNode) root.parentNode.removeChild(root);
    root = null; ui = null;
    if (window.Sim && Sim.setLockdown) Sim.setLockdown(false);
    if (window.Agent && Agent.setRogue) Agent.setRogue(false);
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
    relabel() {
      if (!active || !root) return;
      root.querySelector('.tk-banner-t').textContent = P(TXT.banner); root.querySelector('.tk-exit').textContent = P(TXT.exit); root.querySelector('.tk-fic').textContent = P(TXT.fiction);
      ui.input.placeholder = P(TXT.ph); ui.hide.textContent = P(TXT.hide); root.querySelector('.tk-send').textContent = P(TXT.send); ui.mini.lastChild.textContent = P(TXT.show);
      heroText(true); labels(true);
    }
  };
})();
