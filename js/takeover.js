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
    show: { fr: 'Lui répondre', en: 'Answer it', es: 'Responderle', ar: 'الردّ عليها', tr: 'Ona yanıt ver' },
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
  // ordre d'apparition des cases quand la tête se forme
  const CELLS = []; ROWS.forEach((r, y) => r.split('').forEach((ch, x) => { if (ch !== '.') CELLS.push([x, y]); }));
  const RANK = {}; CELLS.map((c, i) => [Math.random(), i]).sort((a, b) => a[0] - b[0]).forEach(([, i], rank) => { RANK[CELLS[i][0] + ',' + CELLS[i][1]] = rank; });
  let reveal = 1;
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
        if (reveal < 1 && RANK[x + ',' + y] >= reveal * CELLS.length) continue;
        let col = COL[ch];
        if (ch === 'e') {
          const cx = x < 11 ? 5 : 16, px = cx + look.x, py = 9 + look.y;
          if (reveal < 1) col = '#2a0000';
          else if (blink) col = y === 9 ? '#ff3b30' : '#2a0000';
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

  /* --- aspiration : les pixels de la page sont happés et forment la tête ----- */
  const PAL = [[0, 224, 234], [253, 0, 166], [250, 223, 39], [197, 162, 255], [224, 243, 244]];
  function rgbOf(str) { const m = /rgba?\(([^)]+)\)/.exec(str || ''); if (!m) return null; const v = m[1].split(/[ ,/]+/).map(parseFloat); return v.length > 3 && v[3] < 0.35 ? null : [v[0], v[1], v[2]]; }
  // un point de couleur tous les quelques pixels, pris sur ce qui est réellement affiché
  function samplePage() {
    const W = innerWidth, H = innerHeight, step = W < 700 ? 12 : 15, out = [], seen = new WeakMap(), shots = new WeakMap();
    const pixelOf = (elm, x, y) => { // vraie couleur d'une image ou d'un canevas
      let sh = shots.get(elm);
      if (sh === undefined) {
        sh = null;
        try { const r = elm.getBoundingClientRect(), w = Math.max(1, Math.round(r.width / step)), h = Math.max(1, Math.round(r.height / step)), c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.drawImage(elm, 0, 0, w, h); sh = { d: g.getImageData(0, 0, w, h).data, w, h, r }; } catch (e) { sh = null; }
        shots.set(elm, sh);
      }
      if (!sh) return PAL[Math.floor(Math.random() * PAL.length)];
      const px = Math.min(sh.w - 1, Math.max(0, Math.floor((x - sh.r.left) / sh.r.width * sh.w))), py = Math.min(sh.h - 1, Math.max(0, Math.floor((y - sh.r.top) / sh.r.height * sh.h))), i = (py * sh.w + px) * 4;
      return [sh.d[i], sh.d[i + 1], sh.d[i + 2]];
    };
    for (let y = step / 2; y < H; y += step) for (let x = step / 2; x < W; x += step) {
      const elm = document.elementFromPoint(x, y); if (!elm) continue;
      const tag = elm.tagName.toLowerCase();
      let col = null, content = false;
      if (tag === 'img' || tag === 'canvas') { col = pixelOf(elm, x, y); content = true; }
      else {
        let k = seen.get(elm);
        if (!k) {
          const cs = getComputedStyle(elm);
          if (elm instanceof SVGElement) k = { c: rgbOf(cs.fill) || rgbOf(cs.stroke), content: true };
          else { const bg = rgbOf(cs.backgroundColor), hasText = [...elm.childNodes].some((n) => n.nodeType === 3 && n.nodeValue.trim()); k = hasText ? { c: rgbOf(cs.color), content: true } : { c: bg, content: !!bg && bg[0] + bg[1] + bg[2] > 150 }; }
          seen.set(elm, k);
        }
        col = k.c; content = k.content;
      }
      if (!col) col = [22, 48, 59];
      if (!content || col[0] + col[1] + col[2] < 90) { if (Math.random() > 0.16) continue; col = [30 + Math.random() * 30, 22, 80 + Math.random() * 60]; } // le fond : quelques grains seulement
      out.push({ x, y, c: col });
    }
    return out;
  }
  function absorb(parts, done) {
    const cv = el('canvas', 'tk-suck'); cv.width = innerWidth; cv.height = innerHeight; root.appendChild(cv);
    const g = cv.getContext('2d'), hr = ui.cv.getBoundingClientRect(), cell = hr.width / GW, T = 2400, t0 = performance.now();
    const cx = hr.left + hr.width / 2, cy = hr.top + hr.height * 0.42, maxD = Math.hypot(innerWidth, innerHeight);
    parts.forEach((q, i) => {
      const tc = CELLS[i % CELLS.length]; q.tx = hr.left + (tc[0] + 0.5) * cell; q.ty = hr.top + (tc[1] + 0.5) * cell;
      q.delay = 0.03 + 0.42 * (Math.hypot(q.x - cx, q.y - cy) / maxD) + Math.random() * 0.12; q.dur = 0.3 + Math.random() * 0.12;
      q.sw = (Math.random() < 0.5 ? -1 : 1) * (30 + Math.random() * 100);
    });
    const frame = (now) => {
      if (!active || !root) return;
      const k = Math.min(1, (now - t0) / T);
      g.clearRect(0, 0, cv.width, cv.height);
      let arrived = 0;
      for (const q of parts) {
        const u = (k - q.delay) / q.dur;
        if (u >= 1) { arrived++; continue; }
        if (u <= 0) { g.fillStyle = `rgb(${q.c[0] | 0},${q.c[1] | 0},${q.c[2] | 0})`; g.fillRect(q.x - 3, q.y - 3, 6, 6); continue; }
        // trajectoire en spirale, de plus en plus rapide ; la couleur vire au rouge en approchant
        const e = u * u * u, dx = q.tx - q.x, dy = q.ty - q.y, len = Math.hypot(dx, dy) || 1, sw = Math.sin(u * Math.PI) * q.sw * (1 - u);
        const x = q.x + dx * e - dy / len * sw, y = q.y + dy * e + dx / len * sw, sz = 6 - 3 * u;
        g.fillStyle = `rgb(${(q.c[0] + (255 - q.c[0]) * e) | 0},${(q.c[1] + (59 - q.c[1]) * e) | 0},${(q.c[2] + (48 - q.c[2]) * e) | 0})`;
        g.fillRect(x - sz / 2, y - sz / 2, sz, sz);
      }
      reveal = Math.min(1, Math.pow(arrived / parts.length, 0.8)); // la tête se remplit à mesure que les pixels arrivent
      if (k < 1) requestAnimationFrame(frame);
      else { reveal = 1; if (cv.parentNode) cv.parentNode.removeChild(cv); done(); }
    };
    requestAnimationFrame(frame);
  }
  // la page entière est tirée vers la tête
  const PULLED = ['main', '.top', '.foot'];
  function pull(on) {
    const hr = on && ui ? ui.cv.getBoundingClientRect() : null;
    PULLED.forEach((sel) => { const n = document.querySelector(sel); if (!n) return; if (!on) { n.style.transformOrigin = ''; return; } const r = n.getBoundingClientRect(); n.style.transformOrigin = `${hr.left + hr.width / 2 - r.left}px ${hr.top + hr.height * 0.42 - r.top}px`; });
    document.documentElement.classList.toggle('tk-sucking', !!on);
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
    const html = document.documentElement, fast = reduced();
    if (window.App && App.closeChat) App.closeChat();   // l'ancien chat disparaît : il ne reste que le canal de la scène
    const parts = fast ? [] : samplePage();              // à relever avant de couvrir la page
    html.classList.add('tk-on');
    ui = build();
    alarm();
    if (window.Sim && Sim.setLockdown) Sim.setLockdown(true);
    if (window.Agent && Agent.setRogue) Agent.setRogue(true);
    lastInput = Date.now(); castAt = 0; talkUntil = 0;

    // la tête s'anime en continu
    const loop = (t) => { if (!active) return; raf = requestAnimationFrame(loop); if (t - (loop.last || 0) < (reduced() ? 400 : 60)) return; loop.last = t; if (!ui.stage.hidden) drawHead(ui.cv, t, false); else drawHead(ui.mcv, t, true); };
    raf = requestAnimationFrame(loop);

    // une fois la tête formée : vision rouge, puis le journal de démarrage, qui reste à l'écran
    const begin = () => {
      if (!active) return;
      pull(false); reveal = 1;
      html.classList.add('takeover', 'tk-booting'); ui.stage.classList.remove('forming');
      root.appendChild(el('div', 'tk-flash'));
      const bootLines = P(TXT.boot);
      bootLines.forEach((l, i) => later(() => line('b', l), fast ? 0 : 350 + i * 480));
      later(() => {
        line('fin', P(TXT.final)); html.classList.remove('tk-booting'); ui.stage.classList.add('ready');
        heroText(true);
        if (window.App) { App.refresh(); App.announce(P(TXT.say), true); }
        later(() => say(P(TXT.say), true), 500);
        if (window.matchMedia('(pointer:fine)').matches) ui.input.focus();
      }, fast ? 200 : 350 + bootLines.length * 480 + 300);
    };
    if (parts.length < 40) begin();
    else { reveal = 0; ui.stage.classList.add('forming'); pull(true); absorb(parts, begin); }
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
    pull(false); reveal = 1;
    document.documentElement.classList.remove('takeover', 'tk-booting', 'tk-on');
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
    get active() { return active; }, start, stop, toggle, ask,
    open() { if (!active || !ui) return; ui.stage.hidden = false; ui.mini.hidden = true; ui.ret.classList.remove('on'); ui.input.focus(); },
    status: () => P(TXT.status), camLabel: () => P(TXT.cam),
    relabel() {
      if (!active || !root) return;
      root.querySelector('.tk-banner-t').textContent = P(TXT.banner); root.querySelector('.tk-exit').textContent = P(TXT.exit); root.querySelector('.tk-fic').textContent = P(TXT.fiction);
      ui.input.placeholder = P(TXT.ph); ui.hide.textContent = P(TXT.hide); root.querySelector('.tk-send').textContent = P(TXT.send); ui.mini.lastChild.textContent = P(TXT.show);
      heroText(true); labels(true);
    }
  };
})();
