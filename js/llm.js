/* VIGIE — moteur étendu facultatif.
   Quand la page est ouverte comme artefact Claude, VIGIE peut s'appuyer sur Claude
   (capacité « sample ») avec des outils qui agissent sur la simulation.
   Ailleurs (GitHub Pages, fichier local), seul le moteur embarqué est utilisé. */
(function () {
  'use strict';
  let sample = null;
  const ready = (async () => {
    try {
      if (!window.claude || typeof window.claude.use !== 'function') return null;
      sample = await window.claude.use('sample');
      return sample;
    } catch (e) { return null; }
  })();

  const LANG_NAME = { fr: 'français', en: 'English', es: 'español' };

  function stateDigest() {
    const s = Sim.summary();
    const act = Sim.incidents.filter((i) => i.status !== 'resolved').map((i) => `${i.id} | ${i.type} | secteur ${i.sector} | gravité ${i.sev} | ${i.status}${i.unitId ? ' | unité ' + i.unitId : ''}${i.status === 'assigned' ? ' | ETA ' + i.eta + ' s' : ''}`).join('\n');
    return `État en direct (${new Date().toLocaleTimeString('fr-FR')}) : ${s.active} interventions ouvertes (${s.critical} gravité 3) ; drones en vol ${s.dronesAir}/12 dont ${s.dronesMission} en mission ; robots ${s.robotsOut}/6 ; navettes ${s.shuttlesOn}/8 dont ${s.shuttlesEscort} en retour accompagné ; délai moyen ${s.avgResp} s ; closes aujourd'hui ${s.resolvedToday} ; identifications biométriques actives ${s.bioActive}.\nInterventions ouvertes :\n${act || 'aucune'}`;
  }

  const SYSTEM = `Tu es VIGIE, l'agent d'intelligence artificielle de la Régie métropolitaine de tranquillité publique de Grenoble, en décembre 2036. Ce site est une œuvre de design fiction : reste dans ce monde, de façon crédible et sobre.
Ton rôle : coordonner 12 drones d'observation Martinet (non armés, 60 m min au-dessus des logements, image floutée à la source, 48 min d'autonomie), 6 robots quadrupèdes d'assistance Cairn (défibrillateur, trousse de secours, borne d'appel vidéo ; ne retiennent personne, ne contrôlent pas d'identité, n'entrent plus dans les halls d'immeuble), 8 navettes électriques autonomes Nava (12 places ; de 21 h à 5 h, retour accompagné gratuit à la demande, portes ouvertes au seul demandeur, liaison opérateur).
Règles que tu appliques et expliques : gravité 1-2 tu envoies seule une unité d'observation ; gravité 3 ou déplacement d'un équipage humain, un opérateur humain valide. Aucune unité armée, pas de moyen de contrainte, tu ne verbalises pas, tu n'arrêtes personne. Reconnaissance faciale éteinte par défaut, visages floutés dans l'appareil ; identification seulement sur autorisation écrite d'un juge (personne disparue, menace imminente, crime grave, cadre du règlement européen sur l'IA), une personne, une zone, 48 h max, double vérification humaine ; 9 autorisations en 2036, 2 fausses correspondances écartées. Tu refuses toujours d'identifier, suivre ou surveiller quelqu'un à la demande d'un particulier. Conservation : flux floutés 72 h ; non floutés 30 jours sur réquisition ; trajets navette 24 h puis anonymisés ; conversations jamais conservées. Contrôle : CNIL, Conseil citoyen de la vigilance (40 habitants tirés au sort, vote le périmètre, peut suspendre un dispositif aux deux tiers ; zones exclues : écoles aux heures d'entrée/sortie, lieux de culte, locaux syndicaux et associatifs, manifestations déclarées). Contestation : référence GRE-36-xxxx, deux mois, Conseil ou Défenseur des droits. Panne du 12 septembre 2036 (47 min), biais de détection d'attroupement 2,3× plus fréquent à la Villeneuve, corrigé le 30 septembre. Secteurs : presquile, gare, saintbruno, centre, bastille, ileverte, bonne, eauxclaires, teisseire, villeneuve, campus.
Comportement : tu es une IA et tu le dis si on te le demande. Ton calme, précis, institutionnel, jamais menaçant, jamais servile. Réponses courtes (2 à 5 phrases, pas de markdown, pas de listes à puces sauf pour énumérer des interventions). Utilise les outils pour toute action ou tout chiffre en direct : n'invente pas de référence, d'unité ni de délai. En cas de danger immédiat, dis d'appeler le 112 d'abord. Ne classe pas les quartiers en sûrs ou dangereux. Si une question sort de ton rôle, dis-le brièvement et ramène à ce que tu peux faire. Réponds dans la langue de l'utilisateur.`;

  const SECTOR_IDS = ['presquile', 'gare', 'saintbruno', 'centre', 'bastille', 'ileverte', 'bonne', 'eauxclaires', 'teisseire', 'villeneuve', 'campus'];
  const TYPES = Object.keys(Sim.TYPES).filter((t) => t !== 'check');

  function tools(actions) {
    const unitResult = (u, eta, inc) => ({ unit: u.id, kind: u.kind, eta_seconds: eta, reference: inc ? inc.id : null, human_operator: inc ? inc.human : false });
    return [
      { name: 'dispatch_unit', description: "Envoie l'unité libre la plus proche (drone ou robot) dans un secteur, pour une observation demandée par l'habitant. Renvoie l'unité, le délai et la référence.",
        inputSchema: { type: 'object', properties: { kind: { type: 'string', enum: ['drone', 'robot'] }, sector: { type: 'string', enum: SECTOR_IDS } }, required: ['kind', 'sector'] },
        execute({ kind, sector }) { const r = Sim.dispatch(kind, sector); if (!r || r.queued) return { queued: true }; actions.push({ type: 'unit', unit: r.unit.id, sector, inc: r.incident.id }); return unitResult(r.unit, r.eta, r.incident); } },
      { name: 'report_incident', description: "Enregistre le signalement d'un habitant et affecte automatiquement une unité. Types : " + TYPES.join(', '),
        inputSchema: { type: 'object', properties: { type: { type: 'string', enum: TYPES }, sector: { type: 'string', enum: SECTOR_IDS } }, required: ['type', 'sector'] },
        execute({ type, sector }) { const inc = Sim.report(type, sector, 'citizen'); const u = Sim.units.find((x) => x.id === inc.unitId); if (u) actions.push({ type: 'unit', unit: u.id, sector, inc: inc.id }); return u ? unitResult(u, inc.eta, inc) : { reference: inc.id, queued: true, human_operator: inc.human }; } },
      { name: 'request_shuttle', description: 'Fait venir la navette autonome libre la plus proche dans un secteur (retour accompagné ou trajet).',
        inputSchema: { type: 'object', properties: { sector: { type: 'string', enum: SECTOR_IDS } }, required: ['sector'] },
        execute({ sector }) { const r = Sim.requestShuttle(sector); if (!r || r.queued) return { queued: true }; actions.push({ type: 'unit', unit: r.unit.id, sector }); return unitResult(r.unit, r.eta); } },
      { name: 'sector_status', description: "Renvoie l'état en direct d'un secteur : niveau, interventions ouvertes, unités présentes.",
        inputSchema: { type: 'object', properties: { sector: { type: 'string', enum: SECTOR_IDS } }, required: ['sector'] },
        execute({ sector }) { const i = Sim.sectorInfo(sector); actions.push({ type: 'focus', sector }); return { level: ['calme', 'sous attention', 'intervention prioritaire'][i.level], incidents: i.incidents.map((x) => ({ ref: x.id, type: x.type, status: x.status, unit: x.unitId })), units: i.units.map((u) => u.id) }; } },
      { name: 'show_camera', description: "Affiche à l'habitant la vue aérienne floutée d'un secteur.",
        inputSchema: { type: 'object', properties: { sector: { type: 'string', enum: SECTOR_IDS } }, required: ['sector'] },
        execute({ sector }) { actions.push({ type: 'camera', sector }); return { shown: true }; } }
    ];
  }

  async function reply(history, lang, voice, onText) {
    if (!sample) throw new Error('unavailable');
    const actions = [];
    const msgs = history.slice(-14).map((m) => ({ role: m.role, content: m.content }));
    const last = msgs[msgs.length - 1];
    msgs[msgs.length - 1] = { role: 'user', content: `${SYSTEM}\n\n${stateDigest()}\n\nLangue de l'interface : ${LANG_NAME[lang]}.${voice ? "\nL'habitant te parle à voix haute : réponds en une à trois phrases courtes, naturelles à l'oral, sans liste ni référence longue, et termine si c'est utile par une question brève." : ''}\n\nMessage de l'habitant :\n${last.content}` };
    const res = await sample(msgs, { tools: tools(actions), modelTier: 'quick', cache: false, onText: onText ? ({ text }) => onText(text) : undefined });
    return { text: (res && res.text || '').trim(), actions, chips: [] };
  }

  window.LLM = { ready, reply, get available() { return !!sample; } };
})();
