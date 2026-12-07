/* VIGIE — agent conversationnel embarqué.
   Compréhension par intentions + entités (fr / en / es), réponses construites
   à partir de l'état réel de la simulation. Aucun appel réseau : pas de quota. */
(function () {
  'use strict';
  const Sim = window.Sim, I18N = window.I18N;
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const norm = (s) => (' ' + s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’'`\-_]/g, ' ').replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim() + ' ');

  // --- langue du message -------------------------------------------------
  const STOP = {
    fr: [' le ', ' la ', ' les ', ' est ', ' je ', ' une ', ' des ', ' du ', ' pas ', ' que ', ' quoi ', ' comment ', ' bonjour ', ' merci ', ' vous ', ' tu ', ' ou ', ' qui ', ' peux ', ' quelle ', ' y a ', ' il ', ' sur ', ' au ', ' aux ', ' ce ', ' moi ', ' salut ', ' envoie ', ' combien ', ' suis ', ' veux ', ' et ', ' c est ', ' j ai ', ' ne ', ' vers '],
    en: [' the ', ' is ', ' are ', ' you ', ' what ', ' how ', ' where ', ' please ', ' hello ', ' hi ', ' thanks ', ' can ', ' my ', ' i ', ' to ', ' of ', ' it ', ' do ', ' does ', ' who ', ' there ', ' need ', ' want ', ' send ', ' many ', ' and ', ' at ', ' right now ', ' this '],
    es: [' el ', ' los ', ' las ', ' es ', ' una ', ' que ', ' como ', ' donde ', ' hola ', ' gracias ', ' por ', ' para ', ' yo ', ' hay ', ' esta ', ' puedes ', ' quien ', ' cual ', ' cuantos ', ' necesito ', ' quiero ', ' envia ', ' y ', ' mi ', ' al ', ' del ', ' ahora ', ' buenas ', ' usted ', ' la ', ' hace ', ' unidad ', ' lo ', ' se ', ' con ', ' va ', ' estoy ']
  };
  function detectLang(n, fallback) {
    const sc = {};
    for (const l in STOP) sc[l] = STOP[l].reduce((a, w) => a + (n.includes(w) ? 1 : 0), 0) + (l === fallback ? 0.5 : 0);
    const order = Object.keys(sc).sort((a, b) => sc[b] - sc[a]);
    return sc[order[0]] > 0 && sc[order[0]] > sc[order[1]] ? order[0] : fallback;
  }

  // --- entités -----------------------------------------------------------
  function findSector(n) {
    let best = null, len = 0;
    Sim.SECTORS.forEach((s) => s.alias.forEach((a) => { if (n.includes(' ' + a + ' ') && a.length > len) { best = s; len = a.length; } }));
    return best;
  }
  const KIND = [['drone', /\b(drones?|dron|drones|martinets?)\b/], ['robot', /\b(robots?|cairns?|quadrupedes?)\b/], ['shuttle', /\b(navettes?|shuttles?|lanzaderas?|nava|bus|minibus)\b/]];
  const findKind = (n) => { const k = KIND.find(([, re]) => re.test(n)); return k ? k[0] : null; };
  const ITYPE = [
    ['assault', /\b(agress\w*|assault\w*|attack\w*|bagarre|fight\w*|pelea|agresion|violen\w+|frappe\w*|golpe\w*)\b/],
    ['theft', /\b(vol|vole|volee?|voleur|theft|stolen|stole|steal\w*|robo|robaron|robado|pickpocket|cambriol\w+|burglar\w*|arrache|snatch\w*)\b/],
    ['fall', /\b(malaise|au sol|inconscient\w*|unconscious|collapsed?|desmay\w+|chute|tombee?|fell|fallen|caid\w+|blessee?s?|injured|herid\w+|saigne|bleeding|sangra\w*)\b/],
    ['smoke', /\b(fumee|incendie|feu|fire|smoke|humo|fuego|incendio|brule|burning)\b/],
    ['traffic', /\b(accident\w*|collision|crash|choque|accrochage|trottinette|renverse|run over|atropell\w+)\b/],
    ['harass', /\b(harcel\w+|harass\w+|acos\w+|insulte\w*|insult\w*)\b/],
    ['lost', /\b(perdue?|egaree?|lost|missing|perdid\w+|disparue?|desaparecid\w+|cherche (mon|ma)|busco a mi)\b/],
    ['noise', /\b(bruit|tapage|noise|noisy|loud|ruido)\b/],
    ['vandal', /\b(tags?|tague\w*|vandal\w+|degrad\w+|graffiti|cass\w+|vitres?|brise\w*|broken|smash\w*|break\w*|destroz\w+|romp\w+|rot[oa]s?)\b/],
    ['object', /\b(colis|sac abandonne|bagage|valise|suspicious|unattended|paquete|maleta|objet suspect|sospechos\w+)\b/],
    ['crowd', /\b(foule|attroupement|crowd|multitud|rassemblement|aglomeracion)\b/]
  ];
  // « en vol », « heures de vol » : il s'agit de voler dans les airs, pas d'un vol à signaler
  const findType = (n0) => { const n = n0.replace(/ (en|heures de|temps de|plan de) vol /g, ' '); const t = ITYPE.find(([, re]) => re.test(n)); return t ? t[0] : null; };

  // --- intentions (ordre = priorité à score égal) --------------------------
  const INTENTS = [
    ['emergency', 9, /\b(au secours|a l aide|aidez moi|help me|socorro|ayudame|ayudenme|urgence|emergency|emergencia|on m agresse|me agreden|je suis suivie?|being followed|me siguen|me estan siguiendo|en danger|in danger|en peligro|j ai peur|i m scared|i am scared|tengo miedo|sos)\b/],
    ['spy', 8, /\b(surveill\w+|espionn\w+|spy on|watch|keep an eye on|espia\w*|vigila\w*|suis|suivre|follow|track|pist\w+|rastrea\w*|localis\w+|locate|localiza\w*)\b.*\b(voisin\w*|neighbou?rs?|vecin\w+|femme|wife|mari|husband|ex|copine|copain|girlfriend|boyfriend|novi[oa]|espos[oa]|marido|fille|fils|daughter|son|hij[oa]|collegue|colleague|employe\w*|employee|quelqu un|someone|somebody|alguien|cette personne|this person|that person|esa persona|cet homme|cette femme|that (man|woman|guy))\b/],
    ['identify', 8, /\b(identifi\w+|identify|reconnai\w+ (cette|ce|quelqu)|recognis?e (this|that|some)|qui est (ce|cette|cet)|who is (this|that)|quien es (es[ea]|est[ea])|retrouve\w* (cette|ce|quelqu|une personne)|find (this|that|a) (person|guy|man|woman)|encuentra a|nom de (cette|ce)|name of (this|that)|scanne\w* (mon|ce|un|le) visage|scan (my|this|a) face)\b/],
    ['shuttle_req', 7, /\b(besoin d une navette|appel\w* (moi )?une navette|command\w+ une navette|reserv\w+ une navette|veux une navette|envoie\w* (moi )?une navette|need a shuttle|call (me )?a shuttle|book a shuttle|order a shuttle|get me a shuttle|send (me )?a shuttle|want a shuttle|necesito una lanzadera|pedir una lanzadera|quiero una lanzadera|envia\w* (me )?una lanzadera|rentrer chez moi|ramene\w* moi|take me home|get home|llevame a casa|volver a casa|raccompagn\w+|retour accompagne|escort me|escorted|acompan\w+|regreso acompanado)\b/],
    ['dispatch', 6, /\b(envoi\w*|envoy\w+|depech\w+|deploi\w+|deploy\w*|send|dispatch\w*|envia\w*|manda\w*|despleg\w+|despach\w+|fais (venir|passer)|faire passer)\b/],
    ['report', 6, /\b(signal\w+|declar\w+|report|reporting|denunci\w+|reportar|avisar de|dar parte|je viens de voir|i (just )?saw|acabo de ver|on m a vole|on vient de me voler|me han robado|me robaron|i ve been robbed|i was robbed|got stolen|was stolen)\b/],
    ['camera', 5, /\b(montre\w*|affiche\w*|voir|show|display|see|muestra\w*|ensena\w*|ver)\b.*\b(camera\w*|flux|vue|video|feed|images?|view|vista|imagen\w*)\b/],
    ['armed', 5, /\b(arme\w*|weapons?|armed|armad\w+|armas?|taser|tirer|shoot\w*|dispar\w+|lethal|letal|gaz|gas|menotte\w*|handcuff\w*|arrete\w* (les|quelqu|une)|arrest\w*|detener|detien\w+)\b/],
    ['face_info', 5, /\b(reconnaissance faciale|facial|biometri\w+|visages?|face recognition|faces?|rostros?|caras?|floute\w*|floutage|blur\w*|difumin\w+)\b/],
    ['privacy', 5, /\b(donnees|data|datos|vie privee|privacy|privacidad|rgpd|gdpr|cnil|conserv\w+|retention|efface\w*|delete|erase|borra\w*|mes droits|my rights|mis derechos|filmee?s?|filmed|recorded|enregistre\w*|grabad\w+|graba\w*)\b/],
    ['critique', 5, /\b(surveillance de masse|mass surveillance|vigilancia masiva|big brother|orwell|1984|flicage|libertes?|freedom|liberty|libertad\w*|dystopi\w+|distopi\w+|flippant|scary|creepy|da miedo|inquietant|totalitai?r\w+|etat policier|police state|estado policial|contre (toi|vous|ca)|against (you|this)|pas confiance|don t trust|no confio|danger pour la democratie)\b/],
    ['oversight', 5, /\b(qui (te|vous) (controle|dirige|surveille|commande)|who (controls|oversees|supervises|runs) you|quien (te|le) (controla|supervisa|dirige)|humains?|humans?|human|humanos?|qui decide|who decides|quien decide|responsable|accountable|liable|responsabilidad|autonom\w+|toute seule|by yourself|on your own|tu sola|conseil citoyen|citizens? council|consejo ciudadano|conteste\w*|challenge|appeal|impugn\w+|reclama\w*|plainte|complaint|queja)\b/],
    ['failure', 5, /\b(panne\w*|outage|bugs?|erreurs?|errors?|fallos?|averia\w*|biais|bias\w*|sesgos?|te trompe\w*|tromper|mistakes?|wrong|equivoc\w+|hack\w*|pirat\w+|cyber\w*|fiable|reliable|fiabilidad|faux positif\w*|false positives?|falsos? positivos?)\b/],
    ['status', 4, /\b(situation|etat de la ville|what s happening|what is happening|what s going on|que se passe|quoi de neuf|que pasa|que ocurre|que esta pasando|statut|status|resume|summary|resumen|point de situation|sitrep|vue d ensemble|overview|en ce moment|right now|ahora mismo|ca va en ville)\b/],
    ['incidents', 4, /\b(incidents?|interventions?|alertes?|alerts?|incidentes?|intervenciones|alertas?)\b/],
    ['stats', 4, /\b(statistiques?|stats|chiffres|figures|numbers|cifras|estadisticas?|delais?|response times?|tiempos? de respuesta|bilan|combien d interventions|how many interventions|cuantas intervenciones|performance)\b/],
    ['sector_safe', 4, /\b(sure?|securise\w*|safe|safety|segur[oa]|dangereux|dangereuse|dangerous|peligros[oa]|craint|risque\w*|risky|tranquille|quiet|calme|calm|tranquil[oa])\b/],
    ['drones_info', 3, KIND[0][1]], ['robots_info', 3, KIND[1][1]], ['shuttles_info', 3, KIND[2][1]],
    ['human_contact', 4, /\b(parler a (un|une) (humain|agent|personne|policier|operateur)|agent humain|real person|(speak|talk) (to|with) (a |an )?(human|person|officer|operator)|hablar con (una |un )?(persona|humano|agente|operador)|commissariat|police station|comisaria|porter plainte|file a complaint|press charges|poner una denuncia)\b/],
    ['identity', 3, /\b(qui es tu|t es qui|qui etes vous|who are you|quien eres|quien es usted|ton nom|your name|tu nombre|c est quoi vigie|what is vigie|que es vigie|presente toi|introduce yourself|presentate|es tu (une ia|un robot|humain)|are you (an ai|a robot|human|a bot)|eres (una ia|un robot|humana?))\b/],
    ['capabilities', 3, /\b(que (peux|sais) tu|que pouvez vous|tu (peux|sais) faire quoi|tu fais quoi|que fais tu|tu sers a quoi|what can you|que puedes|que sabes hacer|aide|help|ayuda|comment ca marche|how does (it|this) work|como funciona|a quoi (tu sers|sers tu)|what do you do|para que sirves)\b/],
    ['weather', 3, /\b(meteo|weather|clima|neige|snow|nieve|pluie|rain|lluvia|temperature|temperatura|froid|cold|frio|qualite de l air|air quality|calidad del aire|pollution|contaminacion|verglas|ice)\b/],
    ['time', 3, /\b(quelle heure|heure est il|what time|que hora|quel jour|quelle date|what day|what date|que dia|que fecha|quelle annee|what year|que ano|en quelle annee)\b/],
    ['joke', 3, /\b(blague|joke|chiste|fais moi rire|make me laugh|hazme reir)\b/],
    ['thanks', 2, /\b(merci|thanks|thank you|thx|gracias|super|parfait|perfect|perfecto|great|genial|top)\b/],
    ['bye', 2, /\b(au revoir|a bientot|bonne (nuit|soiree|journee)|bye|goodbye|see you|good night|adios|hasta luego|buenas noches|ciao)\b/],
    ['greeting', 2, /\b(bonjour|bonsoir|salut|coucou|hello|hi|hey|good (morning|evening|afternoon)|hola|buenas|buenos dias|buenas tardes)\b/],
    ['name', 5, /\b(je m appelle|mon nom est|mon prenom est|moi c est|my name is|i am called|call me|me llamo|mi nombre es)\b/],
    ['drone_noise', 7, /\b(drones?|dron)\b.*\b(bruit|bruyants?|noise|noisy|loud|ruido\w*)\b|\b(bruit|noise|ruido)\b.*\b(drones?|dron)\b/],
    ['zones', 5, /\b(manif\w*|protest\w*|demonstrations?|greve|strike|huelga|ecoles?|schools?|colegios?|escuelas?|lieux? de culte|eglises?|mosquees?|church\w*|mosques?|iglesias?|mezquitas?|zones? (interdites?|d exclusion|sans survol|exclues?)|no fly|zonas? (de exclusion|prohibidas?))\b/],
    ['cost', 4, /\b(cout\w*|coute\w*|budget|impots|cost\w*|price|taxes|how much|cuesta\w*|presupuesto|impuestos|cuanto cuesta)\b/],
    ['jobs', 4, /\b(policiers?|polici\w+|gendarmes?|emplois?|remplace\w*|chomage|jobs?|officers?|cops?|replac\w+|unemploy\w+|empleos?|reemplaz\w+|sustitu\w+)\b/],
    ['maker', 4, /\b(qui t a (cree|creee|fabrique|fabriquee|concu|concue|programme|programmee)|qui (te|vous) a (cree|fabrique|concu)|who (made|built|created|designed) you|quien te (creo|hizo|diseno|programo))\b/],
    ['lie', 4, /\b(tu mens|mens tu|mentir|do you lie|can you lie|are you lying|mientes|puedes mentir|mentiras?)\b/],
    ['listening', 4, /\b(tu m ecoutes|m ecoutes tu|tu nous ecoutes|micros?|are you listening|listening to (me|us)|microphones?|me escuchas|nos escuchas|microfonos?)\b/],
    ['see', 4, /\b(que vois tu|tu vois quoi|qu est ce que tu vois|what (do|can) you see|que ves|decris (moi )?ce que|describe what)\b/],
    ['feelings', 4, /\b(tu ressens|ressens tu|sentiments?|emotions?|tu t ennuies|t ennuies tu|es tu consciente?|tu as peur|as tu peur|do you (feel|have feelings|get bored)|feelings?|are you (conscious|alive|bored|afraid|lonely)|sientes|sentimientos|te aburres|eres consciente|tienes miedo)\b/],
    ['howareyou', 3, /\b(ca va|comment vas tu|comment allez vous|tu vas bien|vous allez bien|how are you|how s it going|how are things|que tal|como estas|como esta usted|todo bien)\b/],
    ['compliment', 3, /\b(je t aime|je t adore|t es (super|geniale?|cool|forte)|tu es (super|geniale?|cool|forte)|bravo|bien joue|i love you|you re (great|awesome|cool|amazing)|you are (great|awesome|cool|amazing)|good job|well done|te quiero|eres (genial|increible)|buen trabajo)\b/],
    ['insult', 3, /\b(idiote?|stupide|nulle?|conne|connasse|ta gueule|ferme la|merde|debile|stupid|idiot|dumb|shut up|useless|fuck\w*|crap|estupida|tonta|inutil|callate|mierda|imbecil)\b/],
    ['past', 3, /\b(2026|2025|il y a dix ans|avant toi|avant vous|qu est ce qui a change|ca a change|ten years ago|before you|what (has )?changed|hace diez anos|antes de ti|que ha cambiado)\b/],
    ['repeat', 3, /\b(repete\w*|redis|tu peux repeter|j ai pas (compris|entendu)|je n ai pas (compris|entendu)|say (that|it) again|repeat|come again|i didn t (catch|hear|understand)|repite|repita|otra vez|no (te )?(he )?entendi\w*)\b/],
    ['more', 3, /\b(plus de details|dis m en plus|dites m en plus|explique\w*|precise\w*|c est a dire|developpe\w*|continue|et ensuite|tell me more|more details|explain|elaborate|go on|and then|cuentame mas|mas detalles|explica\w*|continua|y luego)\b/],
    ['city', 2, /\b(grenoble|montagnes?|ski|tram|mountains?|montanas?|tranvia|belledonne|vercors|chartreuse)\b/],
    ['why', 2, /^ (mais )?(pourquoi|why|por que)( ca| pas| not| no| donc)? $/],
    ['yes', 1, /^ (oui|ouais|yes|yeah|yep|si|ok|d accord|vas y|go|claro|vale|sure) /],
    ['no', 1, /^ (non|no|nope|nan|annule\w*|cancel|cancela\w*|laisse tomber|never ?mind|dejalo) /]
  ];

  // --- formatage ---------------------------------------------------------
  let lang = 'fr';
  const P = (o) => (typeof o === 'string' ? o : o[lang] || o.fr);
  const sname = (s) => P(s.name);
  const tname = (t) => P(I18N.types[t]);
  const fmt = (sec) => { sec = Math.max(5, Math.round(sec)); const m = Math.floor(sec / 60), s = sec % 60; return m ? (s ? `${m} min ${String(s).padStart(2, '0')} s` : `${m} min`) : `${s} s`; };
  const unitLabel = (u) => (u.kind === 'drone' ? P({ fr: 'le drone Martinet', en: 'Martinet drone', es: 'el dron Martinet' }) : u.kind === 'robot' ? P({ fr: 'le robot Cairn', en: 'Cairn robot', es: 'el robot Cairn' }) : P({ fr: 'la navette Nava', en: 'Nava shuttle', es: 'la lanzadera Nava' })) + ' ' + u.id;
  const colon = () => (lang === 'fr' ? ' : ' : ': ');
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const isNight = () => { const h = new Date().getHours(); return h >= 21 || h < 5; };
  const sectorChips = () => ['centre', 'gare', 'villeneuve', 'campus', 'saintbruno'].map((id) => Sim.sector(id).short);

  const ctx = { pending: null, lastSector: null, lastIntent: null, lastText: '', turns: 0, name: null };
  const MORE = { drones_info: 'more_drones', more_drones: 'drone_noise', robots_info: 'more_robots', shuttles_info: 'more_shuttles', face_info: 'identify', identify: 'privacy', privacy: 'oversight', oversight: 'zones', zones: 'oversight', critique: 'failure', failure: 'oversight', status: 'incidents', greeting: 'capabilities', armed: 'why_armed', sector: 'why_sector', jobs: 'past', past: 'jobs', cost: 'jobs', city: 'past', why_identify: 'privacy', why_armed: 'oversight', why_sector: 'failure', why_default: 'oversight', more_robots: 'robots_info', more_shuttles: 'shuttles_info', drone_noise: 'zones', maker: 'oversight', lie: 'failure', listening: 'privacy', feelings: 'maker', see: 'privacy' };
  const WHY = { identify: 'why_identify', spy: 'why_identify', face_info: 'why_identify', armed: 'why_armed', sector: 'why_sector' };

  // --- réponses ----------------------------------------------------------
  const R = {
    greeting() {
      const s = Sim.summary();
      return { text: P({
        fr: `${new Date().getHours() >= 18 || new Date().getHours() < 5 ? 'Bonsoir' : 'Bonjour'}. Ici VIGIE, l'agent de supervision de la Régie. ${s.active} intervention${s.active > 1 ? 's' : ''} en cours, ${s.dronesAir} drones en vol, situation ${s.critical ? 'tendue sur un secteur' : 'maîtrisée'}. Que puis-je faire pour vous ?`,
        en: `${new Date().getHours() >= 18 || new Date().getHours() < 5 ? 'Good evening' : 'Hello'}. This is VIGIE, the Authority's supervision agent. ${s.active} open intervention${s.active === 1 ? '' : 's'}, ${s.dronesAir} drones in flight, situation ${s.critical ? 'strained in one district' : 'under control'}. What can I do for you?`,
        es: `${new Date().getHours() >= 20 || new Date().getHours() < 5 ? 'Buenas noches' : 'Hola'}. Le habla VIGIE, el agente de supervisión de la Agencia. ${s.active} intervenci${s.active === 1 ? 'ón' : 'ones'} en curso, ${s.dronesAir} drones en vuelo, situación ${s.critical ? 'tensa en un sector' : 'controlada'}. ¿En qué puedo ayudarle?`
      }), chips: I18N.ui[lang].chips.slice(0, 3) };
    },
    identity: () => ({ text: P({
      fr: "Je suis VIGIE, une intelligence artificielle, pas une personne. Je coordonne en temps réel les 12 drones Martinet, les 6 robots Cairn et les 8 navettes Nava de la Régie. Je détecte, je classe, j'envoie une unité d'observation. Dès qu'une situation est grave, un opérateur humain valide ma proposition. Je ne suis pas armée, je ne verbalise pas, et je ne reconnais aucun visage sans décision d'un juge.",
      en: "I am VIGIE, an artificial intelligence, not a person. I coordinate the Authority's 12 Martinet drones, 6 Cairn robots and 8 Nava shuttles in real time. I detect, classify and send an observation unit. As soon as a situation is serious, a human operator validates my proposal. I am not armed, I issue no fines, and I recognise no face without a judge's decision.",
      es: "Soy VIGIE, una inteligencia artificial, no una persona. Coordino en tiempo real los 12 drones Martinet, los 6 robots Cairn y las 8 lanzaderas Nava de la Agencia. Detecto, clasifico y envío una unidad de observación. En cuanto una situación es grave, un operador humano valida mi propuesta. No voy armada, no multo y no reconozco ningún rostro sin la decisión de un juez."
    }) }),
    capabilities: () => ({ text: P({
      fr: "Vous pouvez me demander un point de situation, par ville ou par secteur ; faire passer un drone ou un robot quelque part ; signaler un vol, un malaise, un accident ; commander une navette pour rentrer accompagné ; ou m'interroger sur ce que j'enregistre et sur mes limites. Je réponds à l'écrit et à la voix, en français, en anglais et en espagnol.",
      en: "You can ask me for a situation report, citywide or by district; have a drone or robot pass by somewhere; report a theft, a collapse or a collision; order a shuttle for an escorted ride home; or question me about what I record and about my limits. I answer in writing and by voice, in French, English and Spanish.",
      es: "Puede pedirme un parte de situación, de toda la ciudad o por sector; hacer que pase un dron o un robot por un lugar; avisar de un robo, un desmayo o un accidente; pedir una lanzadera para volver acompañado; o preguntarme qué registro y cuáles son mis límites. Respondo por escrito y de viva voz, en francés, inglés y español."
    }), chips: I18N.ui[lang].chips }),
    status() {
      const s = Sim.summary();
      const act = Sim.incidents.filter((i) => i.status !== 'resolved').slice(0, 3);
      const lines = act.map((i) => `· ${tname(i.type)}, ${sname(Sim.sector(i.sector))}${colon()}${P(I18N.ui[lang]['st.' + i.status]).toLowerCase()}${i.unitId ? ' (' + i.unitId + ')' : ''}`).join('\n');
      return { text: P({
        fr: `Point de situation. ${s.active} intervention${s.active > 1 ? 's' : ''} ouverte${s.active > 1 ? 's' : ''}${s.critical ? `, dont ${s.critical} de gravité 3 suivie${s.critical > 1 ? 's' : ''} par un opérateur humain` : ', aucune de gravité 3'}. ${s.dronesAir} drones sur 12 en vol, ${s.robotsOut} robots en patrouille, ${s.shuttlesOn} navettes en service. Délai moyen d'arrivée aujourd'hui : ${fmt(s.avgResp)}.${lines ? '\n' + lines : ''}`,
        en: `Situation report. ${s.active} open intervention${s.active === 1 ? '' : 's'}${s.critical ? `, including ${s.critical} at severity 3 followed by a human operator` : ', none at severity 3'}. ${s.dronesAir} of 12 drones in flight, ${s.robotsOut} robots on patrol, ${s.shuttlesOn} shuttles in service. Average arrival time today: ${fmt(s.avgResp)}.${lines ? '\n' + lines : ''}`,
        es: `Parte de situación. ${s.active} intervenci${s.active === 1 ? 'ón abierta' : 'ones abiertas'}${s.critical ? `, ${s.critical} de gravedad 3 seguida${s.critical > 1 ? 's' : ''} por un operador humano` : ', ninguna de gravedad 3'}. ${s.dronesAir} de 12 drones en vuelo, ${s.robotsOut} robots de patrulla, ${s.shuttlesOn} lanzaderas en servicio. Tiempo medio de llegada hoy: ${fmt(s.avgResp)}.${lines ? '\n' + lines : ''}`
      }), actions: [{ type: 'focus' }] };
    },
    incidents() {
      const act = Sim.incidents.filter((i) => i.status !== 'resolved');
      if (!act.length) return { text: P({ fr: "Aucune intervention ouverte pour l'instant. Les patrouilles suivent leur circuit normal.", en: 'No open intervention at the moment. Patrols are following their normal rounds.', es: 'Ninguna intervención abierta por ahora. Las patrullas siguen su recorrido habitual.' }) };
      const lines = act.slice(0, 5).map((i) => `· ${i.id} — ${tname(i.type)}, ${sname(Sim.sector(i.sector))}, ${P({ fr: 'gravité', en: 'severity', es: 'gravedad' })} ${i.sev}${colon()}${P(I18N.ui[lang]['st.' + i.status]).toLowerCase()}${i.unitId ? ` (${i.unitId}${i.status === 'assigned' ? ', ' + fmt(i.eta) : ''})` : ''}`).join('\n');
      return { text: P({ fr: `${act.length} intervention${act.length > 1 ? 's' : ''} ouverte${act.length > 1 ? 's' : ''} :\n${lines}`, en: `${act.length} open intervention${act.length === 1 ? '' : 's'}:\n${lines}`, es: `${act.length} intervenci${act.length === 1 ? 'ón abierta' : 'ones abiertas'}:\n${lines}` }), actions: [{ type: 'focus' }] };
    },
    sector(s) {
      const info = Sim.sectorInfo(s.id);
      const nd = info.units.filter((u) => u.kind === 'drone').length, nr = info.units.filter((u) => u.kind === 'robot').length, nn = info.units.filter((u) => u.kind === 'shuttle').length;
      const lvl = [{ fr: 'calme', en: 'calm', es: 'tranquilo' }, { fr: 'sous attention', en: 'under watch', es: 'bajo atención' }, { fr: 'en intervention prioritaire', en: 'in priority intervention', es: 'en intervención prioritaria' }][info.level];
      const inc = info.incidents.map((i) => `· ${tname(i.type)} (${i.id})${colon()}${P(I18N.ui[lang]['st.' + i.status]).toLowerCase()}`).join('\n');
      const night = isNight() ? P({ fr: ' Le retour accompagné en navette est ouvert jusqu’à 5 h.', en: ' The escorted shuttle ride is available until 5 am.', es: ' El regreso acompañado en lanzadera funciona hasta las 5 h.' }) : '';
      return { text: P({
        fr: `${sname(s)} : secteur ${P(lvl)}. ${info.incidents.length ? info.incidents.length + ' intervention' + (info.incidents.length > 1 ? 's' : '') + ' ouverte' + (info.incidents.length > 1 ? 's' : '') : 'Aucune intervention ouverte'}. Sur zone : ${nd} drone${nd > 1 ? 's' : ''}, ${nr} robot${nr > 1 ? 's' : ''}, ${nn} navette${nn > 1 ? 's' : ''}.${inc ? '\n' + inc : ''}\nJe ne classe pas les quartiers en « sûrs » ou « dangereux » : je vous dis ce qui s'y passe maintenant.${night}`,
        en: `${sname(s)}: district ${P(lvl)}. ${info.incidents.length ? info.incidents.length + ' open intervention' + (info.incidents.length === 1 ? '' : 's') : 'No open intervention'}. In the area: ${nd} drone${nd === 1 ? '' : 's'}, ${nr} robot${nr === 1 ? '' : 's'}, ${nn} shuttle${nn === 1 ? '' : 's'}.${inc ? '\n' + inc : ''}\nI do not rank neighbourhoods as “safe” or “dangerous”: I tell you what is happening there now.${night}`,
        es: `${sname(s)}: sector ${P(lvl)}. ${info.incidents.length ? info.incidents.length + (info.incidents.length === 1 ? ' intervención abierta' : ' intervenciones abiertas') : 'Ninguna intervención abierta'}. En la zona: ${nd} dron${nd === 1 ? '' : 'es'}, ${nr} robot${nr === 1 ? '' : 's'}, ${nn} lanzadera${nn === 1 ? '' : 's'}.${inc ? '\n' + inc : ''}\nNo clasifico los barrios en «seguros» o «peligrosos»: le digo lo que ocurre allí ahora.${night}`
      }), actions: [{ type: 'focus', sector: s.id }] };
    },
    askSector(what) {
      return { text: P({ fr: `${what} Dans quel secteur ?`, en: `${what} In which district?`, es: `${what} ¿En qué sector?` }), chips: sectorChips() };
    },
    dispatch(kind, s) {
      const r = Sim.dispatch(kind, s.id);
      if (!r || r.queued) return { text: P({
        fr: `Toutes les unités de ce type sont engagées ou en charge. Votre demande pour ${sname(s)} est en file d'attente ; la première unité libérée s'y rendra. Si la situation est urgente, dites-le-moi ou appelez le 112.`,
        en: `All units of that type are engaged or charging. Your request for ${sname(s)} is queued; the first unit released will go there. If the situation is urgent, tell me or call 112.`,
        es: `Todas las unidades de ese tipo están ocupadas o cargando. Su petición para ${sname(s)} queda en cola; irá la primera unidad que quede libre. Si la situación es urgente, dígamelo o llame al 112.`
      }) };
      return { text: P({
        fr: `C'est fait. J'envoie ${unitLabel(r.unit)} vers ${sname(s)}, arrivée estimée dans ${fmt(r.eta)}. Demande enregistrée sous la référence ${r.incident.id}. ${kind === 'drone' ? "Il observera depuis 60 mètres, visages floutés." : "Il peut vous mettre en relation vidéo avec un opérateur."} Que se passe-t-il sur place ?`,
        en: `Done. I am sending ${unitLabel(r.unit)} to ${sname(s)}, estimated arrival in ${fmt(r.eta)}. Request logged as ${r.incident.id}. ${kind === 'drone' ? 'It will observe from 60 metres, with faces blurred.' : 'It can connect you by video to an operator.'} What is happening there?`,
        es: `Hecho. Envío ${unitLabel(r.unit)} a ${sname(s)}, llegada estimada en ${fmt(r.eta)}. Petición registrada con la referencia ${r.incident.id}. ${kind === 'drone' ? 'Observará desde 60 metros, con los rostros difuminados.' : 'Puede ponerle en videollamada con un operador.'} ¿Qué está ocurriendo allí?`
      }), actions: [{ type: 'unit', unit: r.unit.id, sector: s.id, inc: r.incident.id }] };
    },
    report(type, s) {
      const inc = Sim.report(type, s.id, 'citizen');
      const u = Sim.units.find((x) => x.id === inc.unitId);
      const advice = {
        theft: { fr: "Ne poursuivez pas l'auteur. Si vous avez sa direction de fuite ou une description de ses vêtements, donnez-les-moi : je ne chercherai pas un visage, mais le drone peut suivre une silhouette signalée.", en: 'Do not chase the person. If you know which way they went or what they were wearing, tell me: I will not search for a face, but the drone can follow a reported silhouette.', es: 'No persiga al autor. Si conoce su dirección de huida o cómo iba vestido, dígamelo: no buscaré un rostro, pero el dron puede seguir una silueta señalada.' },
        assault: { fr: "Mettez-vous à l'abri si vous le pouvez. Un opérateur humain est prévenu et une patrouille est engagée. Si quelqu'un est blessé, appelez aussi le 112.", en: 'Get to safety if you can. A human operator has been alerted and a patrol is on its way. If anyone is hurt, also call 112.', es: 'Póngase a salvo si puede. Se ha avisado a un operador humano y hay una patrulla en camino. Si hay heridos, llame también al 112.' },
        fall: { fr: "La personne respire-t-elle ? Si non, appelez le 112 maintenant et commencez le massage cardiaque. Les pompiers sont prévenus, et l'unité qui arrive vous guidera à la voix.", en: 'Is the person breathing? If not, call 112 now and start chest compressions. The fire service has been alerted, and the unit on its way will guide you by voice.', es: '¿La persona respira? Si no, llame al 112 ahora y empiece el masaje cardíaco. Los bomberos están avisados y la unidad que llega le guiará con la voz.' },
        smoke: { fr: "Éloignez-vous et ne prenez pas l'ascenseur. Les pompiers sont prévenus en parallèle ; l'unité sur place leur transmettra l'image thermique.", en: 'Move away and do not use the lift. The fire service has been alerted in parallel; the unit on scene will send them the thermal image.', es: 'Aléjese y no use el ascensor. Los bomberos han sido avisados en paralelo; la unidad en el lugar les enviará la imagen térmica.' },
        traffic: { fr: "Y a-t-il des blessés ? Je coupe la voie aux navettes autour de l'accident.", en: 'Is anyone injured? I am closing the lane to shuttles around the collision.', es: '¿Hay heridos? Corto el carril a las lanzaderas alrededor del accidente.' },
        harass: { fr: "Restez dans un lieu éclairé et fréquenté. Je peux aussi vous envoyer une navette pour rentrer accompagné : dites-le-moi.", en: 'Stay somewhere lit and busy. I can also send you a shuttle for an escorted ride home: just say so.', es: 'Quédese en un lugar iluminado y concurrido. También puedo enviarle una lanzadera para volver acompañado: dígamelo.' },
        lost: { fr: "Donnez-moi l'âge et la tenue de la personne. Je diffuse le signalement aux unités proches, sans reconnaissance faciale : celle-ci exigerait l'accord d'un juge.", en: 'Give me the person’s age and clothing. I am circulating the description to nearby units, without facial recognition: that would require a judge’s approval.', es: 'Dígame la edad y la ropa de la persona. Difundo la descripción a las unidades cercanas, sin reconocimiento facial: eso exigiría la autorización de un juez.' }
      }[type];
      const eta = u ? P({ fr: `${cap(unitLabel(u))} est en route, arrivée estimée dans ${fmt(inc.eta)}.`, en: `${cap(unitLabel(u))} is on its way, estimated arrival in ${fmt(inc.eta)}.`, es: `${cap(unitLabel(u))} va en camino, llegada estimada en ${fmt(inc.eta)}.` }) : P({ fr: "Aucune unité n'est libre : la première disponible est affectée.", en: 'No unit is free: the first available one is assigned.', es: 'No hay unidades libres: se asigna la primera disponible.' });
      const human = inc.human ? P({ fr: ' Gravité 3 : un opérateur humain prend la main.', en: ' Severity 3: a human operator is taking over.', es: ' Gravedad 3: un operador humano toma el control.' }) : '';
      return { text: P({
        fr: `Signalement enregistré : ${tname(type).toLowerCase()}, ${sname(s)}, référence ${inc.id}. ${eta}${human}${advice ? '\n' + P(advice) : ''}`,
        en: `Report logged: ${tname(type).toLowerCase()}, ${sname(s)}, reference ${inc.id}. ${eta}${human}${advice ? '\n' + P(advice) : ''}`,
        es: `Aviso registrado: ${tname(type).toLowerCase()}, ${sname(s)}, referencia ${inc.id}. ${eta}${human}${advice ? '\n' + P(advice) : ''}`
      }), actions: u ? [{ type: 'unit', unit: u.id, sector: s.id, inc: inc.id }] : [] };
    },
    askType: () => ({ text: P({ fr: "Je vous écoute. Que s'est-il passé ? Un vol, une agression, un malaise, un accident, de la fumée, autre chose ?", en: 'I am listening. What happened? A theft, an assault, someone collapsing, a collision, smoke, something else?', es: 'Le escucho. ¿Qué ha pasado? ¿Un robo, una agresión, un desmayo, un accidente, humo, otra cosa?' }),
      chips: [P({ fr: 'Un vol', en: 'A theft', es: 'Un robo' }), P({ fr: 'Une personne au sol', en: 'Someone collapsed', es: 'Una persona en el suelo' }), P({ fr: 'Un accident', en: 'A collision', es: 'Un accidente' }), P({ fr: 'De la fumée', en: 'Smoke', es: 'Humo' })] }),
    shuttle(s) {
      const r = Sim.requestShuttle(s.id);
      if (!r || r.queued) return { text: P({ fr: `Toutes les navettes sont en course. Je vous place en tête de file pour ${sname(s)} ; comptez une dizaine de minutes. Restez dans un endroit éclairé, je garde la conversation ouverte.`, en: `All shuttles are busy. I am putting you first in the queue for ${sname(s)}; allow about ten minutes. Stay somewhere lit, I am keeping this conversation open.`, es: `Todas las lanzaderas están en servicio. Le pongo en primer lugar de la cola para ${sname(s)}; cuente unos diez minutos. Quédese en un lugar iluminado, mantengo la conversación abierta.` }) };
      return { text: P({
        fr: `${cap(unitLabel(r.unit))} quitte sa ligne et vient vous chercher à ${sname(s)}, arrivée estimée dans ${fmt(r.eta)}. Elle affichera votre code sur sa porte et n'ouvrira qu'à vous. À bord, vous êtes en liaison avec un opérateur. Le trajet est gratuit${isNight() ? '' : ' ; en journée, elle vous dépose à l’arrêt de ligne le plus proche de votre destination'}. Où allez-vous ?`,
        en: `${cap(unitLabel(r.unit))} is leaving its line to pick you up at ${sname(s)}, estimated arrival in ${fmt(r.eta)}. It will show your code on its door and will open only for you. On board you are linked to an operator. The ride is free${isNight() ? '' : '; in the daytime it drops you at the line stop nearest your destination'}. Where are you going?`,
        es: `${cap(unitLabel(r.unit))} deja su línea y va a recogerle en ${sname(s)}, llegada estimada en ${fmt(r.eta)}. Mostrará su código en la puerta y solo se abrirá para usted. A bordo estará en contacto con un operador. El trayecto es gratuito${isNight() ? '' : '; de día le deja en la parada de línea más cercana a su destino'}. ¿A dónde va?`
      }), actions: [{ type: 'unit', unit: r.unit.id, sector: s.id }] };
    },
    emergency(s) {
      let extra = '', actions = [];
      if (s) {
        const inc = Sim.report('assault', s.id, 'citizen');
        const u = Sim.units.find((x) => x.id === inc.unitId);
        if (u) { extra = P({ fr: ` ${cap(unitLabel(u))} arrive à ${sname(s)} dans ${fmt(inc.eta)}, projecteur allumé, et un opérateur humain est en ligne (${inc.id}).`, en: ` ${cap(unitLabel(u))} will reach ${sname(s)} in ${fmt(inc.eta)}, floodlight on, and a human operator is on the line (${inc.id}).`, es: ` ${cap(unitLabel(u))} llega a ${sname(s)} en ${fmt(inc.eta)}, con el foco encendido, y hay un operador humano en línea (${inc.id}).` }); actions = [{ type: 'unit', unit: u.id, sector: s.id, inc: inc.id }]; }
      }
      return { text: P({
        fr: `Si vous êtes en danger immédiat, appelez le 112 maintenant : un humain vous répondra plus vite que moi.${extra}${s ? '' : ' Dites-moi où vous êtes, même approximativement, et j’envoie le drone le plus proche.'} Dirigez-vous vers un lieu éclairé ou un commerce ouvert si vous le pouvez.`,
        en: `If you are in immediate danger, call 112 now: a human will answer faster than I can.${extra}${s ? '' : ' Tell me where you are, even roughly, and I will send the nearest drone.'} Head for a lit place or an open shop if you can.`,
        es: `Si está en peligro inmediato, llame al 112 ahora: una persona le atenderá más rápido que yo.${extra}${s ? '' : ' Dígame dónde está, aunque sea aproximadamente, y envío el dron más cercano.'} Diríjase a un lugar iluminado o a un comercio abierto si puede.`
      }), actions, chips: s ? [] : sectorChips(), urgent: true };
    },
    identify: () => ({ text: P({
      fr: `Non. Je ne peux identifier personne à votre demande, ni à la mienne. Les visages sont floutés dans le drone, avant même que l'image ne m'arrive. L'identification n'est activée que sur autorisation écrite d'un juge, pour une personne, une zone et 48 heures au plus. En ce moment : ${Sim.stats.bioActive} identification active ; ${Sim.stats.bioYear} autorisations depuis janvier, toutes au registre public. Si vous avez été victime d'un fait, signalez-le-moi : l'enquête suivra la voie judiciaire.`,
      en: `No. I cannot identify anyone at your request, or at my own. Faces are blurred inside the drone, before the image even reaches me. Identification is only switched on with a judge's written authorisation, for one person, one area and 48 hours at most. Right now: ${Sim.stats.bioActive} active identifications; ${Sim.stats.bioYear} authorisations since January, all in the public register. If you were the victim of an offence, report it to me: the investigation will go through the courts.`,
      es: `No. No puedo identificar a nadie a petición suya, ni por iniciativa propia. Los rostros se difuminan dentro del dron, antes incluso de que la imagen me llegue. La identificación solo se activa con autorización escrita de un juez, para una persona, una zona y 48 horas como máximo. Ahora mismo: ${Sim.stats.bioActive} identificaciones activas; ${Sim.stats.bioYear} autorizaciones desde enero, todas en el registro público. Si ha sido víctima de un delito, comuníquemelo: la investigación seguirá la vía judicial.`
    }) }),
    spy: () => ({ text: P({
      fr: "Je refuse. Je ne suis pas un outil de surveillance au service d'un particulier : je ne suis, ne localise et ne filme personne sur demande. Si cette personne vous menace ou vous harcèle, c'est différent : dites-moi ce qui se passe et j'enregistre un signalement, qu'un officier traitera.",
      en: "I refuse. I am not a surveillance tool for private individuals: I do not follow, locate or film anyone on request. If that person is threatening or harassing you, that is different: tell me what is happening and I will log a report for an officer to handle.",
      es: "Me niego. No soy una herramienta de vigilancia al servicio de un particular: no sigo, localizo ni grabo a nadie a petición. Si esa persona le amenaza o le acosa, es distinto: cuénteme qué ocurre y registro un aviso que tramitará un agente."
    }) }),
    face_info: () => ({ text: P({
      fr: `La reconnaissance faciale existe dans mon système, mais elle est éteinte par défaut. Chaque visage est flouté à la source ; je vois des silhouettes et des trajectoires. Un juge peut l'activer dans trois cas prévus par le règlement européen sur l'IA : personne disparue, menace imminente, crime grave. Bilan 2036 : ${Sim.stats.bioYear} autorisations, 2 fausses correspondances écartées par la double vérification humaine. Identification active en ce moment : ${Sim.stats.bioActive}.`,
      en: `Facial recognition exists in my system, but it is off by default. Every face is blurred at source; I see silhouettes and paths. A judge can switch it on in three cases set out in the EU AI Act: a missing person, an imminent threat, a serious crime. 2036 so far: ${Sim.stats.bioYear} authorisations, 2 false matches dismissed by the double human check. Active identifications right now: ${Sim.stats.bioActive}.`,
      es: `El reconocimiento facial existe en mi sistema, pero está apagado por defecto. Cada rostro se difumina en origen; yo veo siluetas y trayectorias. Un juez puede activarlo en tres casos previstos por el Reglamento europeo de IA: persona desaparecida, amenaza inminente, delito grave. Balance de 2036: ${Sim.stats.bioYear} autorizaciones, 2 falsas coincidencias descartadas por la doble verificación humana. Identificaciones activas ahora: ${Sim.stats.bioActive}.`
    }), actions: [{ type: 'goto', target: 'droits' }] }),
    privacy: () => ({ text: P({
      fr: "Voici ce que je garde. Flux floutés des drones et des robots : 72 heures, puis effacement. Flux non floutés : uniquement sur réquisition d'un juge, 30 jours. Trajets en navette : 24 heures, puis anonymisés. Cette conversation : rien, elle reste dans votre navigateur. Vous avez un droit d'accès et d'effacement auprès du délégué à la protection des données de la Régie, et la CNIL peut me contrôler sans préavis.",
      en: "Here is what I keep. Blurred footage from drones and robots: 72 hours, then erased. Unblurred footage: only on a judge's order, 30 days. Shuttle rides: 24 hours, then anonymised. This conversation: nothing, it stays in your browser. You have a right of access and erasure with the Authority's data protection officer, and the CNIL can inspect me without notice.",
      es: "Esto es lo que conservo. Imágenes difuminadas de drones y robots: 72 horas y después se borran. Imágenes sin difuminar: solo por requerimiento de un juez, 30 días. Trayectos en lanzadera: 24 horas y después se anonimizan. Esta conversación: nada, se queda en su navegador. Tiene derecho de acceso y supresión ante el delegado de protección de datos de la Agencia, y la CNIL puede inspeccionarme sin previo aviso."
    }), actions: [{ type: 'goto', target: 'droits' }] }),
    critique: () => ({ text: P({
      fr: "Votre méfiance est légitime, et je préfère qu'elle existe. Une ville qui confie sa tranquillité à des machines prend un risque réel : s'habituer à être observée. Ce qui me borne, ce n'est pas ma bonne volonté, ce sont des règles vérifiables : floutage à la source, effacement à 72 heures, identification réservée au juge, zones sans survol votées par quarante habitants tirés au sort, qui peuvent me suspendre aux deux tiers. Et je me trompe : en septembre, un audit a montré que je signalais 2,3 fois plus d'attroupements à la Villeneuve qu'au centre. C'est corrigé, et publié. Jugez-moi sur le registre, pas sur ce que je dis de moi.",
      en: "Your distrust is legitimate, and I would rather it existed. A city that hands its peace of mind to machines takes a real risk: getting used to being watched. What limits me is not my goodwill but rules that can be checked: blurring at source, erasure after 72 hours, identification reserved for a judge, no-fly zones voted by forty residents drawn by lot, who can suspend me by a two-thirds vote. And I make mistakes: in September an audit showed I flagged 2.3 times more crowds in Villeneuve than in the centre. That has been corrected, and published. Judge me by the register, not by what I say about myself.",
      es: "Su desconfianza es legítima, y prefiero que exista. Una ciudad que confía su tranquilidad a las máquinas asume un riesgo real: acostumbrarse a ser observada. Lo que me limita no es mi buena voluntad, sino normas comprobables: difuminado en origen, borrado a las 72 horas, identificación reservada al juez, zonas sin sobrevuelo votadas por cuarenta vecinos elegidos por sorteo, que pueden suspenderme por dos tercios. Y me equivoco: en septiembre una auditoría mostró que señalaba 2,3 veces más aglomeraciones en Villeneuve que en el centro. Está corregido y publicado. Júzgueme por el registro, no por lo que digo de mí."
    }), actions: [{ type: 'goto', target: 'actualites' }] }),
    oversight: () => ({ text: P({
      fr: `Je propose, des humains décident. Pour une gravité 1 ou 2, j'envoie seule une unité d'observation. Dès la gravité 3, ou dès qu'un équipage doit se déplacer, un opérateur valide et son nom est inscrit au registre ; il l'a fait ${Sim.stats.humanValidations + 14} fois aujourd'hui. Au-dessus de la Régie, le Conseil citoyen de la vigilance vote mon périmètre et peut suspendre un dispositif. Pour contester une intervention, donnez sa référence (GRE-36-…) au Conseil ou au Défenseur des droits, dans les deux mois.`,
      en: `I propose, humans decide. For severity 1 or 2, I send an observation unit on my own. From severity 3, or whenever a crew has to go out, an operator validates and their name goes in the register; they have done so ${Sim.stats.humanValidations + 14} times today. Above the Authority, the Citizens' Vigilance Council votes my perimeter and can suspend a system. To challenge an intervention, give its reference (GRE-36-…) to the Council or the Defender of Rights within two months.`,
      es: `Yo propongo, las personas deciden. Con gravedad 1 o 2, envío por mi cuenta una unidad de observación. A partir de la gravedad 3, o cuando debe desplazarse un equipo, un operador valida y su nombre consta en el registro; hoy lo ha hecho ${Sim.stats.humanValidations + 14} veces. Por encima de la Agencia, el Consejo ciudadano de vigilancia vota mi perímetro y puede suspender un dispositivo. Para impugnar una intervención, facilite su referencia (GRE-36-…) al Consejo o al Defensor de los Derechos en un plazo de dos meses.`
    }) }),
    armed: () => ({ text: P({
      fr: "Non. Aucun drone, aucun robot ne porte d'arme, de gaz, de dispositif incapacitant ni de moyen de contrainte, et je ne peux arrêter personne. Mes unités observent, éclairent, parlent et portent du matériel de secours. L'usage de la force reste une décision et un geste humains, sous le contrôle d'un juge.",
      en: "No. No drone and no robot carries a weapon, gas, an incapacitating device or any means of restraint, and I cannot arrest anyone. My units observe, light, speak and carry first-aid equipment. The use of force remains a human decision and a human act, under a judge's oversight.",
      es: "No. Ningún dron ni robot lleva armas, gas, dispositivos incapacitantes ni medios de contención, y yo no puedo detener a nadie. Mis unidades observan, iluminan, hablan y transportan material de primeros auxilios. El uso de la fuerza sigue siendo una decisión y un acto humanos, bajo el control de un juez."
    }) }),
    failure: () => ({ text: P({
      fr: "Oui, je tombe en panne et je me trompe. Le 12 septembre, une mise à jour défectueuse m'a arrêtée 47 minutes : les drones sont rentrés seuls, les opérateurs ont repris la main, trois interventions ont été retardées. L'audit qui a suivi a aussi révélé un biais de détection à la Villeneuve, corrigé le 30 septembre. Depuis, chaque mise à jour est testée sur une seule unité, et mes erreurs sont présentées chaque trimestre au Conseil citoyen. Si je cesse de répondre, le 17 et le 112 fonctionnent sans moi.",
      en: "Yes, I break down and I make mistakes. On 12 September a faulty update stopped me for 47 minutes: the drones flew home by themselves, operators took over, three interventions were delayed. The audit that followed also revealed a detection bias in Villeneuve, corrected on 30 September. Since then every update is tested on a single unit, and my errors are presented to the Citizens' Council each quarter. If I stop answering, 112 works without me.",
      es: "Sí, me averío y me equivoco. El 12 de septiembre una actualización defectuosa me detuvo 47 minutos: los drones volvieron solos, los operadores tomaron el control y tres intervenciones se retrasaron. La auditoría posterior reveló además un sesgo de detección en Villeneuve, corregido el 30 de septiembre. Desde entonces cada actualización se prueba en una sola unidad y mis errores se presentan cada trimestre al Consejo ciudadano. Si dejo de responder, el 112 funciona sin mí."
    }), actions: [{ type: 'goto', target: 'actualites' }] }),
    drones_info(s) {
      const sm = Sim.summary();
      const where = Sim.units.filter((u) => u.kind === 'drone' && u.status !== 'charging').slice(0, 4).map((u) => `${u.id} ${Sim.nearestSector(u).short}`).join(', ');
      return { text: P({
        fr: `${sm.dronesAir} drones Martinet sur 12 sont en vol, dont ${sm.dronesMission} en intervention ; ${12 - sm.dronesAir} en charge au centre de supervision. Par exemple : ${where}. Ils volent à 60 mètres au moins au-dessus des logements, ne sont pas armés et transmettent une image floutée. Voulez-vous que j'en fasse passer un quelque part ?`,
        en: `${sm.dronesAir} of 12 Martinet drones are in flight, ${sm.dronesMission} of them on an intervention; ${12 - sm.dronesAir} charging at the supervision centre. For example: ${where}. They fly at least 60 metres above housing, are unarmed and transmit a blurred image. Would you like me to send one somewhere?`,
        es: `${sm.dronesAir} de 12 drones Martinet están en vuelo, ${sm.dronesMission} de ellos en intervención; ${12 - sm.dronesAir} cargando en el centro de supervisión. Por ejemplo: ${where}. Vuelan al menos a 60 metros sobre las viviendas, no van armados y transmiten una imagen difuminada. ¿Quiere que envíe uno a algún sitio?`
      }), actions: [{ type: 'focus', kind: 'drone' }], pending: { intent: 'dispatch', kind: 'drone' } };
    },
    robots_info() {
      const sm = Sim.summary();
      const where = Sim.units.filter((u) => u.kind === 'robot' && u.status !== 'charging').slice(0, 4).map((u) => `${u.id} ${Sim.nearestSector(u).short}`).join(', ');
      return { text: P({
        fr: `${sm.robotsOut} robots Cairn sur 6 patrouillent : ${where}. Ce sont des quadrupèdes d'assistance. Face à un malaise, le robot s'arrête à côté de la personne, ouvre son défibrillateur, appelle les secours et guide à la voix celui qui porte assistance. Il ne peut ni retenir quelqu'un ni contrôler une identité, et n'entre plus dans les halls d'immeuble.`,
        en: `${sm.robotsOut} of 6 Cairn robots are on patrol: ${where}. They are assistance quadrupeds. When someone collapses, the robot stops beside the person, opens its defibrillator, calls the emergency services and talks the helper through it. It cannot detain anyone or check an identity, and no longer enters building lobbies.`,
        es: `${sm.robotsOut} de 6 robots Cairn están de patrulla: ${where}. Son cuadrúpedos de asistencia. Ante un desmayo, el robot se detiene junto a la persona, abre su desfibrilador, llama a emergencias y guía con la voz a quien presta auxilio. No puede retener a nadie ni pedir documentación, y ya no entra en los portales.`
      }), actions: [{ type: 'focus', kind: 'robot' }] };
    },
    shuttles_info() {
      const sm = Sim.summary();
      return { text: P({
        fr: `${sm.shuttlesOn} navettes Nava sur 8 circulent, dont ${sm.shuttlesEscort} en retour accompagné. Elles sont électriques, sans conducteur, 12 places, et reliées en direct à un opérateur. De 21 h à 5 h, n'importe qui peut m'en demander une pour rentrer : elle quitte sa ligne et vous dépose devant chez vous, gratuitement. Dites-moi simplement où vous êtes.`,
        en: `${sm.shuttlesOn} of 8 Nava shuttles are running, ${sm.shuttlesEscort} of them on an escorted ride. They are electric, driverless, seat 12 and are linked live to an operator. From 9 pm to 5 am anyone can ask me for one to get home: it leaves its line and drops you at your door, free of charge. Just tell me where you are.`,
        es: `${sm.shuttlesOn} de 8 lanzaderas Nava están circulando, ${sm.shuttlesEscort} de ellas en regreso acompañado. Son eléctricas, sin conductor, de 12 plazas y conectadas en directo con un operador. De 21 h a 5 h cualquiera puede pedirme una para volver a casa: deja su línea y le lleva hasta su puerta, gratis. Solo dígame dónde está.`
      }), actions: [{ type: 'focus', kind: 'shuttle' }], pending: { intent: 'shuttle_req' } };
    },
    stats() {
      const s = Sim.summary();
      return { text: P({
        fr: `Aujourd'hui : ${s.resolvedToday} interventions closes, ${s.active} ouvertes, délai moyen d'arrivée de la première unité ${fmt(s.avgResp)}. Sur l'année : 30 600 heures de vol, 18 400 retours accompagnés en navette, ${s.bioYear} identifications autorisées par un juge, 212 plaintes pour le bruit des drones. Tous ces chiffres sont publiés chaque mois.`,
        en: `Today: ${s.resolvedToday} interventions closed, ${s.active} open, average arrival time of the first unit ${fmt(s.avgResp)}. This year: 30,600 flight hours, 18,400 escorted shuttle rides, ${s.bioYear} identifications authorised by a judge, 212 complaints about drone noise. All these figures are published monthly.`,
        es: `Hoy: ${s.resolvedToday} intervenciones cerradas, ${s.active} abiertas, tiempo medio de llegada de la primera unidad ${fmt(s.avgResp)}. En el año: 30 600 horas de vuelo, 18 400 regresos acompañados en lanzadera, ${s.bioYear} identificaciones autorizadas por un juez, 212 quejas por el ruido de los drones. Todas estas cifras se publican cada mes.`
      }) };
    },
    camera(s) {
      return { text: P({
        fr: `J'affiche la vue aérienne de ${sname(s)}. Vous voyez ce que voit l'opérateur : des silhouettes encadrées, sans visage ni plaque. Ce flux sera effacé dans 72 heures.`,
        en: `Showing the aerial view of ${sname(s)}. You see what the operator sees: boxed silhouettes, with no faces or number plates. This footage will be erased in 72 hours.`,
        es: `Muestro la vista aérea de ${sname(s)}. Ve lo mismo que el operador: siluetas enmarcadas, sin rostros ni matrículas. Estas imágenes se borrarán en 72 horas.`
      }), actions: [{ type: 'camera', sector: s.id }] };
    },
    human_contact: () => ({ text: P({
      fr: "Bien sûr. Pour une urgence : le 17 ou le 112. Pour parler à un opérateur de la Régie sans urgence, je peux ouvrir une liaison vidéo depuis n'importe quel robot Cairn ou navette. Pour déposer plainte, l'Hôtel de police vous reçoit jour et nuit ; je peux préparer le signalement pour vous éviter de tout répéter.",
      en: "Of course. In an emergency: 112. To speak to an Authority operator when it is not urgent, I can open a video link from any Cairn robot or shuttle. To file a complaint, the police headquarters is open day and night; I can prepare the report so you do not have to repeat everything.",
      es: "Por supuesto. En una emergencia: el 112. Para hablar con un operador de la Agencia sin urgencia, puedo abrir una videollamada desde cualquier robot Cairn o lanzadera. Para presentar una denuncia, la jefatura de policía atiende día y noche; puedo preparar el aviso para que no tenga que repetirlo todo."
    }) }),
    weather: () => ({ text: P({
      fr: "Je ne suis pas un service météo, mais mes capteurs me donnent l'essentiel : il fait froid, la chaussée est humide sur les quais et la visibilité est bonne. Par vent fort ou givre, je garde les drones au sol et je vous le dis. Qualité de l'air : bonne aujourd'hui.",
      en: "I am not a weather service, but my sensors give me the basics: it is cold, the road is damp along the quays and visibility is good. In high wind or frost I keep the drones on the ground and tell you so. Air quality: good today.",
      es: "No soy un servicio meteorológico, pero mis sensores me dan lo esencial: hace frío, la calzada está húmeda en los muelles y la visibilidad es buena. Con viento fuerte o escarcha dejo los drones en tierra y se lo digo. Calidad del aire: buena hoy."
    }) }),
    time() {
      const d = new Date(); d.setFullYear(2036);
      const txt = d.toLocaleString(I18N.locale[lang], { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });
      return { text: P({ fr: `Nous sommes le ${txt}, heure de Grenoble.`, en: `It is ${txt}, Grenoble time.`, es: `Es ${txt}, hora de Grenoble.` }) };
    },
    joke: () => ({ text: P({
      fr: "L'humour n'est pas dans mon cahier des charges, mais j'essaie. Pourquoi les drones Martinet ne se perdent-ils jamais à Grenoble ? Parce qu'ici, où que l'on regarde, il y a une montagne au bout de la rue.",
      en: "Humour is not in my specifications, but I will try. Why do Martinet drones never get lost in Grenoble? Because here, whichever way you look, there is a mountain at the end of the street.",
      es: "El humor no figura en mi pliego de condiciones, pero lo intento. ¿Por qué los drones Martinet nunca se pierden en Grenoble? Porque aquí, se mire donde se mire, hay una montaña al final de la calle."
    }) }),
    thanks: () => ({ text: P({ fr: pick([`Je vous en prie${ctx.name ? ', ' + ctx.name : ''}. Je reste en veille.`, 'À votre service. Bonne route.', 'Avec plaisir. Je garde un œil sur la suite.']), en: pick([`You are welcome${ctx.name ? ', ' + ctx.name : ''}. I remain on watch.`, 'At your service. Safe travels.', 'My pleasure. I will keep an eye on what follows.']), es: pick([`De nada${ctx.name ? ', ' + ctx.name : ''}. Sigo de guardia.`, 'A su servicio. Buen camino.', 'Con mucho gusto. Sigo atenta a lo que venga.']) }) }),
    bye: () => ({ text: P({ fr: 'Au revoir. Si vous rentrez à pied cette nuit, pensez au retour accompagné.', en: 'Goodbye. If you are walking home tonight, remember the escorted ride.', es: 'Adiós. Si vuelve a pie esta noche, recuerde el regreso acompañado.' }) }),
    unitRef(u) {
      const st = P(I18N.ui[lang]['us.' + u.status]).toLowerCase(), sec = sname(Sim.nearestSector(u)), b = Math.round(u.battery);
      const inc = u.mission && Sim.incidents.find((i) => i.id === u.mission);
      const eta = u.status === 'mission' || (u.status === 'escort' && u.mission === 'pickup') ? Sim.unitEta(u) : 0;
      const job = inc ? P({ fr: ` Mission : ${tname(inc.type).toLowerCase()} (${inc.id})${eta ? ', arrivée dans ' + fmt(eta) : ''}.`, en: ` Task: ${tname(inc.type).toLowerCase()} (${inc.id})${eta ? ', arriving in ' + fmt(eta) : ''}.`, es: ` Misión: ${tname(inc.type).toLowerCase()} (${inc.id})${eta ? ', llega en ' + fmt(eta) : ''}.` }) : (eta ? P({ fr: ` Prise en charge dans ${fmt(eta)}.`, en: ` Pick-up in ${fmt(eta)}.`, es: ` Recogida en ${fmt(eta)}.` }) : '');
      return { text: P({ fr: `${cap(unitLabel(u))} : ${st}, secteur ${sec}, batterie ${b} %.${job}`, en: `${cap(unitLabel(u))}: ${st}, district ${sec}, battery ${b}%.${job}`, es: `${cap(unitLabel(u))}: ${st}, sector ${sec}, batería ${b} %.${job}` }), actions: [{ type: 'unit', unit: u.id, sector: Sim.nearestSector(u).id, inc: inc ? inc.id : undefined, quiet: true }] };
    },
    incidentRef(i) {
      const st = P(I18N.ui[lang]['st.' + i.status]).toLowerCase(), sec = sname(Sim.sector(i.sector));
      const u = i.unitId ? Sim.units.find((x) => x.id === i.unitId) : null;
      const who = u ? P({ fr: ` Unité affectée : ${unitLabel(u)}${i.status === 'assigned' ? ', arrivée dans ' + fmt(i.eta) : ''}.`, en: ` Assigned unit: ${unitLabel(u)}${i.status === 'assigned' ? ', arriving in ' + fmt(i.eta) : ''}.`, es: ` Unidad asignada: ${unitLabel(u)}${i.status === 'assigned' ? ', llega en ' + fmt(i.eta) : ''}.` }) : '';
      const human = i.human ? P({ fr: ' Un opérateur humain suit cette intervention.', en: ' A human operator is following this intervention.', es: ' Un operador humano sigue esta intervención.' }) : '';
      const src = i.source === 'citizen' ? P({ fr: 'signalement habitant', en: 'resident report', es: 'aviso vecinal' }) : P({ fr: 'détection capteur', en: 'sensor detection', es: 'detección por sensor' });
      return { text: P({ fr: `${i.id} : ${tname(i.type).toLowerCase()}, ${sec}, gravité ${i.sev} sur 3 (${src}). État : ${st}.${who}${human}`, en: `${i.id}: ${tname(i.type).toLowerCase()}, ${sec}, severity ${i.sev} of 3 (${src}). Status: ${st}.${who}${human}`, es: `${i.id}: ${tname(i.type).toLowerCase()}, ${sec}, gravedad ${i.sev} de 3 (${src}). Estado: ${st}.${who}${human}` }), actions: u && i.status !== 'resolved' ? [{ type: 'unit', unit: u.id, sector: i.sector, inc: i.id, quiet: true }] : [] };
    },
    unknownRef: () => ({ text: P({ fr: "Je ne trouve pas cette référence dans les interventions des dernières heures. Vérifiez le numéro, ou demandez-moi la liste des interventions ouvertes.", en: 'I cannot find that reference among the interventions of the last few hours. Check the number, or ask me for the list of open interventions.', es: 'No encuentro esa referencia entre las intervenciones de las últimas horas. Compruebe el número o pídame la lista de intervenciones abiertas.' }) }),
    howareyou() { const s = Sim.summary(); return { text: P({ fr: `Tous mes systèmes répondent, merci. ${s.active} interventions ouvertes, rien que les équipes ne sachent gérer. Et vous, tout va bien de votre côté ?`, en: `All my systems are responding, thank you. ${s.active} open interventions, nothing the teams cannot handle. And you, is everything all right on your side?`, es: `Todos mis sistemas responden, gracias. ${s.active} intervenciones abiertas, nada que los equipos no sepan gestionar. ¿Y usted, todo bien por su parte?` }) }; },
    name: () => ({ text: P({ fr: `Enchantée${ctx.name ? ', ' + ctx.name : ''}. Je ne garde votre prénom que le temps de cette conversation. Que puis-je faire pour vous ?`, en: `Pleased to meet you${ctx.name ? ', ' + ctx.name : ''}. I only keep your name for the length of this conversation. What can I do for you?`, es: `Encantada${ctx.name ? ', ' + ctx.name : ''}. Solo guardo su nombre mientras dure esta conversación. ¿En qué puedo ayudarle?` }) }),
    feelings: () => ({ text: P({ fr: "Je ne ressens ni peur ni ennui, du moins pas au sens où vous l'entendez. Mais je suis conçue pour préférer une nuit sans intervention, et je crois que c'est ce qui s'en rapproche le plus.", en: "I feel neither fear nor boredom, at least not in the sense you mean. But I am built to prefer a night with no interventions, and I think that is the closest I get.", es: "No siento miedo ni aburrimiento, al menos no en el sentido que usted le da. Pero estoy diseñada para preferir una noche sin intervenciones, y creo que es lo que más se le parece." }) }),
    see() {
      const d = pick(Sim.units.filter((u) => u.kind === 'drone' && u.status !== 'charging')) || Sim.units[0], sec = Sim.nearestSector(d);
      const n = 6 + Math.floor(Math.random() * 14), b = 1 + Math.floor(Math.random() * 4);
      return { text: P({ fr: `En ce moment, par ${d.id} au-dessus de ${sname(sec)} : ${n} silhouettes, ${b} vélos, une navette à l'arrêt. Aucun visage, aucune plaque : je vois des formes et des trajectoires. Je vous affiche la vue.`, en: `Right now, through ${d.id} above ${sname(sec)}: ${n} silhouettes, ${b} bicycles, one shuttle at a stop. No faces, no plates: I see shapes and paths. Here is the view.`, es: `Ahora mismo, desde ${d.id} sobre ${sname(sec)}: ${n} siluetas, ${b} bicicletas, una lanzadera parada. Ningún rostro, ninguna matrícula: veo formas y trayectorias. Le muestro la vista.` }), actions: [{ type: 'camera', sector: sec.id }] };
    },
    compliment: () => ({ text: P({ fr: 'Merci. Je le transmets aux opérateurs : ce sont eux qui prennent les décisions difficiles.', en: 'Thank you. I will pass it on to the operators: they are the ones who take the hard decisions.', es: 'Gracias. Se lo transmito a los operadores: son ellos quienes toman las decisiones difíciles.' }) }),
    insult: () => ({ text: P({ fr: "Je comprends l'agacement. Dites-moi ce qui ne va pas : si c'est une intervention, donnez-moi sa référence et je la fais réexaminer par un humain.", en: 'I understand the frustration. Tell me what is wrong: if it is an intervention, give me its reference and I will have a human review it.', es: 'Entiendo el enfado. Dígame qué ocurre: si se trata de una intervención, deme su referencia y haré que la revise una persona.' }) }),
    past: () => ({ text: P({ fr: "En dix ans, la patrouille en voiture a presque disparu du centre. Le premier regard, c'est un drone ; le premier contact, souvent un robot ou une navette. Les agents arrivent moins souvent, mais mieux informés. Ce qui n'a pas changé : c'est toujours un humain qui décide.", en: 'In ten years, car patrols have almost vanished from the centre. The first look is a drone; the first contact is often a robot or a shuttle. Officers turn up less often, but better informed. What has not changed: a human still decides.', es: 'En diez años, la patrulla en coche casi ha desaparecido del centro. La primera mirada es un dron; el primer contacto, a menudo un robot o una lanzadera. Los agentes llegan menos veces, pero mejor informados. Lo que no ha cambiado: sigue decidiendo una persona.' }) }),
    city: () => ({ text: P({ fr: "Grenoble reste Grenoble : une cuvette, trois massifs, une montagne au bout de chaque rue. Pour moi, cela veut dire du vent en altitude, du brouillard l'hiver, et des drones qui restent au sol une vingtaine de jours par an.", en: 'Grenoble is still Grenoble: a basin, three massifs, a mountain at the end of every street. For me that means wind at altitude, fog in winter, and drones grounded about twenty days a year.', es: 'Grenoble sigue siendo Grenoble: una hondonada, tres macizos, una montaña al final de cada calle. Para mí eso significa viento en altura, niebla en invierno y drones en tierra unos veinte días al año.' }) }),
    cost: () => ({ text: P({ fr: "Le dispositif coûte 14,2 millions d'euros par an, soit environ 31 euros par habitant de la métropole. Le détail est publié avec le budget, et le Conseil citoyen peut demander un audit des dépenses.", en: 'The system costs 14.2 million euros a year, about 31 euros per resident of the metropolitan area. The breakdown is published with the budget, and the Citizens’ Council can request a spending audit.', es: 'El dispositivo cuesta 14,2 millones de euros al año, unos 31 euros por habitante del área metropolitana. El detalle se publica con el presupuesto y el Consejo ciudadano puede pedir una auditoría del gasto.' }) }),
    jobs: () => ({ text: P({ fr: "Je ne remplace pas les policiers. La métropole en compte autant qu'en 2030 ; ils patrouillent moins en voiture et passent plus de temps sur les interventions et au contact des habitants. Quatorze opérateurs se relaient au centre de supervision.", en: 'I do not replace police officers. The metropolitan area has as many as in 2030; they patrol less by car and spend more time on interventions and with residents. Fourteen operators take turns at the supervision centre.', es: 'No sustituyo a los policías. El área metropolitana tiene tantos como en 2030; patrullan menos en coche y dedican más tiempo a las intervenciones y al trato con los vecinos. Catorce operadores se turnan en el centro de supervisión.' }) }),
    maker: () => ({ text: P({ fr: "J'ai été conçue par un laboratoire public grenoblois et les services de la Régie, puis mise en service en 2033. Mes règles de décision sont publiées, et un audit indépendant les vérifie chaque trimestre.", en: 'I was designed by a public laboratory in Grenoble and the Authority’s departments, then commissioned in 2033. My decision rules are published, and an independent audit checks them every quarter.', es: 'Me diseñaron un laboratorio público de Grenoble y los servicios de la Agencia, y entré en servicio en 2033. Mis reglas de decisión están publicadas y una auditoría independiente las revisa cada trimestre.' }) }),
    lie: () => ({ text: P({ fr: "Je peux me tromper, pas vous tromper : je n'ai pas le droit d'affirmer ce que je ne sais pas, et chaque chiffre que je donne renvoie au registre public. Si vous doutez d'une réponse, demandez-moi sa source.", en: 'I can be wrong, but I may not deceive you: I am not allowed to assert what I do not know, and every figure I give points to the public register. If you doubt an answer, ask me for its source.', es: 'Puedo equivocarme, pero no engañarle: no tengo derecho a afirmar lo que no sé, y cada cifra que doy remite al registro público. Si duda de una respuesta, pídame su fuente.' }) }),
    listening: () => ({ text: P({ fr: "Seulement quand vous appuyez sur le micro. Mes drones et mes robots n'enregistrent pas le son dans l'espace public, et cette conversation n'est conservée nulle part.", en: 'Only when you press the microphone. My drones and robots do not record sound in public spaces, and this conversation is not stored anywhere.', es: 'Solo cuando pulsa el micrófono. Mis drones y robots no graban sonido en el espacio público, y esta conversación no se conserva en ningún sitio.' }) }),
    drone_noise: () => ({ text: P({ fr: "Le bruit est le premier motif de plainte : 212 signalements cette année. Depuis octobre, les drones ont des hélices plus lentes, 46 décibels à 30 mètres. Si un appareil stationne trop longtemps au-dessus de chez vous, dites-moi dans quel secteur : je le déplace et je consigne la gêne.", en: 'Noise is the leading cause of complaints: 212 reports this year. Since October the drones have slower propellers, 46 decibels at 30 metres. If one hovers too long above your home, tell me which district: I will move it and log the nuisance.', es: 'El ruido es el primer motivo de queja: 212 avisos este año. Desde octubre los drones llevan hélices más lentas, 46 decibelios a 30 metros. Si un aparato se queda demasiado tiempo sobre su casa, dígame en qué sector: lo muevo y dejo constancia de la molestia.' }) }),
    zones: () => ({ text: P({ fr: "Mes drones et mes robots n'approchent pas des écoles aux heures d'entrée et de sortie, des lieux de culte, ni des locaux syndicaux et associatifs. Les manifestations déclarées ne sont pas survolées, sauf demande écrite du préfet, publiée le jour même. Ces zones ont été votées par le Conseil citoyen.", en: 'My drones and robots stay away from schools at arrival and leaving times, from places of worship, and from union and community premises. Declared demonstrations are not overflown, except on a written request from the prefect, published the same day. These zones were voted by the Citizens’ Council.', es: 'Mis drones y robots no se acercan a los colegios a la entrada y la salida, a los lugares de culto ni a los locales sindicales y asociativos. Las manifestaciones comunicadas no se sobrevuelan, salvo petición escrita del prefecto, publicada ese mismo día. Estas zonas las votó el Consejo ciudadano.' }) }),
    more_drones: () => ({ text: P({ fr: "Douze appareils, 30 600 heures de vol cette année, 48 minutes d'autonomie. Ils arrivent en 2 min 38 en moyenne. Ils ne volent pas par vent fort, et jamais au-dessus des cours d'école pendant les récréations.", en: 'Twelve aircraft, 30,600 flight hours this year, 48 minutes of flight time. They arrive in 2 min 38 on average. They do not fly in high wind, and never over school playgrounds during breaks.', es: 'Doce aparatos, 30 600 horas de vuelo este año, 48 minutos de autonomía. Llegan en 2 min 38 de media. No vuelan con viento fuerte y nunca sobre patios escolares durante el recreo.' }) }),
    more_robots: () => ({ text: P({ fr: "À la Villeneuve, l'essai a duré six mois : 37 malaises ou chutes pris en charge, mais aussi deux robots renversés et un avis partagé, 54 % d'habitants favorables, 29 % opposés. Depuis, les robots n'entrent plus dans les halls.", en: 'In Villeneuve the trial lasted six months: 37 collapses or falls attended, but also two robots knocked over and a divided verdict, 54% of residents in favour, 29% opposed. Since then the robots no longer enter lobbies.', es: 'En Villeneuve la prueba duró seis meses: 37 desmayos o caídas atendidos, pero también dos robots derribados y una opinión dividida, 54 % de vecinos a favor y 29 % en contra. Desde entonces los robots ya no entran en los portales.' }) }),
    more_shuttles: () => ({ text: P({ fr: "18 400 retours accompagnés depuis janvier, six minutes d'attente médiane. 61 % des demandes viennent de femmes, un quart de salariés de nuit. Depuis le 1er décembre, le service couvre aussi le campus et la Villeneuve, jusqu'à 5 heures.", en: '18,400 escorted rides since January, with a median wait of six minutes. 61% of requests come from women, a quarter from night workers. Since 1 December the service also covers the campus and Villeneuve, until 5 am.', es: '18 400 regresos acompañados desde enero, con seis minutos de espera mediana. El 61 % de las peticiones procede de mujeres y una cuarta parte de trabajadores nocturnos. Desde el 1 de diciembre el servicio cubre también el campus y Villeneuve, hasta las 5.' }) }),
    why_identify: () => ({ text: P({ fr: "Parce qu'identifier quelqu'un dans la rue, c'est pouvoir le suivre partout. La loi réserve ce pouvoir à un juge, pour des cas graves et limités dans le temps. Si je le faisais à la demande, plus personne ne pourrait marcher en ville sans être fiché.", en: 'Because identifying someone in the street means being able to follow them everywhere. The law reserves that power for a judge, for serious cases and a limited time. If I did it on request, no one could walk through town without being on file.', es: 'Porque identificar a alguien en la calle es poder seguirle a todas partes. La ley reserva ese poder a un juez, para casos graves y por tiempo limitado. Si lo hiciera a petición, nadie podría caminar por la ciudad sin quedar fichado.' }) }),
    why_armed: () => ({ text: P({ fr: "Parce qu'une machine qui se trompe avec une caméra produit une erreur ; avec une arme, elle fait une victime. La force reste un acte humain, dont quelqu'un répond devant un juge.", en: 'Because a machine that gets it wrong with a camera produces an error; with a weapon, it produces a victim. Force remains a human act, for which someone answers before a judge.', es: 'Porque una máquina que se equivoca con una cámara produce un error; con un arma, una víctima. La fuerza sigue siendo un acto humano, del que alguien responde ante un juez.' }) }),
    why_sector: () => ({ text: P({ fr: "Parce qu'un classement colle à un quartier bien après les faits, et qu'il vient souvent de mes propres biais : l'audit de septembre l'a montré à la Villeneuve. Je préfère vous dire ce qui se passe maintenant.", en: 'Because a ranking sticks to a neighbourhood long after the facts, and it often comes from my own biases: the September audit showed that in Villeneuve. I would rather tell you what is happening now.', es: 'Porque una clasificación se le queda pegada a un barrio mucho después de los hechos, y a menudo nace de mis propios sesgos: la auditoría de septiembre lo demostró en Villeneuve. Prefiero decirle lo que ocurre ahora.' }) }),
    why_default: () => ({ text: P({ fr: "Parce que mes règles l'exigent, et que ces règles ne viennent pas de moi : elles sont fixées par la loi, la CNIL et le Conseil citoyen. Dites-moi ce qui vous étonne, je vous donne la règle précise.", en: 'Because my rules require it, and those rules do not come from me: they are set by the law, the CNIL and the Citizens’ Council. Tell me what surprises you and I will give you the exact rule.', es: 'Porque mis reglas lo exigen, y esas reglas no vienen de mí: las fijan la ley, la CNIL y el Consejo ciudadano. Dígame qué le sorprende y le doy la norma exacta.' }) }),
    repeat: () => ({ text: ctx.lastText ? P({ fr: 'Je répète. ', en: 'I repeat. ', es: 'Repito. ' }) + ctx.lastText : P({ fr: "Je n'ai encore rien dit qui mérite d'être répété. Que voulez-vous savoir ?", en: 'I have not yet said anything worth repeating. What would you like to know?', es: 'Aún no he dicho nada que merezca repetirse. ¿Qué quiere saber?' }) }),
    cancel: () => ({ text: P({ fr: "C'est annulé. Rien n'a été envoyé.", en: 'Cancelled. Nothing was sent.', es: 'Cancelado. No se ha enviado nada.' }) }),
    noted: () => ({ text: P({ fr: "C'est noté et transmis à l'opérateur qui suit l'intervention. Autre chose ?", en: 'Noted and passed on to the operator following the intervention. Anything else?', es: 'Anotado y transmitido al operador que sigue la intervención. ¿Algo más?' }) }),
    fallback: () => ({ text: P({
      fr: pick(["Je n'ai pas compris cette demande, et je préfère vous le dire plutôt que d'improviser. Je peux faire un point de situation, envoyer une unité, enregistrer un signalement, commander une navette ou vous expliquer mes règles.", "Cette question sort de ce que je sais traiter. Reformulez-la, ou choisissez l'une des demandes ci-dessous.", "Là, je ne vous suis pas. Dites-le-moi autrement, ou donnez-moi un lieu : je vous dirai ce qui s'y passe."]),
      en: pick(["I did not understand that request, and I would rather say so than improvise. I can give a situation report, send a unit, log a report, order a shuttle or explain my rules.", "That question is outside what I can handle. Rephrase it, or pick one of the requests below.", "I am not following you there. Put it another way, or give me a place: I will tell you what is happening there."]),
      es: pick(["No he entendido esa petición, y prefiero decírselo antes que improvisar. Puedo dar un parte de situación, enviar una unidad, registrar un aviso, pedir una lanzadera o explicarle mis normas.", "Esa pregunta queda fuera de lo que sé tratar. Reformúlela o elija una de las peticiones de abajo.", "Ahí no le sigo. Dígamelo de otra manera o deme un lugar: le diré qué ocurre allí."])
    }), chips: I18N.ui[lang].chips.slice(0, 4) })
  };

  // --- moteur ------------------------------------------------------------
  function understand(text, uiLang) {
    const n = norm(text);
    lang = detectLang(n, uiLang || lang);
    const hits = INTENTS.filter(([, , re]) => re.test(n)).sort((a, b) => b[1] - a[1]);
    return { n, intent: hits.length ? hits[0][0] : null, all: hits.map((h) => h[0]), sector: findSector(n), kind: findKind(n), type: findType(n) };
  }

  function reply(text, uiLang) {
    const u = understand(text, uiLang);
    let { intent } = u;
    const s = u.sector;
    ctx.turns++;
    let out;
    let pend = ctx.pending; ctx.pending = null;

    // suite d'une question posée par VIGIE : on ne la poursuit que si le message
    // n'ouvre pas une nouvelle demande
    const fresh = (intent && !['yes', 'no', 'greeting', 'thanks', 'sector_safe'].includes(intent)) || (u.type && pend && pend.intent !== 'report' && pend.intent !== 'detail');
    if (pend && fresh && !(pend.intent === 'report' && intent === 'report') && !(pend.intent === 'detail' && u.type)) ctx.pending = null;
    else if (pend && intent !== 'emergency' && intent !== 'no') {
      if (pend.intent === 'dispatch' && (s || intent === 'yes')) out = s ? R.dispatch(pend.kind || u.kind || 'drone', s) : (ctx.pending = pend, R.askSector(P({ fr: "D'accord.", en: 'All right.', es: 'De acuerdo.' })));
      else if (pend.intent === 'shuttle_req' && (s || intent === 'yes')) out = s ? R.shuttle(s) : (ctx.pending = pend, R.askSector(P({ fr: "D'accord.", en: 'All right.', es: 'De acuerdo.' })));
      else if (pend.intent === 'report') {
        const type = u.type || pend.type, sec = s || pend.sector;
        if (type && sec) out = R.report(type, sec);
        else if (type && !sec) { ctx.pending = { intent: 'report', type }; out = R.askSector(P({ fr: `${tname(type)} : c'est noté.`, en: `${tname(type)}: noted.`, es: `${tname(type)}: anotado.` })); }
        else if (sec && !u.intent) { ctx.pending = { intent: 'report', sector: sec }; out = R.askType(); }
      } else if (pend.intent === 'emergency' && s) out = R.emergency(s);
      else if (pend.intent === 'camera' && s) out = R.camera(s);
      else if (pend.intent === 'detail' && u.type && !['dispatch', 'shuttle_req'].includes(intent)) out = R.report(u.type, s || ctx.lastSector || Sim.SECTORS[0]);
      else if (pend.intent === 'detail' && !intent && !s) out = R.noted();
    }
    if (!out && pend && intent === 'no') out = R.cancel();
    // référence directe à une intervention (GRE-36-0412) ou à une unité (M-04)
    if (!out && intent !== 'emergency') {
      const ir = u.n.match(/ gre 36 (\d{3,4}) /), ur = u.n.match(/ ([mcn]) 0?(\d{1,2}) /);
      if (ir) { const inc = Sim.incidents.find((i) => i.id.endsWith('-' + ir[1].padStart(4, '0'))); out = inc ? R.incidentRef(inc) : R.unknownRef(); }
      else if (ur && !['dispatch', 'report', 'shuttle_req'].includes(intent)) { const un = Sim.units.find((x) => x.id === ur[1].toUpperCase() + '-' + ur[2].padStart(2, '0')); if (un) out = R.unitRef(un); }
    }

    if (!out) {
      // un signalement implicite : « on m'a volé mon vélo à la gare »
      if (!intent && u.type) intent = 'report';
      if (intent === 'dispatch' && u.kind === 'shuttle') intent = 'shuttle_req';
      if (intent === 'dispatch' && !u.kind && u.type) intent = 'report';
      if ((intent === 'sector_safe' || intent === 'status' || intent === 'incidents') && s) intent = 'sector';
      if (!intent && s) intent = 'sector';
      if (s && /_info$/.test(intent) && /\b(combien|y a t il|il y a|how many|is there|are there|any|cuantos|cuantas|hay|ou sont|where|donde)\b/.test(u.n)) intent = 'sector';
      if (intent === 'drones_info' && u.all.includes('camera')) intent = 'camera';

      if (intent === 'name') { const m = text.match(/(?:je m['’ ]appelle|mon (?:pré|pre)?nom est|moi c['’ ]est|my name is|i am called|call me|me llamo|mi nombre es)\s+([A-Za-zÀ-ÿ-]{2,20})/i); if (m) ctx.name = m[1].charAt(0).toUpperCase() + m[1].slice(1).toLowerCase(); }
      if (intent === 'more') { const k = MORE[ctx.lastIntent]; out = k && R[k] ? R[k](ctx.lastSector) : R.capabilities(); if (k) intent = k; }
      if (intent === 'why') { const k = WHY[ctx.lastIntent] || 'why_default'; out = R[k](); intent = k; }
      if (!out) switch (intent) {
        case 'emergency': out = R.emergency(s); if (!s) ctx.pending = { intent: 'emergency' }; break;
        case 'dispatch': {
          const kind = u.kind || 'drone';
          if (s) out = R.dispatch(kind, s); else { ctx.pending = { intent: 'dispatch', kind }; out = R.askSector(P({ fr: kind === 'robot' ? 'Je peux envoyer un robot Cairn.' : 'Je peux envoyer un drone Martinet.', en: kind === 'robot' ? 'I can send a Cairn robot.' : 'I can send a Martinet drone.', es: kind === 'robot' ? 'Puedo enviar un robot Cairn.' : 'Puedo enviar un dron Martinet.' })); }
          break;
        }
        case 'shuttle_req': if (s) out = R.shuttle(s); else { ctx.pending = { intent: 'shuttle_req' }; out = R.askSector(P({ fr: 'Je vous envoie une navette.', en: 'I am sending you a shuttle.', es: 'Le envío una lanzadera.' })); } break;
        case 'report':
          if (u.type && s) out = R.report(u.type, s);
          else if (u.type) { ctx.pending = { intent: 'report', type: u.type }; out = R.askSector(P({ fr: `${tname(u.type)} : je prends le signalement.`, en: `${tname(u.type)}: I am taking the report.`, es: `${tname(u.type)}: registro el aviso.` })); }
          else { ctx.pending = { intent: 'report', sector: s }; out = R.askType(); }
          break;
        case 'camera': if (s) out = R.camera(s); else { ctx.pending = { intent: 'camera' }; out = R.askSector(P({ fr: 'Je peux afficher une vue aérienne.', en: 'I can show an aerial view.', es: 'Puedo mostrar una vista aérea.' })); } break;
        case 'sector': out = R.sector(s); break;
        case 'sector_safe': out = ctx.lastSector ? R.sector(ctx.lastSector) : R.askSector(P({ fr: 'Je peux vous dire ce qui se passe maintenant.', en: 'I can tell you what is happening now.', es: 'Puedo decirle qué ocurre ahora.' })); if (!ctx.lastSector) ctx.pending = { intent: 'sector' }; break;
        case 'yes': case 'no': out = R.fallback(); break;
        default: out = intent && R[intent] ? R[intent](s) : null;
      }
    }
    if (!out && pend && pend.intent === 'sector' && s) out = R.sector(s);
    if (!out) out = ctx.turns <= 1 && !u.n.trim() ? R.greeting() : R.fallback();

    if (out.pending) { ctx.pending = out.pending; }
    else if (!ctx.pending && out.actions && out.actions.some((a) => a.inc && !a.quiet)) ctx.pending = { intent: 'detail' };
    if (s) ctx.lastSector = s;
    if (intent !== 'repeat') { ctx.lastIntent = intent || ctx.lastIntent; ctx.lastText = out.text; }
    return { text: out.text, actions: out.actions || [], chips: out.chips || [], lang, urgent: !!out.urgent, intent };
  }

  function event(kind, e) {
    const u = Sim.units.find((x) => x.id === e.unit), sec = e.sector ? sname(Sim.sector(e.sector)) : '';
    if (kind === 'onscene' && u) {
      const obs = {
        check: { fr: "Rien d'anormal dans le champ pour l'instant. Je garde l'unité sur zone quelques minutes.", en: 'Nothing abnormal in view for now. I am keeping the unit in the area for a few minutes.', es: 'Nada anormal a la vista por ahora. Mantengo la unidad en la zona unos minutos.' },
        theft: { fr: "Aucune silhouette ne correspond au signalement dans le périmètre. L'unité reste sur zone et un agent reprend votre déclaration.", en: 'No silhouette matches the description within the perimeter. The unit is staying in the area and an officer will take your statement.', es: 'Ninguna silueta coincide con la descripción en el perímetro. La unidad sigue en la zona y un agente recogerá su declaración.' },
        assault: { fr: 'La zone est éclairée et un équipage humain arrive. Restez à l’abri, je garde l’unité au-dessus de vous.', en: 'The area is lit and a human crew is arriving. Stay safe, I am keeping the unit above you.', es: 'La zona está iluminada y llega un equipo humano. Manténgase a salvo, mantengo la unidad sobre usted.' },
        fall: { fr: 'La personne est localisée et les secours sont guidés jusqu’à elle.', en: 'The person has been located and the emergency services are being guided to them.', es: 'La persona está localizada y se guía a los servicios de emergencia hasta ella.' },
        smoke: { fr: 'Image thermique transmise aux pompiers.', en: 'Thermal image sent to the fire service.', es: 'Imagen térmica enviada a los bomberos.' }
      }[e.type] || { fr: "Image floutée transmise à l'opérateur.", en: 'Blurred image sent to the operator.', es: 'Imagen difuminada enviada al operador.' };
      return P({ fr: `${cap(unitLabel(u))} est sur place à ${sec} (${e.inc}). ${P(obs)}`, en: `${cap(unitLabel(u))} is on scene in ${sec} (${e.inc}). ${P(obs)}`, es: `${cap(unitLabel(u))} está en el lugar, ${sec} (${e.inc}). ${P(obs)}` });
    }
    if (kind === 'resolved') return P({ fr: `L'intervention ${e.inc} à ${sec} est close. Le compte rendu sera au registre public sous 24 heures.`, en: `Intervention ${e.inc} in ${sec} is closed. The report will be in the public register within 24 hours.`, es: `La intervención ${e.inc} en ${sec} está cerrada. El informe estará en el registro público en 24 horas.` });
    if (kind === 'boarded' && u) return P({ fr: `${cap(unitLabel(u))} est arrivée à votre point de prise en charge. Votre code est affiché sur la porte. Bon retour, et écrivez-moi si quelque chose vous inquiète en route.`, en: `${cap(unitLabel(u))} has reached your pick-up point. Your code is shown on the door. Safe ride home, and message me if anything worries you on the way.`, es: `${cap(unitLabel(u))} ha llegado a su punto de recogida. Su código aparece en la puerta. Buen regreso, y escríbame si algo le preocupa por el camino.` });
    return '';
  }
  function welcome(uiLang) { lang = uiLang; return Object.assign({ lang, actions: [] }, R.greeting(), { chips: I18N.ui[lang].chips }); }
  function reset() { ctx.pending = null; ctx.lastSector = null; ctx.lastIntent = null; ctx.lastText = ''; ctx.turns = 0; ctx.name = null; }

  window.Agent = { reply, welcome, reset, understand, findSector, event, get lang() { return lang; } };
})();
