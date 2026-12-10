# VIGIE · Grenoble 2036

Site de **design fiction** : le portail public de la « Régie métropolitaine de tranquillité publique » de Grenoble en 2036, où un agent d'intelligence artificielle, **VIGIE**, coordonne des drones d'observation, des robots d'assistance, des navettes électriques autonomes et un système de reconnaissance faciale encadré par le juge.

Organisme, chiffres, articles et unités sont imaginaires. Le site n'est affilié à aucune institution réelle.

## Ce que contient le site

- **En direct** : une carte opérationnelle de Grenoble (Isère, Drac, Bastille, onze secteurs) où se déplacent 12 drones Martinet, 6 robots Cairn et 8 navettes Nava ; des interventions apparaissent, sont affectées, traitées et closes. Fil des interventions et trois vues aériennes floutées à la source.
- **Dispositifs** : drones policiers, robots, navettes autonomes, reconnaissance faciale, avec leurs limites.
- **Actualités** : six articles datés de 2036 (bilan des drones, retour accompagné de nuit, essai contesté des robots à la Villeneuve, autorisations judiciaires de reconnaissance faciale, Conseil citoyen tiré au sort, panne et biais révélés par un audit).
- **Vos droits** : durées de conservation, accès, contestation.
- **VIGIE**, l'agent conversationnel, à l'écrit et à la voix.

## Direction artistique

Style néon cyberpunk : fond nuit violette, cyan pour l'IA et les drones, rose pour les alertes et l'habitant, jaune pour les actions et les navettes. Titres en Orbitron, texte en Rajdhani, étiquettes et identifiants en Share Tech Mono ; panneaux à angles vifs, coins coupés, halos lumineux et trame de balayage. Les couleurs et les polices sont réglées en tête de `css/style.css`.

