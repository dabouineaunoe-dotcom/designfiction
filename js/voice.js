/* VIGIE — voix.
   Écoute : Web Speech API du navigateur (ou dictée de l'hôte quand la page est un artefact),
   avec une détection de fin de parole maison : on coupe après un vrai silence, pas à la
   première respiration, et jamais sans limite.
   Parole : synthèse du navigateur, avec garde-fou quand l'événement de fin ne vient pas. */
(function () {
  'use strict';
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const isAndroid = /Android/i.test(navigator.userAgent);
  let dict = null, tts = null, nativeBlocked = false;

  const cur = { active: false, done: false, acc: '', sess: '', err: null, onPartial: null, onEnd: null, rec: null, locale: 'fr-FR', tSil: 0, tNo: 0, tMax: 0, tEnd: 0 };
  const text = () => (cur.acc + ' ' + cur.sess).replace(/\s+/g, ' ').trim();
  const useDict = () => !!dict && (!SR || nativeBlocked || inFrame);
  const inFrame = (() => { try { return window.self !== window.top; } catch (e) { return true; } })();

  (async () => {
    try {
      if (!window.claude || typeof window.claude.use !== 'function') return;
      const [d, t] = await Promise.all([window.claude.use('dictation').catch(() => null), window.claude.use('tts').catch(() => null)]);
      dict = d; tts = t;
      if (dict) {
        dict.onPartial(({ text: t2 }) => { if (!cur.active) return; cur.sess = t2 || ''; heard(); });
        dict.onFinal(({ text: t2 }) => { if (!cur.active) return; cur.acc = (cur.acc + ' ' + (t2 || '')).trim(); cur.sess = ''; heard(); });
        dict.onState(({ state }) => { if (state === 'idle' && cur.active) finish(text() ? null : cur.err || 'silence'); });
      }
      window.dispatchEvent(new Event('voice-ready'));
    } catch (e) { /* sans capacité : on garde le navigateur */ }
  })();

  // Mots sur lesquels une phrase ne se termine presque jamais : on attend plus longtemps.
  const HANGING = /(^|\s)(و|في|على|من|إلى|الى|مع|ثم|لكن|أو|ve|ama|veya|ile|için|çünkü|bir|şey|et|mais|donc|ou|car|euh|heu|ben|alors|parce que|puisque|que|qui|de|du|des|à|au|le|la|les|un|une|pour|avec|sur|dans|and|but|so|or|um|uh|because|that|the|a|an|to|of|for|with|in|on|at|y|pero|pues|eh|porque|que|el|los|las|una|para|con|en)$/i;
  function heard() {
    const t = text();
    cur.onPartial && cur.onPartial(t);
    clearTimeout(cur.tSil);
    if (!t) return;
    clearTimeout(cur.tNo);
    const words = t.split(' ').length;
    const wait = HANGING.test(t) || /,$/.test(t) ? 2400 : words <= 2 ? 1700 : 1150;
    cur.tSil = setTimeout(endpoint, wait);
  }
  // Fin de parole décidée : on arrête le micro puis on rend la main, même si le navigateur traîne.
  function endpoint(err) {
    if (!cur.active || cur.done) return;
    cur.done = true; cur.err = err || cur.err;
    stopBackend();
    cur.tEnd = setTimeout(() => finish(text() ? null : cur.err || 'silence'), 700);
  }
  function stopBackend() {
    if (cur.rec) { try { cur.rec.stop(); } catch (e) { /* déjà arrêté */ } }
    else if (dict) dict.stop().catch(() => {});
  }
  function finish(err) {
    if (!cur.active) return;
    cur.active = false;
    [cur.tSil, cur.tNo, cur.tMax, cur.tEnd].forEach(clearTimeout);
    const t = text(), cb = cur.onEnd;
    if (cur.rec) { cur.rec.onresult = cur.rec.onend = cur.rec.onerror = null; try { cur.rec.abort(); } catch (e) { /* rien */ } }
    cur.rec = null; cur.onEnd = null; cur.onPartial = null;
    cb && cb(t, t ? null : err);
  }

  function startRec() {
    const rec = new SR();
    rec.lang = cur.locale; rec.interimResults = true; rec.maxAlternatives = 1;
    rec.continuous = !isAndroid; // sur Android, le mode continu répète les phrases : on enchaîne des sessions courtes
    rec.onresult = (e) => {
      let s = '';
      for (let i = 0; i < e.results.length; i++) s += e.results[i][0].transcript + ' ';
      s = s.replace(/\s+/g, ' ').trim();
      if (s !== cur.sess) { cur.sess = s; heard(); }
    };
    rec.onerror = (e) => { cur.err = { 'not-allowed': 'denied', 'service-not-allowed': 'denied', 'audio-capture': 'denied', 'no-speech': 'silence', aborted: 'aborted', network: 'error' }[e.error] || 'error'; };
    rec.onend = () => {
      if (!cur.active) return;
      if (cur.err === 'denied') { nativeBlocked = true; return finish('denied'); }
      if (cur.done || cur.err === 'error') return finish(text() ? null : cur.err || 'silence');
      // le navigateur a coupé de lui-même (pause, délai interne) : on reprend sans perdre ce qui a été dit
      cur.acc = text(); cur.sess = ''; cur.err = null;
      try { startRec(); } catch (e2) { finish('error'); }
    };
    cur.rec = rec;
    rec.start();
  }

  // À appeler directement depuis un clic. onEnd(texte, erreur) est toujours appelé une fois.
  function listen(locale, onPartial, onEnd) {
    stopSpeaking();
    if (cur.active) finish('aborted');
    Object.assign(cur, { active: true, done: false, acc: '', sess: '', err: null, onPartial, onEnd, rec: null, locale });
    cur.tNo = setTimeout(() => { if (!text()) endpoint('silence'); }, 9000);   // personne ne parle
    cur.tMax = setTimeout(() => endpoint(), 45000);                             // garde-fou
    if (useDict()) {
      dict.start().catch((e) => { cur.err = e && e.code === 'not_granted' ? 'denied' : 'error'; finish(cur.err); });
      return true;
    }
    if (!SR) { finish('unsupported'); return false; }
    try { startRec(); } catch (e) { finish('error'); return false; }
    return true;
  }
  function stopListening() { if (cur.active) endpoint(); }          // l'utilisateur valide ce qu'il a dit
  function cancelListening() { if (!cur.active) return; cur.onEnd = null; cur.done = true; stopBackend(); finish('aborted'); }

  // --- signaux sonores : « à vous » / « reçu » -----------------------------
  let actx = null;
  function tone(freq, at, dur) {
    const o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime + at;
    o.type = 'sine'; o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.07, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(actx.destination); o.start(t); o.stop(t + dur + 0.03);
  }
  function cue(kind) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      actx = actx || new AC(); if (actx.state === 'suspended') actx.resume();
      if (kind === 'listen') { tone(740, 0, 0.07); tone(1110, 0.08, 0.09); } else { tone(990, 0, 0.06); tone(660, 0.07, 0.1); }
    } catch (e) { /* pas de son : sans gravité */ }
  }

  // --- synthèse ----------------------------------------------------------
  const synth = window.speechSynthesis;
  let job = null; // lecture en cours
  function voiceFor(locale) {
    if (!synth) return null;
    const vs = synth.getVoices(), base = locale.slice(0, 2).toLowerCase();
    const same = vs.filter((v) => v.lang.replace('_', '-').toLowerCase().startsWith(base));
    const rank = (v) => (/natural|neural|premium|enhanced|siri/i.test(v.name) ? 4 : 0) + (/google|microsoft/i.test(v.name) ? 2 : 0) + (v.lang.replace('_', '-') === locale ? 1 : 0) + (v.localService ? 0.5 : 0);
    return same.sort((a, b) => rank(b) - rank(a))[0] || null;
  }
  if (synth) { synth.getVoices(); if ('onvoiceschanged' in synth) synth.onvoiceschanged = () => synth.getVoices(); }

  const UNITS = { fr: ['minutes', 'secondes'], en: ['minutes', 'seconds'], es: ['minutos', 'segundos'] };
  const sayUnits = (t, locale) => {
    const l = locale.slice(0, 2);
    if (l === 'ar') return t.replace(/(\d+)\s+د(?=\s|$|[.,،])/g, '$1 دقيقة').replace(/(\d+)\s+ث(?=\s|$|[.,،])/g, '$1 ثانية');
    if (l === 'tr') return t.replace(/(\d+)\s+dk\b/g, '$1 dakika').replace(/(\d+)\s+sn\b/g, '$1 saniye');
    const u = UNITS[l] || UNITS.fr; return t.replace(/(\d)\s*min\b/g, '$1 ' + u[0]).replace(/(\d)\s*s\b(?!['’])/g, '$1 ' + u[1]);
  };
  const clean = (t) => t.replace(/[·>]/g, ' ').replace(/GRE-36-(\d+)/g, 'GRE 36 $1').replace(/\b([MCN])-0?(\d+)/g, '$1 $2').replace(/«|»|“|”/g, '').replace(/\n+/g, '. ').replace(/\s+/g, ' ').trim();

  function speak(textIn, locale, onEnd) {
    stopSpeaking();
    const t = sayUnits(clean(textIn), locale), me = { ended: false, iv: 0 };
    job = me;
    const end = () => { if (me.ended) return; me.ended = true; clearInterval(me.iv); if (job === me) job = null; onEnd && onEnd(); };
    me.cancel = () => { me.ended = true; clearInterval(me.iv); };
    if (tts && (Voice.preferHostVoice || !synth)) {
      me.host = true;
      tts.speak(t.slice(0, 2000), { language: locale.slice(0, 2) === 'en' ? 'en' : locale }).then(end).catch(() => { if (!me.ended && synth) browserSpeak(t, locale, me, end); else end(); });
      return true;
    }
    if (!synth) { setTimeout(end, 0); return false; }
    browserSpeak(t, locale, me, end);
    return true;
  }
  function browserSpeak(t, locale, me, end) {
    const parts = t.match(/[^.!?;:]+[.!?;:]*/g) || [t]; // phrases courtes : évite les coupures de Chrome sur les longues lectures
    const v = voiceFor(locale);
    synth.cancel();
    parts.map((p) => p.trim()).filter(Boolean).forEach((p, i, arr) => {
      const u = new SpeechSynthesisUtterance(p);
      u.lang = locale; if (v) u.voice = v; u.rate = 1.06; u.pitch = 1;
      if (i === arr.length - 1) { u.onend = end; u.onerror = end; }
      synth.speak(u);
    });
    // garde-fou : certains navigateurs n'envoient jamais « onend »
    let started = false, quiet = 0;
    const limit = Date.now() + 4000 + t.length * 110;
    me.iv = setInterval(() => {
      if (me.ended) return clearInterval(me.iv);
      if (synth.speaking || synth.pending) { started = true; quiet = 0; if (synth.paused) synth.resume(); }
      else if (++quiet >= (started ? 2 : 10)) end();
      if (Date.now() > limit) { synth.cancel(); end(); }
    }, 200);
  }
  function stopSpeaking() {
    if (job) { const j = job; job = null; j.cancel(); if (j.host && tts) { try { tts.stop(); } catch (e) { /* rien */ } } }
    if (synth) synth.cancel();
  }

  const Voice = window.Voice = {
    listen, stopListening, cancelListening, speak, stopSpeaking, cue,
    preferHostVoice: false,
    get canListen() { return !!(dict || SR); },
    get canSpeak() { return !!(tts || synth); },
    get usesDictation() { return useDict(); },
    get listening() { return cur.active; },
    get speaking() { return !!job; }
  };
})();
