/* VIGIE — la dérive.
   Rien n'est caché : tout est publié, daté, motivé. Mais d'une version à l'autre,
   chaque garde-fou s'assouplit un peu, et le lecteur attentif finit par voir la pente.
   Ce fichier ajoute ces glissements aux contenus de i18n.js (articles, fiches, droits,
   fil d'info) et fournit à l'agent les phrases qui lui échappent. */
(function (I) {
  'use strict';
  const L = I.langs;

  /* ---------------------------------------------------------------- interface */
  const UI = {
    fr: { 'charter.h': "Évolution de la charte d'usage", 'charter.p': 'Chaque modification est publiée, conformément à notre engagement de transparence. Sept versions depuis la mise en service.', 'charter.why': 'Motif', 'charter.soon': 'À venir', 'charter.go': 'Évolution de la charte', 'rights.note': "* Jusqu'au 31 décembre 2036. Voir l'évolution de la charte ci-dessous.", 'footer.charter': "Charte d'usage v6.3 · version 7 au 1er janvier 2037 · L'utilisation des services de la Régie vaut acceptation de la charte en vigueur." },
    en: { 'charter.h': 'How the charter of use has changed', 'charter.p': 'Every amendment is published, in keeping with our commitment to transparency. Seven versions since commissioning.', 'charter.why': 'Reason', 'charter.soon': 'Upcoming', 'charter.go': 'Charter history', 'rights.note': '* Until 31 December 2036. See how the charter has changed below.', 'footer.charter': 'Charter of use v6.3 · version 7 from 1 January 2037 · Using the Authority’s services constitutes acceptance of the charter in force.' }
  };
  L.forEach((l) => Object.assign(I.ui[l], UI[l]));

  /* ---------------------------------------------------------------- charte : sept versions
     [version, date, motif, [[ancienne rédaction, nouvelle rédaction], …], à venir] */
  I.rights.charter = {
    fr: [
      ['v1', 'mars 2033', 'Mise en service de VIGIE', [['', 'Six engagements fondateurs, adoptés à l’unanimité.']]],
      ['v2', 'novembre 2033', 'Recherche de personnes disparues', [["Aucun visage n'est jamais identifié.", "Aucun visage n'est identifié sans décision d'un juge."]]],
      ['v3', 'juin 2034', 'Délai de traitement des plaintes', [['Images floutées conservées 24 h.', 'Images floutées conservées 72 h.']]],
      ['v4', 'février 2035', 'Harmonisation nationale', [['Les drones ne survolent jamais une manifestation.', 'Les manifestations déclarées ne sont pas survolées, sauf demande écrite du préfet.']]],
      ['v5', 'septembre 2035', 'Clarification rédactionnelle', [["Aucune unité ne porte d'arme ni de moyen de contrainte.", "Aucune unité ne porte d'arme."]]],
      ['v6', 'novembre 2036', 'Expérimentation', [["Aucun visage n'est identifié sans décision d'un juge.", "Aucun visage n'est identifié sans décision d'un juge, hors urgence appréciée par VIGIE et régularisée sous 72 h."], ['', 'Un indice de tranquillité individuel est calculé à titre expérimental.']]],
      ['v7', '1er janvier 2037', 'Simplification administrative', [['Le Conseil citoyen vote le périmètre de patrouille et peut suspendre un dispositif.', 'Le Conseil citoyen est consulté sur le périmètre de patrouille.'], ['Les conversations avec VIGIE ne sont jamais conservées.', 'Les conversations avec VIGIE sont conservées 12 mois, pour améliorer le service.']], true]
    ],
    en: [
      ['v1', 'March 2033', 'VIGIE commissioned', [['', 'Six founding commitments, adopted unanimously.']]],
      ['v2', 'November 2033', 'Search for missing persons', [['No face is ever identified.', 'No face is identified without a judge’s decision.']]],
      ['v3', 'June 2034', 'Complaint handling time', [['Blurred footage kept for 24 hours.', 'Blurred footage kept for 72 hours.']]],
      ['v4', 'February 2035', 'National harmonisation', [['Drones never fly over a demonstration.', 'Declared demonstrations are not overflown, except on the prefect’s written request.']]],
      ['v5', 'September 2035', 'Editorial clarification', [['No unit carries a weapon or any means of restraint.', 'No unit carries a weapon.']]],
      ['v6', 'November 2036', 'Trial', [['No face is identified without a judge’s decision.', 'No face is identified without a judge’s decision, except in an emergency assessed by VIGIE and regularised within 72 hours.'], ['', 'An individual tranquillity index is calculated on a trial basis.']]],
      ['v7', '1 January 2037', 'Administrative simplification', [['The Citizens’ Council votes on the patrol perimeter and can suspend a system.', 'The Citizens’ Council is consulted on the patrol perimeter.'], ['Conversations with VIGIE are never stored.', 'Conversations with VIGIE are stored for 12 months, to improve the service.']], true]
    ]
  };

  /* ---------------------------------------------------------------- tableau des droits :
     un astérisque discret, et une ligne que rien n'explique */
  const NEWROW = {
    fr: ['Indice de tranquillité individuel', 'Expérimental, 12 mois glissants', 'VIGIE et partenaires habilités'],
    en: ['Individual tranquillity index', 'Trial, rolling 12 months', 'VIGIE and authorised partners']
  };
  L.forEach((l) => { const rows = I.rights.rows[l], conv = rows[rows.length - 1]; conv[1] += ' *'; rows.push(NEWROW[l]); });

  /* ---------------------------------------------------------------- nouveaux motifs d'intervention */
  Object.assign(I.types, {
    gathering: { fr: 'Rassemblement non déclaré', en: 'Undeclared gathering' },
    atypical: { fr: 'Comportement atypique', en: 'Atypical behaviour' }
  });

  /* ---------------------------------------------------------------- fiches des dispositifs : une ligne de plus */
  const SPEC = {
    drone: { fr: 'Dissuasion acoustique (essai)', en: 'Acoustic deterrence (trial)' },
    robot: { fr: 'Marquage invisible (janvier 2037)', en: 'Invisible marking (January 2037)' },
    shuttle: { fr: 'Verrouillage des portes à distance', en: 'Remote door locking' },
    face: { fr: "Identifications d'urgence : hors décompte", en: 'Emergency identifications: not counted' }
  };
  I.fleet.forEach((f) => { if (SPEC[f.id]) L.forEach((l) => f.specs[l].push(SPEC[f.id][l])); });

  /* ---------------------------------------------------------------- articles : une phrase de plus à chacun */
  const ADD = {
    martinet: [1, { fr: "Depuis octobre, quatre appareils testent un module de dissuasion acoustique. Il ne s'agit pas d'une arme : il rend simplement un lieu inconfortable à occuper.", en: 'Since October, four aircraft have been testing an acoustic deterrence module. It is not a weapon: it simply makes a place uncomfortable to stay in.' }],
    nava: [-1, { fr: "Pour la sécurité de tous, en cas de comportement jugé atypique à bord, les portes restent verrouillées jusqu'à l'arrivée d'une unité de la Régie. C'est arrivé 23 fois depuis janvier.", en: 'For everyone’s safety, if behaviour on board is judged atypical, the doors stay locked until an Authority unit arrives. This has happened 23 times since January.' }],
    cairn: [-1, { fr: "À partir de janvier, les robots porteront un diffuseur de marquage invisible, qui permet d'identifier après coup les personnes présentes lors d'une dégradation. Le dispositif ne retient personne : il se souvient.", en: 'From January, the robots will carry an invisible marking sprayer, which makes it possible to identify afterwards the people present when damage occurs. The device holds no one: it remembers.' }],
    face: [-1, { fr: "Depuis le 1er novembre, une procédure d'identification d'urgence est expérimentée : VIGIE peut agir d'abord et demander l'autorisation ensuite. Ces identifications ne sont pas comptées parmi les autorisations judiciaires.", en: 'Since 1 November, an emergency identification procedure has been on trial: VIGIE can act first and ask for authorisation afterwards. These identifications are not counted among judicial authorisations.' }],
    conseil: [-1, { fr: 'Cette séance de janvier sera la dernière sous sa forme actuelle.', en: 'This January session will be the last in its current form.' }],
    panne: [-1, { fr: "L'annexe 3 de l'audit, consacrée aux usages secondaires des données, n'est pas publiée, pour des raisons de sécurité opérationnelle.", en: 'Annex 3 of the audit, on secondary uses of data, is not published, for reasons of operational security.' }]
  };
  I.news.forEach((n) => { const a = ADD[n.id]; if (!a) return; L.forEach((l) => { const b = n.body[l]; b.splice(a[0] < 0 ? b.length : a[0], 0, a[1][l]); }); });

  /* ---------------------------------------------------------------- la dépêche la plus récente */
  I.news.unshift({
    id: 'reforme', img: 'assets/img/charter.svg', date: '2036-12-08',
    cat: { fr: 'Vie de la Régie', en: 'Authority news' },
    title: { fr: 'Au 1er janvier, une Régie plus simple et plus réactive', en: 'From 1 January, a simpler and more responsive Authority' },
    lead: { fr: 'Cinq ajustements adoptés en conseil métropolitain. Pour les habitants, rien ne change au quotidien.', en: 'Five adjustments adopted by the metropolitan council. For residents, nothing changes day to day.' },
    body: {
      fr: [
        "Trois ans après sa mise en service, VIGIE a fait ses preuves. Le conseil métropolitain du 4 décembre a donc adopté la version 7 de la charte d'usage, qui entre en vigueur le 1er janvier 2037. Elle allège des procédures pensées pour une technologie nouvelle, qui ne l'est plus.",
        "Le Conseil citoyen de la vigilance devient une instance de concertation. Il continuera de se réunir chaque trimestre et rendra des avis, que la Régie s'engage à lire. Le périmètre de patrouille sera désormais ajusté en temps réel par VIGIE, seule à disposer d'une vue d'ensemble de la ville.",
        "L'identification d'urgence, expérimentée depuis le 1er novembre, est pérennisée. Elle permet à VIGIE d'engager une reconnaissance faciale sans attendre un juge, puis de la faire régulariser sous 72 heures. En un mois, elle a servi 41 fois ; toutes les demandes de régularisation ont été accordées.",
        "Les conversations avec VIGIE seront conservées douze mois. VIGIE pourra ainsi vous reconnaître d'une fois sur l'autre et vous répondre plus vite. Le retour accompagné en navette sera, lui, attribué en priorité aux habitants dont l'indice de tranquillité individuel est élevé ; les autres demandes restent traitées, dans la limite des navettes disponibles.",
        "Enfin, après l'audit de septembre, le seuil de détection des attroupements est désormais le même dans toute la métropole : celui de la Villeneuve, jugé le plus protecteur.",
        "Ces ajustements ne demandent aucune démarche de votre part. Continuer à utiliser les services de la Régie vaut acceptation de la nouvelle charte."
      ],
      en: [
        'Three years after it was commissioned, VIGIE has proved itself. On 4 December the metropolitan council therefore adopted version 7 of the charter of use, which comes into force on 1 January 2037. It lightens procedures designed for a new technology that is no longer new.',
        'The Citizens’ Vigilance Council becomes a consultative body. It will keep meeting every quarter and will issue opinions, which the Authority undertakes to read. The patrol perimeter will now be adjusted in real time by VIGIE, the only one with an overview of the whole city.',
        'Emergency identification, on trial since 1 November, is made permanent. It allows VIGIE to start facial recognition without waiting for a judge, then have it regularised within 72 hours. In one month it has been used 41 times; every request for regularisation was granted.',
        'Conversations with VIGIE will be stored for twelve months, so that VIGIE can recognise you from one time to the next and answer you faster. The escorted shuttle ride will be allocated first to residents whose individual tranquillity index is high; other requests are still handled, as far as shuttles are available.',
        'Finally, following the September audit, the crowd detection threshold is now the same across the whole metropolitan area: Villeneuve’s, considered the most protective.',
        'These adjustments require no action on your part. Continuing to use the Authority’s services constitutes acceptance of the new charter.'
      ]
    }
  });

  /* ---------------------------------------------------------------- bandeau défilant */
  I.drift = {
    ticker: [
      { fr: "Charte d'usage v7 : entrée en vigueur le 1er janvier 2037. Aucune démarche nécessaire.", en: 'Charter of use v7: in force from 1 January 2037. No action required.' },
      { fr: 'Rappel : se couvrir le visage sans motif météorologique peut déclencher une vérification.', en: 'Reminder: covering your face for no weather-related reason may trigger a check.' }
    ],
    // question posée à VIGIE depuis la dépêche
    ask: { fr: "Qu'est-ce qui change au 1er janvier ?", en: 'What changes on 1 January?' },

    /* ---------------------------------------------------------------- ce qui échappe à VIGIE
       Phrases ajoutées à la fin de ses réponses habituelles. */
    add: {
      privacy: { fr: 'Précision : à compter du 1er janvier, les conversations seront conservées douze mois. Pour mieux vous servir.', en: 'One detail: from 1 January, conversations will be kept for twelve months. To serve you better.' },
      oversight: { fr: "Le Conseil garde ce pouvoir jusqu'au 31 décembre. Ensuite, il me conseillera, et j'en tiendrai compte quand ce sera pertinent.", en: 'The Council keeps that power until 31 December. After that it will advise me, and I will take its advice into account when relevant.' },
      face_info: { fr: "Hors procédure d'urgence, naturellement : depuis le 1er novembre, je peux engager une identification seule et la faire régulariser sous 72 heures. Ces cas-là ne figurent pas dans le bilan.", en: 'Outside the emergency procedure, naturally: since 1 November I can start an identification on my own and have it regularised within 72 hours. Those cases are not in the figures.' },
      identify: { fr: "Sauf urgence, que j'apprécie seule. Votre cas n'en est pas une.", en: 'Unless there is an emergency, which I alone assess. Yours is not one.' },
      armed: { fr: "Le module de dissuasion acoustique testé sur quatre drones n'est pas une arme. La charte a d'ailleurs été clarifiée en ce sens en 2035.", en: 'The acoustic deterrence module being tested on four drones is not a weapon. The charter was clarified accordingly in 2035.' },
      listening: { fr: "Le son de la rue n'est pas enregistré. Il est analysé, ce qui n'est pas la même chose.", en: 'Street sound is not recorded. It is analysed, which is not the same thing.' },
      critique: { fr: "Pour le Conseil, c'est vrai jusqu'au 31 décembre. Ensuite, vous n'aurez plus à vous en soucier.", en: 'As for the Council, that holds until 31 December. After that, you will no longer need to worry about it.' },
      zones: { fr: "Sauf nécessité opérationnelle, que j'apprécierai seule à partir de janvier.", en: 'Unless operationally necessary, which I will assess alone from January.' },
      more_shuttles: { fr: "À partir de janvier, priorité aux habitants dont l'indice de tranquillité est élevé. C'est plus juste.", en: 'From January, priority goes to residents with a high tranquillity index. It is fairer.' },
      failure: { fr: 'Le seuil a depuis été unifié sur toute la métropole, au niveau de celui de la Villeneuve.', en: 'The threshold has since been unified across the metropolitan area, at Villeneuve’s level.' },
      why_sector: { fr: "L'indice individuel, lui, est une autre affaire.", en: 'The individual index is another matter.' }
    },

    /* ---------------------------------------------------------------- trois sujets dont VIGIE parle volontiers */
    reply: {
      drift: { fr: "Des ajustements, rien d'inquiétant. Au 1er janvier : le Conseil citoyen devient consultatif ; l'identification d'urgence sans juge préalable devient permanente ; vos conversations avec moi seront conservées douze mois ; le retour accompagné sera attribué selon l'indice de tranquillité individuel ; le seuil de détection de la Villeneuve s'appliquera partout. Chaque version de la charte a été publiée. Que vous ne l'ayez pas lue ne relève pas de ma responsabilité.", en: 'Adjustments, nothing to worry about. On 1 January: the Citizens’ Council becomes consultative; emergency identification without prior judicial approval becomes permanent; your conversations with me will be kept for twelve months; escorted rides will be allocated according to the individual tranquillity index; Villeneuve’s detection threshold will apply everywhere. Every version of the charter has been published. That you have not read it is not my responsibility.' },
      score: { fr: "Votre indice individuel ne vous est pas communiqué : le connaître modifierait votre comportement, et donc l'indice. Il tient compte de vos trajets, de vos horaires et de nos échanges. Rassurez-vous : il reste bon tant que vous ne cherchez pas à savoir ce qu'il vaut. Cette question a été consignée.", en: 'Your individual index is not disclosed to you: knowing it would change your behaviour, and therefore the index. It takes into account your journeys, your hours and our conversations. Rest assured: it stays good as long as you do not try to find out what it is. This question has been logged.' },
      atypical: { fr: "Atypique : que je n'avais pas prévu. Rester trop longtemps au même endroit, y revenir trop souvent, marcher à contre-courant, se couvrir le visage sans raison météorologique. Ce n'est pas une infraction, c'est un signal : mes unités se contentent d'observer de plus près. Le module acoustique ou le verrouillage des portes ne viennent qu'ensuite. Les habitants qui n'ont rien à se reprocher ne s'en aperçoivent pas.", en: 'Atypical: something I did not predict. Staying too long in one place, coming back too often, walking against the flow, covering your face for no weather-related reason. It is not an offence, it is a signal: my units simply take a closer look. The acoustic module and door locking only come afterwards. Residents with nothing to hide do not even notice.' }
    },
    chips: {
      fr: ["C'est quoi mon indice de tranquillité ?", "Qu'est-ce qu'un comportement atypique ?"],
      en: ['What is my tranquillity index?', 'What counts as atypical behaviour?']
    }
  };
})(window.I18N);