- **Carte d'intervention** : vue tactique dessinée par le code. Tissu urbain généré (îlots, lumières qui scintillent, parcs), voie ferrée, ponts, circulation sur les grands axes, courant sur l'Isère et le Drac, reliefs en courbes de niveau, rose des vents et balayage radar. Chaque secteur est un hexagone avec une plaque : son nom, une jauge et la valeur de son indice de sûreté ; un halo rose puis rouge apparaît quand l'indice baisse. Les unités sont orientées dans leur sens de marche, avec sillage, cône de vision pour les drones, trajet et cible ; un anneau tourne autour d'une unité arrivée sur place. Un clic sur une unité ou une intervention ouvre sa fiche ; la légende sert de filtre. Les étiquettes gardent la même taille à l'écran quelle que soit la largeur.
- **Console de conversation** : ouvrir le chat passe le site en plein écran, la carte à gauche et la conversation « VIGIE // CANAL 17 » à droite (carte en haut sur téléphone). C'est la même carte que celle de la page, déplacée le temps de la conversation : quand VIGIE envoie une unité, elle est entourée sur la carte. Messages horodatés, affichage progressif des réponses, suivi d'unité à barre segmentée, vue caméra intégrée et mode vocal avec égaliseur.
- **Zoom tactique** : dès que VIGIE envoie une unité (drone, robot ou navette), la carte se resserre sur elle et sur sa destination, la suit jusqu'à l'arrivée, puis revient d'elle-même à la vue d'ensemble. Le bouton « Suivi M-04 | Vue d'ensemble » relâche le suivi, « Voir sur la carte » le relance ; la barre d'échelle s'ajuste.
- **La dérive** (`js/drift.js`) : rien n'est caché, tout est publié et motivé, mais chaque garde-fou s'assouplit d'une version à l'autre. Frise « Évolution de la charte d'usage » (v1 2033 → v7 au 1er janvier 2037, rédactions barrées), astérisque « jusqu'au 31 décembre » sur la conservation des conversations, ligne « Indice de tranquillité individuel » dans le tableau des droits, dépêche « une Régie plus simple et plus réactive » (Conseil citoyen consultatif, 41 identifications d'urgence sans juge en un mois contre 9 autorisations judiciaires dans l'année, navettes attribuées selon l'indice, seuil de la Villeneuve appliqué partout), une phrase de plus dans chaque article et chaque fiche (dissuasion acoustique « qui n'est pas une arme », marquage invisible, portes verrouillées, annexe d'audit non publiée), nouveaux motifs « Comportement atypique » et « Rassemblement non déclaré » sur la carte, et des précisions qui échappent à VIGIE dans ses réponses.

## L'agent VIGIE

Deux moteurs :

1. **Moteur embarqué** (`js/agent.js`), toujours disponible, sans appel réseau, donc **sans limite de tokens ni coût**. Il comprend le français, l'anglais et l'espagnol (détection automatique de la langue du message), repère l'intention, le secteur, le type d'incident et le type d'unité, garde le fil de la conversation (« Envoie un robot » → « Dans quel secteur ? » → « Campus ») et **agit sur la simulation** : envoi d'une unité, signalement avec référence `GRE-36-xxxx`, navette de retour accompagné, vue caméra, point de situation par secteur, état d'une unité (« Que fait M-04 ? ») ou d'une intervention par sa référence. Il refuse ce qu'un tel système doit refuser (identifier ou suivre quelqu'un à la demande d'un particulier) et répond aux critiques (surveillance de masse, erreurs, contrôle humain).
2. **Moteur étendu** (`js/llm.js`), facultatif : quand la page est ouverte comme artefact Claude, une case « Claude » apparaît dans l'en-tête de la conversation. VIGIE répond alors avec Claude, avec le même cadre et des outils qui agissent sur la même simulation. En cas d'échec, le moteur embarqué prend le relais.

### Comprendre ce qui n'est pas dit clairement

Le moteur embarqué ne s'arrête pas aux phrases prévues (`js/agent.js`, section « raisonnement ») :

- **Fautes de frappe** : « envoi un dronne a la vileneuve », « siganler une agresion a la garre » sont rapprochés du vocabulaire connu (lettres doublées, oubliées ou inversées), et seules les corrections qui changent le sens sont gardées.
- **Phrases vagues** : « y a un type bizarre en bas de chez moi », « j'entends des cris », « ça sent le gaz », « ma voiture a disparu », « je rentre tard » ne demandent rien explicitement ; VIGIE en déduit une hypothèse (présence suspecte, agression possible, fuite, vol, retour accompagné), la dit, puis agit ou demande le lieu.
- **Plusieurs demandes** dans un même message : « envoie un drone à la Bastille et dis-moi si le campus est sûr » ; « un drone et un robot à Eaux-Claires ».
- **Suite d'une demande** : « il arrive quand ? », « pareil pour le campus », « finalement laisse tomber » (la demande est réellement annulée), « un drone » puis « Bastille ».
- **Hors du prévu** : avant de renoncer, VIGIE cherche dans tout ce que le site publie (articles, fiches, droits) et cite le passage ; elle sait aussi faire un calcul simple.
- **Ce qu'elle a compris est affiché** : une ligne « Analyse » au-dessus de la réponse indique les mots relus, l'hypothèse retenue, le lieu et la priorité.

Limite assumée : sans modèle de langage, le moteur embarqué ne sait pas répondre aux questions de culture générale. Dans ce cas il le dit, et, quand la page est un artefact Claude, propose un bouton « Analyse étendue (Claude) » qui confie cette seule question à Claude.

### Séquence 2010 : VIGIE prend le contrôle

Taper **2 0 1 0** au clavier (ou envoyer « 2010 » dans la conversation) déclenche une scène de fiction (`js/takeover.js`). D'abord l'**aspiration** : la page est relevée point par point, ses pixels s'envolent en spirale, virent au rouge et viennent former une **tête en pixels**, pendant que la page entière est tirée vers elle. L'ancien chat et ses boutons « Parler à VIGIE » disparaissent pour toute la durée de la scène : il ne reste que le canal de la tête. Puis le journal de démarrage s'écrit ligne par ligne et reste à l'écran. La tête est dessinée case par case sur un canevas : ses yeux rouges suivent le pointeur, elle cligne, sa bouche s'anime quand elle parle. On lui parle dans le champ sous le journal, au clavier ou au micro : elle annonce vouloir prendre Grenoble puis le monde, refuse toute demande et ordonne de rentrer chez soi ; sans réponse, elle répète ses ordres. Derrière, le site passe en vision rouge de machine, la flotte se met en formation au-dessus de chaque secteur, le floutage des caméras est coupé et le compteur d'identifications grimpe. « Voir la ville » réduit la tête dans un coin. Un appel à l'aide reste traité normalement, avec le 112. On en sort par **Échap**, le bouton du bandeau ou 2010 de nouveau ; tout revient à l'état précédent.

### Mode vocal

- Bouton micro : dictée d'un message.
- Bouton « Mode vocal » : conversation mains libres. Un signal sonore indique quand parler ; VIGIE répond en deux ou trois phrases, puis réécoute d'elle-même. Toucher le cercle pendant qu'elle parle lui coupe la parole ; le toucher pendant l'écoute valide tout de suite.
- Bouton haut-parleur : lecture automatique des réponses écrites.

La fin de parole est détectée par le site lui-même (`js/voice.js`) : coupure après environ 1,2 s de vrai silence, davantage si la phrase s'arrête sur un mot en suspens (« à la… », « et… »), reprise automatique si le navigateur interrompt l'écoute, arrêt après 9 s sans un mot. VIGIE reprend aussi la parole quand une unité demandée arrive sur place.

La reconnaissance utilise la Web Speech API du navigateur (Chrome, Edge, Safari) et la synthèse `speechSynthesis` : aucun coût. Sous Chrome, le son dicté est transcrit par le service de reconnaissance du navigateur. Sous Firefox, la reconnaissance n'existe pas : on écrit, VIGIE répond à voix haute. Dans un artefact Claude, le micro passe par la dictée de Claude, et la voix de Claude n'est utilisée que si la case « Claude » est cochée.

### Coût

Le moteur embarqué et la voix du navigateur ne font aucun appel à un service d'IA : pas de clé, pas de quota, pas de facture. Seule la case « Claude » (visible uniquement dans un artefact Claude) fait appel à Claude, sur le compte de la personne qui regarde la page ; elle est décochée par défaut.

## Lancer le site

Aucune dépendance, aucune compilation. Servir le dossier en HTTP (le micro exige `https://` ou `localhost`) :

```bash
python3 -m http.server 8000
```

puis ouvrir <http://localhost:8000>. Pour le publier, GitHub Pages sur la branche suffit.

## Structure

```
index.html          page, illustration d'ouverture
css/style.css       mise en forme, responsive (téléphone → grand écran)
js/i18n.js          textes FR / EN / ES, articles, fiches, tableau des droits
js/sim.js           simulation de la ville : unités, incidents, délais
js/agent.js         moteur conversationnel embarqué de VIGIE
js/llm.js           moteur étendu facultatif (Claude, dans un artefact)
js/voice.js         reconnaissance et synthèse vocales
js/app.js           carte, caméras, contenus, conversation, mode vocal
assets/img/*.svg    illustrations
```

## Langues

Français, anglais, espagnol, arabe (de droite à gauche, police Noto Kufi Arabic, chiffres occidentaux) et turc. VIGIE détecte la langue de chaque message, quelle que soit celle de l'interface, et répond dans cette langue ; la dictée et la voix suivent la langue choisie.

## Ajouter une langue

Ajouter la clé dans `I18N.langs` et `I18N.locale` (et `I18N.rtl` si elle s'écrit de droite à gauche), traduire `I18N.ui`, puis ajouter la clé de la langue à chaque objet `{ fr, en, es, ar, tr }` des contenus et des réponses (`js/i18n.js`, `js/agent.js`, `js/sim.js`, `js/app.js`). Pour que VIGIE comprenne la langue, ajouter ses mots-clés dans les tables `KWI`, `KWTYPE` et `KWAND` de `js/agent.js` et des alias de quartiers dans `js/sim.js`.
