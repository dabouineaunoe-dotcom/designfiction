/* VIGIE — voix : reconnaissance (Web Speech API ou dictée Claude) et synthèse vocale. */
(function () {
  'use strict';
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  let dict = null, tts = null;
  (async () => {
    try {
      if (window.claude && typeof window.claude.use === 'function') {
        const [d, t] = await Promise.all([window.claude.use('dictation').catch(() => null), window.claude.use('tts').catch(() => null)]);
        dict = d; tts = t;
        if (dict) dict.onPartial(({ text }) => { clearTimeout(cur.timer); cur.onPartial && cur.onPartial((cur.final + ' ' + text).trim()); });
        // fin de phrase : on s'arrête après un court silence
        if (dict) dict.onFinal(({ text }) => { cur.final += (cur.final ? ' ' : '') + text; cur.onPartial && cur.onPartial(cur.final); clearTimeout(cur.timer); cur.timer = setTimeout(() => cur.active && dict.stop().catch(() => {}), 1300); });
        if (dict) dict.onState(({ state }) => { if (state === 'idle' && cur.active) finish(); });
        window.dispatchEvent(new Event('voice-ready'));
      }
    } catch (e) { /* sans capacité : on garde le navigateur */ }
  })();

  const cur = { active: false, final: '', onPartial: null, onEnd: null, rec: null, timer: 0 };
  function finish(err) {
    if (!cur.active) return;
    cur.active = false; clearTimeout(cur.timer);
    const text = cur.final.trim(); const cb = cur.onEnd;
    cur.onEnd = null; cur.rec = null;
    cb && cb(text, err);
  }

  // Doit être appelé directement depuis un clic.
  function listen(locale, onPartial, onEnd) {
    stopSpeaking();
    cur.final = ''; cur.onPartial = onPartial; cur.onEnd = onEnd; cur.active = true;
    if (dict) {
      dict.start().catch((e) => { cur.active = false; onEnd('', e && e.code === 'not_granted' ? 'denied' : 'error'); });
      return true;
    }
    if (!SR) { cur.active = false; onEnd('', 'unsupported'); return false; }
    const rec = new SR();
    rec.lang = locale; rec.interimResults = true; rec.continuous = false; rec.maxAlternatives = 1;
    rec.onresult = (e) => {
      let interim = '', fin = '';
      for (let i = 0; i < e.results.length; i++) { const r = e.results[i]; if (r.isFinal) fin += r[0].transcript; else interim += r[0].transcript; }
      cur.final = fin; onPartial && onPartial((fin + ' ' + interim).trim());
    };
    rec.onerror = (e) => { const map = { 'not-allowed': 'denied', 'service-not-allowed': 'denied', 'no-speech': 'silence', 'aborted': 'aborted' }; cur.err = map[e.error] || 'error'; };
    rec.onend = () => { const err = cur.err; cur.err = null; finish(cur.final.trim() ? null : err); };
    cur.rec = rec;
    try { rec.start(); } catch (e) { cur.active = false; onEnd('', 'error'); return false; }
    return true;
  }
  function stopListening() {
    if (!cur.active) return;
    if (dict) dict.stop().catch(() => {}); else if (cur.rec) try { cur.rec.stop(); } catch (e) { /* déjà arrêté */ }
  }

  // --- synthèse ----------------------------------------------------------
  let speaking = false, utter = null;
  const synth = window.speechSynthesis;
  function voiceFor(locale) {
    if (!synth) return null;
    const vs = synth.getVoices(); const base = locale.slice(0, 2);
    const pref = vs.filter((v) => v.lang.replace('_', '-').toLowerCase().startsWith(base));
    return pref.find((v) => /google|natural|neural|premium|enhanced|amélie|thomas|audrey|daniel|serena|monica|paulina|jorge/i.test(v.name) && v.lang.replace('_', '-') === locale) || pref.find((v) => v.lang.replace('_', '-') === locale) || pref[0] || null;
  }
  if (synth) { synth.getVoices(); synth.onvoiceschanged = () => synth.getVoices(); }

  function clean(t) { return t.replace(/·/g, '').replace(/GRE-36-0*(\d+)/g, (m, n) => m.replace(/-/g, ' ')).replace(/\bM-(\d+)/g, 'M $1').replace(/\bC-(\d+)/g, 'C $1').replace(/\bN-(\d+)/g, 'N $1').replace(/\n+/g, '. '); }

  function speak(text, locale, onEnd) {
    stopSpeaking();
    const t = clean(text);
    if (tts) {
      speaking = true;
      tts.speak(t.slice(0, 2000), { language: locale.slice(0, 2) === 'en' ? 'en' : locale }).then(() => { speaking = false; onEnd && onEnd(); }).catch(() => { speaking = false; browserSpeak(t, locale, onEnd); });
      return true;
    }
    return browserSpeak(t, locale, onEnd);
  }
  function browserSpeak(t, locale, onEnd) {
    if (!synth) { onEnd && onEnd(); return false; }
    // découpe en phrases : évite la coupure des longues lectures sur Chrome
    const parts = t.match(/[^.!?;]+[.!?;]?/g) || [t];
    const v = voiceFor(locale);
    speaking = true;
    parts.forEach((p, i) => {
      const u = new SpeechSynthesisUtterance(p.trim());
      u.lang = locale; if (v) u.voice = v; u.rate = 1.02; u.pitch = 1;
      if (i === parts.length - 1) { u.onend = () => { if (utter === u) { speaking = false; onEnd && onEnd(); } }; u.onerror = u.onend; utter = u; }
      synth.speak(u);
    });
    return true;
  }
  function stopSpeaking() {
    utter = null;
    if (tts && speaking) try { tts.stop(); } catch (e) { /* rien */ }
    if (synth) synth.cancel();
    speaking = false;
  }

  window.Voice = {
    listen, stopListening, speak, stopSpeaking,
    get canListen() { return !!(dict || SR); },
    get usesDictation() { return !!dict; },
    get canSpeak() { return !!(tts || synth); },
    get listening() { return cur.active; },
    get speaking() { return speaking; }
  };
})();
