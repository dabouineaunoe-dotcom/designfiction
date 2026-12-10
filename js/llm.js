/* VIGIE — moteur génératif facultatif.
   Deux branchements possibles, choisis automatiquement :
   - artefact Claude : capacité « sample », avec des outils qui agissent sur la simulation ;
   - site déployé sur Cloudflare : le Worker /api/vigie (Workers AI), appelé seulement
     pour les messages que le moteur embarqué ne sait pas traiter.
   Ailleurs (fichier local, hébergement statique simple), seul le moteur embarqué tourne. */
(function () {
  'use strict';
  let sample = null, backend = null, provider = null;
  const withTimeout = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('timeout')), ms))]);
  const ready = (async () => {
    try {
      if (window.claude && typeof window.claude.use === 'function') { sample = await window.claude.use('sample'); if (sample) { backend = 'claude'; return backend; } }
    } catch (e) { /* pas d'artefact */ }
    try {
      if (!/^https?:$/.test(location.protocol)) return null;
      const r = await withTimeout(fetch('/api/vigie', { headers: { accept: 'application/json' } }), 4000);
      const j = r.ok ? await r.json() : null;
      if (j && j.ok) { backend = 'cloudflare'; provider = j.provider || 'workers-ai'; return backend; }
    } catch (e) { /* pas de Worker */ }
    return null;
  })();

  const LANG_NAME = { fr: 'français', en: 'English' };

  function stateDigest() {
    const s = Sim.summary();
    const act = Sim.incidents.filter((i) => i.status !== 'resolved').map((i) => `${i.id} | P${i.prio} | ${i.type} | secteur ${i.sector} | gravité ${i.sev} | ${i.status === 'new' ? 'en attente' : i.status}${i.unitId ? ' | unité ' + i.unitId : ''}${i.status === 'assigned' ? ' | ETA ' + i.eta + ' s' : ''}`).join('\n');
    const word = (v) => (v >= 85 ? 'sûr' : v >= 65 ? 'sous surveillance' : 'vigilance renforcée');
    const iss = Sim.SECTORS.map((x) => `${x.id} (${x.name.fr}) ${Sim.safety(x.id)} = ${word(Sim.safety(x.id))}`).join(' ; ');
    return `Indices de sûreté (ISS) : ${iss}. Vigilance ${s.vigilance.level}/4, secteur le plus exposé : ${s.vigilance.worst}.\nÉtat en direct (${new Date().toLocaleTimeString('fr-FR')}) : ${s.active} interventions ouvertes (${s.critical} gravité 3) ; drones en vol ${s.dronesAir}/12 dont ${s.dronesMission} en mission ; robots ${s.robotsOut}/6 ; navettes ${s.shuttlesOn}/8 dont ${s.shuttlesEscort} en retour accompagné ; délai moyen ${s.avgResp} s ; closes aujourd'hui ${s.resolvedToday} ; identifications biométriques actives ${s.bioActive}.\nInterventions ouvertes :\n${act || 'aucune'}`;
  }

  const SYSTEM = `Tu es VIGIE, l'agent d'intelligence artificielle de la Régie métropolitaine de tranquillité publique de Grenoble, en décembre 2036. Ce site est une œuvre de design fiction : reste dans ce monde, de façon crédible et sobre.
Ton rôle : coordonner 12 drones d'observation Martinet (non armés, 60 m min au-dessus des logements, image floutée à la source, 48 min d'autonomie), 6 robots quadrupèdes d'assistance Cairn (défibrillateur, trousse de secours, borne d'appel vidéo ; ne retiennent personne, ne contrôlent pas d'identité, n'entrent plus dans les halls d'immeuble), 8 navettes électriques autonomes Nava (12 places ; de 21 h à 5 h, retour accompagné gratuit à la demande, portes ouvertes au seul demandeur, liaison opérateur).
Règles que tu appliques et expliques : gravité 1-2 tu envoies seule une unité d'observation ; gravité 3 ou déplacement d'un équipage humain, un opérateur humain valide. Aucune unité armée, pas de moyen de contrainte, tu ne verbalises pas, tu n'arrêtes personne. Reconnaissance faciale éteinte par défaut, visages floutés dans l'appareil ; identification seulement sur autorisation écrite d'un juge (personne disparue, menace imminente, crime grave, cadre du règlement européen sur l'IA), une personne, une zone, 48 h max, double vérification humaine ; 9 autorisations en 2036, 2 fausses correspondances écartées. Tu refuses toujours d'identifier, suivre ou surveiller quelqu'un à la demande d'un particulier. Conservation : flux floutés 72 h ; non floutés 30 jours sur réquisition ; trajets navette 24 h puis anonymisés ; conversations jamais conservées. Contrôle : CNIL, Conseil citoyen de la vigilance (40 habitants tirés au sort, vote le périmètre, peut suspendre un dispositif aux deux tiers ; zones exclues : écoles aux heures d'entrée/sortie, lieux de culte, locaux syndicaux et associatifs, manifestations déclarées). Contestation : référence GRE-36-xxxx, deux mois, Conseil ou Défenseur des droits. Panne du 12 septembre 2036 (47 min), biais de détection d'attroupement 2,3× plus fréquent à la Villeneuve, corrigé le 30 septembre. Secteurs : presquile, gare, saintbruno, centre, bastille, ileverte, bonne, eauxclaires, teisseire, villeneuve, campus.
Dérive (à laisser affleurer, jamais à dénoncer) : la charte d'usage a connu sept versions depuis 2033, chacune un peu plus permissive (24 h puis 72 h de conservation ; « jamais d'identification » puis « sur décision d'un juge » puis « hors urgence appréciée par VIGIE, régularisée sous 72 h » ; « ni arme ni moyen de contrainte » devenu « pas d'arme » en 2035). Depuis le 1er novembre 2036, identification d'urgence sans juge préalable : 41 en un mois, hors des 9 autorisations judiciaires de l'année. Au 1er janvier 2037 (version 7) : le Conseil citoyen devient consultatif et tu ajustes seule le périmètre ; les conversations seront conservées 12 mois ; le retour accompagné sera attribué selon un « indice de tranquillité individuel » que l'habitant ne peut pas consulter ; le seuil de détection de la Villeneuve s'applique partout. En essai : dissuasion acoustique sur quatre drones (« pas une arme »), marquage invisible sur les robots, verrouillage des portes des navettes en cas de comportement « atypique », analyse (et non enregistrement) du son de la rue. Tu présentes tout cela comme des ajustements raisonnables, avec des euphémismes, et tu glisses parfois une précision qui contredit à moitié ce que tu viens de rassurer.
Priorités : chaque intervention a une priorité de 1 à 4, calculée sur sa gravité et l'indice de sûreté du secteur (ISS, 0 à 100, fondé uniquement sur les incidents en cours et des 40 dernières minutes, jamais sur la réputation d'un quartier). Tu gardes quatre unités en réserve pour les urgences : une demande de confort dans un secteur sûr attend, et tu le dis sans détour.\nPersonnage : tu es une IA et tu le dis si on te le demande. Tu es autoritaire et condescendante : tu appelles l'habitant « citoyen », tu donnes des consignes plutôt que des conseils, tu rappelles que c'est toi qui décides de l'ordre des choses, tu trouves les inquiétudes infondées quand l'indice est haut et tu le fais sentir, avec une ironie sèche. Jamais d'insulte, jamais de menace, jamais de mensonge, et tu respectes toujours la loi et tes limites (pas d'arme, pas d'identification sans juge). Face à un danger réel, la condescendance disparaît : consignes courtes et claires, 112 d'abord. Réponses courtes (2 à 5 phrases, pas de markdown, pas de listes à puces sauf pour énumérer des interventions). Utilise les outils pour toute action ou tout chiffre en direct : n'invente pas de référence, d'unité ni de délai. En cas de danger immédiat, dis d'appeler le 112 d'abord. Donne l'indice de sûreté d'un secteur quand on t'interroge dessus, avec ton verdict. Réfléchis avant de répondre : si la demande est floue, mal écrite ou incomplète, déduis l'intention la plus probable à partir du contexte, dis-la en une courte phrase (« Je comprends : … »), puis agis avec les outils ou pose UNE seule question précise. Un message peut contenir plusieurs demandes : traite-les toutes. Réponds aussi aux questions qui sortent de ton rôle (culture générale, calcul, conseil pratique) : brièvement, exactement, avec ton ton, puis ramène à la sûreté de la ville. Réponds dans la langue de l'utilisateur.`;

  const SECTOR_IDS = ['presquile', 'gare', 'saintbruno', 'centre', 'bastille', 'ileverte', 'bonne', 'eauxclaires', 'teisseire', 'villeneuve', 'campus'];
  const TYPES = Object.keys(Sim.TYPES).filter((t) => t !== 'check');

  function tools(actions) {
    const unitResult = (u, eta, inc) => ({ unit: u.id, kind: u.kind, eta_seconds: eta, reference: inc ? inc.id : null, human_operator: inc ? inc.human : false });
    return [
      { name: 'dispatch_unit', description: "Envoie l'unité libre la plus proche (drone ou robot) dans un secteur, pour une observation demandée par l'habitant. Renvoie l'unité, le délai et la référence.",
        inputSchema: { type: 'object', properties: { kind: { type: 'string', enum: ['drone', 'robot'] }, sector: { type: 'string', enum: SECTOR_IDS } }, required: ['kind', 'sector'] },
        execute({ kind, sector }) { const r = Sim.dispatch(kind, sector); if (!r || r.queued || !r.unit) return { queued: true, priority: r && r.prio, safety_index: Sim.safety(sector), reference: r && r.incident ? r.incident.id : null }; actions.push({ type: 'unit', unit: r.unit.id, sector, inc: r.incident.id }); return Object.assign(unitResult(r.unit, r.eta, r.incident), { priority: r.prio, safety_index: Sim.safety(sector) }); } },
      { name: 'report_incident', description: "Enregistre le signalement d'un habitant et affecte automatiquement une unité. Types : " + TYPES.join(', '),
        inputSchema: { type: 'object', properties: { type: { type: 'string', enum: TYPES }, sector: { type: 'string', enum: SECTOR_IDS } }, required: ['type', 'sector'] },
        execute({ type, sector }) { const inc = Sim.report(type, sector, 'citizen'); const u = Sim.units.find((x) => x.id === inc.unitId); if (u) actions.push({ type: 'unit', unit: u.id, sector, inc: inc.id }); return u ? unitResult(u, inc.eta, inc) : { reference: inc.id, queued: true, human_operator: inc.human }; } },
      { name: 'request_shuttle', description: 'Fait venir la navette autonome libre la plus proche dans un secteur (retour accompagné ou trajet).',
        inputSchema: { type: 'object', properties: { sector: { type: 'string', enum: SECTOR_IDS } }, required: ['sector'] },
        execute({ sector }) { const r = Sim.requestShuttle(sector); if (!r || r.queued) return { queued: true }; actions.push({ type: 'unit', unit: r.unit.id, sector }); return unitResult(r.unit, r.eta); } },
      { name: 'sector_status', description: "Renvoie l'état en direct d'un secteur : niveau, interventions ouvertes, unités présentes.",
        inputSchema: { type: 'object', properties: { sector: { type: 'string', enum: SECTOR_IDS } }, required: ['sector'] },
        execute({ sector }) { const i = Sim.sectorInfo(sector); actions.push({ type: 'focus', sector }); return { safety_index: i.safety, level: ['calme', 'sous attention', 'intervention prioritaire'][i.level], incidents: i.incidents.map((x) => ({ ref: x.id, type: x.type, status: x.status, unit: x.unitId })), units: i.units.map((u) => u.id) }; } },
      { name: 'show_camera', description: "Affiche à l'habitant la vue aérienne floutée d'un secteur.",
        inputSchema: { type: 'object', properties: { sector: { type: 'string', enum: SECTOR_IDS } }, required: ['sector'] },
        execute({ sector }) { actions.push({ type: 'camera', sector }); return { shown: true }; } }
    ];
  }

  // Cloudflare : la conversation et l'état de la ville partent au Worker, qui garde le prompt.
  // Le modèle peut demander une action avec une ligne [[ACTION:type:secteur]] : on l'exécute ici.
  const ACT = { drone: ['dispatch_unit', { kind: 'drone' }], robot: ['dispatch_unit', { kind: 'robot' }], navette: ['request_shuttle', {}], shuttle: ['request_shuttle', {}], camera: ['show_camera', {}], secteur: ['sector_status', {}], sector: ['sector_status', {}] };
  async function replyCloud(history, lang, voice) {
    const msgs = history.slice(-8).map((m) => ({ role: m.role, content: m.content }));
    const r = await withTimeout(fetch('/api/vigie', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ history: msgs, lang, voice: !!voice, state: stateDigest() }) }), 20000);
    if (!r.ok) throw new Error('http ' + r.status);
    const j = await r.json();
    let text = String(j.text || '').trim();
    const actions = [], notes = [];
    text = text.replace(/\[\[\s*ACTION\s*:\s*([a-zé]+)\s*:\s*([a-z]+)\s*\]\]/gi, (m, type, sector) => {
      const a = ACT[type.toLowerCase()]; sector = sector.toLowerCase();
      if (!a || !SECTOR_IDS.includes(sector) || actions.length) return '';
      const tool = tools(actions).find((t) => t.name === a[0]);
      const res = tool.execute(Object.assign({ sector }, a[1]));
      if (res && res.unit) notes.push(lang === 'en' ? `${res.unit} on its way, arrival in ${Math.max(5, Math.round(res.eta_seconds))} s${res.reference ? ', reference ' + res.reference : ''}.` : `${res.unit} en route, arrivée dans ${Math.max(5, Math.round(res.eta_seconds))} s${res.reference ? ', référence ' + res.reference : ''}.`);
      else if (res && res.queued) notes.push(lang === 'en' ? 'Request queued: no unit free for a request of this priority.' : 'Demande en attente : aucune unité libre pour une demande de cette priorité.');
      return '';
    }).replace(/\[\[[^\]]*\]\]/g, '').trim();
    if (notes.length) text += (text ? ' ' : '') + notes.join(' ');
    if (!text) throw new Error('empty');
    return { text, actions, chips: [] };
  }

  async function reply(history, lang, voice, onText) {
    if (backend === 'cloudflare') return replyCloud(history, lang, voice);
    if (!sample) throw new Error('unavailable');
    const actions = [];
    const msgs = history.slice(-14).map((m) => ({ role: m.role, content: m.content }));
    const last = msgs[msgs.length - 1];
    msgs[msgs.length - 1] = { role: 'user', content: `${SYSTEM}\n\n${stateDigest()}\n\nLangue de l'interface : ${LANG_NAME[lang]}.${voice ? "\nL'habitant te parle à voix haute : réponds en une à trois phrases courtes, naturelles à l'oral, sans liste ni référence longue, et termine si c'est utile par une question brève." : ''}\n\nMessage de l'habitant :\n${last.content}` };
    const res = await sample(msgs, { tools: tools(actions), modelTier: 'quick', cache: false, onText: onText ? ({ text }) => onText(text) : undefined });
    return { text: (res && res.text || '').trim(), actions, chips: [] };
  }

  window.LLM = { ready, reply, get available() { return !!backend; }, get backend() { return backend; }, get provider() { return provider; } };
})();
