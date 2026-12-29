# KENOS — Roadmap V3 « The Cosmic Introspection Engine »

Alignement du manifeste V2 ([`MANIFESTE_V2.md`](MANIFESTE_V2.md)) avec
l'état réel du produit, tensions à trancher, et plan d'incréments.
Rédigé le 2026-08-31, après la passe qualité et le branchement du réel.

---

## 1. Ce que le manifeste demande — et ce qui existe déjà

| Manifeste | État | Où |
|---|---|---|
| Single Receiver (1 émetteur, 1 lecteur) | ✅ livré, prouvé cloud | `consume_echo` FOR UPDATE SKIP LOCKED, e2e 18/18 |
| Zéro égo, anonymat absolu | ✅ livré | auth anonyme, zéro profil |
| Friction volontaire (Mindful Hold) | ✅ livré | 3 s, anneau, pitch drone |
| Éphémère absolu (burn after reading) | ✅ livré | détruit dans la transaction atomique |
| Intouchabilité de ses propres échos | ✅ livré | garde SQL + exclusion carte |
| Bouteilles à la mer qui dérivent | ✅ livré | étoiles scellées, dérive z, réceptions |
| Ether Seal (chiffrement réel au repos) | ✅ livré, au-delà du manifeste | AES-256-GCM, escrow Vault |
| **§2C Sling-Shot** (cendres / rebond, momentum, queue de comète) | ❌ absent | — |
| **§2D Symphonie Collective** (ondes pentatoniques, rayon, purge 60 s) | ❌ absent (POC React + port HTML dans `poc/`) | — |
| **§2E L'Aube** (sas poétique d'ouverture, stardust, aura ambre) | 🟡 partiel | `impact_screen` + `user_stats_store` (dashboard local, one-shot reports) |
| **§4 Médias** (photo/audio chiffrés, dé-bruitage au hold) | 🟡 partiel | fragments chiffrés + Edge Function `consume-media` (session du 31/08) ; shaders de dé-bruitage à finaliser |
| `users_impact`, `echoes.momentum/type`, `frequencies` | ❌ absent (sauf `echo_reports` livré) | migrations à venir |

## 2. Les tensions à trancher (Design Readiness Gate)

### T1 — Sling-Shot vs Éphémérité Absolue (LA décision produit)

Le pilier 3 déclare « une fois lue, détruite de l'univers » ; le §2C
donne au lecteur le pouvoir de la faire **renaître**. Les deux ne
peuvent pas être vrais en même temps. Le manifeste tranche implicitement
(§2C prime), mais l'implémentation proposée (`claim_echo` + `locked_by`
+ `locked_at`) coûte cher :

- des étoiles verrouillées fantômes si le lecteur ferme l'app pendant
  la fenêtre de décision (il faudrait un cron de déblocage) ;
- deux états pour une étoile (verrouillée/consumée) sur toute la carte ;
- l'invariant atomique le plus sacré du projet (lock → delete → return)
  se retrouve étiré sur une fenêtre utilisateur.

**Proposition (variante « phénix », recommandée)** : l'écho lu **meurt
toujours atomiquement** — rien ne change sur le socle. Le Swipe Up
recrée **un nouvel écho scellé** (`parent_id`, `momentum = parent + 1`),
même position, re-chiffré côté client pour UN nouveau récepteur unique.
Le Swipe Down ne fait rien de plus (l'écho est déjà mort — le geste
devient le rite). Le momentum est une métadonnée **publique** (compte de
rebonds, jamais de contenu), la queue de comète s'anime sur
`momentum > 0`. Coût : une insertion au lieu d'un lock fenêtré.
Gagné : l'atomicité absolue reste vraie, « Single Receiver » devient «
**un récepteur par cycle de vie** », et une comète à N rebonds prouve N
humains touchés — plus fort que l'original.

⚠️ Décision appartenant à Hugo : phénix (recommandé) vs lock fenêtré
(fidèle au §3.2 du manifeste, avec les coûts ci-dessus).

### T2 — `flutter_soloud` « obligatoire » (§3.3)

Vrai pour la spatialisation 3D native et les oscillateurs temps réel.
Lourd à avaler d'un coup (libs natives par plateforme). Escalier
proposé : **V1 des ondes avec les 20 notes pré-générées** par
`tool/gen_audio.py` (zéro dépendance, cohérent avec le drone/cloches
existants — un tap déclenche un asset enveloppé) ; `flutter_soloud`
arrive avec la spatialisation par rayon (V3.2/V3.6) où il apporte
réellement de la valeur.

### T3 — PostGIS `ST_DWithin` (§2D)

Un rayon sur une carte normalisée (x, y ∈ [0,1]) se calcule avec une
simple bbox indexée — PostGIS est sur-ingénierie tant que la carte n'a
pas de géographie réelle. Documenté comme refus de complexité
(Roadmap+ si la géographie réelle arrive un jour).

### T4 — La charte du POC React

Le POC soumis (violet/rose Tailwind) n'est pas l'identité Cosmic Zen du
registre. Le portage `poc/frequencies.html` reprend la **mécanique** du
POC avec les tokens KENOS. C'est la mécanique qui est porte, jamais la
charte (règle du registre : ne jamais importer un design d'ailleurs).

## 3. Incréments (petits, complets, dans l'ordre)

### V3.1 — Symphonie Collective, locale (le POC devient Flutter)
- Écran « FRÉQUENCES » accessible depuis la carte (route + icône HUD).
- Tap → onde : note pentatonique (asset pré-généré ×20 via
  `gen_audio.py`), nébuleuse CustomPainter (blur, enveloppe 10 s,
  60 fps — aucun widget par onde), X → timbre/teinte, Y → registre.
- Durée de vie 10 s locale, compteur HUD, respect « réduire les
  animations » (onde sans anim, note conservée).
- **DoD** : parité mécanique avec `poc/frequencies.html`, analyze 0,
  tests (mapping Y→note, X→teinte, purge), mode démo complet.

### V3.2 — Symphonie connectée ✅ (livrée 2026-08-31)
- Migrations 0005 (`kenos_frequencies`, `emit_frequency`, `fetch_nearby_frequencies`
  — bbox, T3) + `20260831120000_purge_consolidation` (la purge de 0005
  et celle d'echo_reports se marchaient dessus : source unique désormais).
- Polling 2 s, volume selon la distance au point d'écoute, démo
  habitée par des inconnus fantômes, dégradation locale silencieuse.
- Edge Function `consume-media` déployée au cloud (elle ne l'était
  pas : chaque lecture échouait silencieusement en prod).
- DoD atteint : smoke réel A émet → B entend (cloud_smoke_test 2/2),
  purge en pgTAP (60/60).

### V3.3 — Sling-Shot « phénix » ✅ (livrée 2026-08-31)
- Design phénix implémenté : l'écho lu meurt atomiquement ; le geste
  décide — bas = cendres (le burn n'attend pas), haut = re-scellé par
  l'appareil du lecteur pour UN nouveau récepteur, momentum + 1.
- Migration 20260831130000 : `kenos_lineages` (momentum + thème du
  parent capturé à la consommation — la ligne parente est détruite),
  `rebound_echo` (fenêtre 10 min, momentum serveur infalsifiable, un
  rebond une fois), `fetch_map_sector` porte le momentum, purge v3.
- Comète : queue sur les étoiles `momentum > 0` (CustomPainter, cachée
  en reduce-motion), hint de geste sur le panneau de lecture.
- DoD atteint : single-read intact (pgTAP 60/60 dont la chaîne complète
  u1→u4→u3 et les refus), smoke réel A lance → B lit+relance → C lit
  un momentum 1 (3/3).

### V3.4 — L'Aube complète ✅ (livrée 2026-08-31)
- Sas d'ouverture : lignes poétiques sur ce qui s'est passé pendant
  l'absence (strictement réceptions non vues — les traces restent
  non brûlées), point ambre qui respire, « touche le vide pour
  entrer ». Parle une fois par session, puis se tait ; la visite est
  enregistrée à la fermeture.
- Nœud d'origine sur la carte : cœur ambre dont la lueur monte avec
  la stardust (une mote par écho lu, une par réception reçue),
  jusqu'à 9 motes en orbite (plafonné : le vide reste un vide),
  un tap vers l'observation d'impact. Label sémantique.
- Token dédié `ember` (#F59E0B/#D97706) ajouté au registre — impact
  chaleureux, jamais confondu avec le rose destructif (testé).
- DoD atteint : ouvrir l'app raconte l'absence, jamais une
  notification — 77 tests, analyze 0, déployé et vérifié.

### V3.5 — Médias : le dé-bruitage ✅ (livré 2026-09-01)
- Le fragment révélé arrive VOILÉ et se développe sur ~3,5 s de la
  fenêtre de lecture : image derrière un flou qui s'amincit et une
  constellation de points déterministe qui se disperse ; son gardé
  « SIGNAL BROUILLÉ… » sans bouton d'écoute tant que le voile tient.
  Rien de net avant que l'œil ait tenu — fidèle au manifeste, adapté
  au moment où le média existe réellement (après le hold atomique).
- **DoD** atteint : 2 tests widget épinglent voile→développement
  (image et son).

### V3.6 — Spatialisation ✅ (livrée 2026-09-02, V3.11c du flux)
- `flutter_soloud` (T2 tenu : il arrive avec la spatialisation, là où
  il apporte de la valeur) : 20 AudioSources oscillateur (sinus pur),
  une par note pentatonique — pitch miroir exact de `gen_audio.py`
  (testé). Chaque onde est placée dans le champ stéréo par son écart
  horizontal au point d'écoute (`panFor`), atténuée par la distance
  (`gainFor`), enveloppe nébuleuse reconstruite en temps réel
  (1,2 s de montée / 2,4 s de présence / 2,4 s d'expiration,
  `scheduleStop` à 6 s — comme l'asset qu'elle remplace).
- **Dégradation honnête** : sans moteur (web sans WASM, VM de test,
  plateforme exotique), `playNote` rend false et l'écran retombe sur
  les assets cuits — la symphonie ne se tait jamais pour un moteur,
  ne bloque jamais l'UI (testé en VM).
- **DoD atteint** : les ondes lointaines s'entendent moins ET du bon
  côté ; build web compile (chargeur WASM embarqué) ; 162 tests.

## V3.7 — Le Système (proposé 2026-09-01, en attente d'arbitrage)

Le constat est juste : la carte est un cadre fixe, on n'y *voyage* pas.
Le manifeste voulait des distances relatives au nœud du joueur —
portons-les. Le design ci-dessous garde l'âme : **gravité, pas
filtres** — on ne choisit pas son contenu, on va quelque part et on
trouve ce qui y dérive.

### Le monde proposé

- **Le centre est un trou noir** (arbitrage Hugo, 2026-09-01 — mieux
  que le « soleil de vide » : KENOS ne source aucune lumière, les
  échos sont les seules lumières du produit). Un disque plus noir que
  le fond, un fin anneau d'accrétion rosé — le ROSE, réservé à la
  destruction, trouve ici son seul objet céleste légitime. L'horizon
  des événements dit le contrat de lecture : ce qui franchit la ligne
  ne revient jamais. Les planètes orbitent le vide ; les comètes le
  frôlent ; plus tard, les échos non interceptés à la dérive
  s'en approchent jusqu'à la purge des 30 jours.
- **Trois planètes = les trois intentions déjà présentes** dans le
  Miroir : APAISER (sarcelle), CONFIER (indigo), ÉCLAIRER (lumen).
  Ce ne sont pas des hashtags : ce sont des états d'être, des gravités.
  Un écho lancé « pour apaiser » entre en orbite autour de sa planète.
- **Les échos orbitent** leur planète — mouvement déterministe calculé
  client depuis `created_at` serveur : tous les clients voient le même
  ciel sans aucune synchronisation. Zéro migration : `x, y, theme,
  created_at` suffisent déjà.
- **Les comètes existent déjà** : un écho rebondi (momentum > 0) devient
  une orbite elliptique qui *traverse* les trois planètes — la trace
  des humains qui l'ont portée, en mouvement.
- **Voyager = glisser le vide.** Pan sur un monde plus grand que
  l'écran ; le HUD affiche la dérive poétique (« TU AS DÉRIVÉ DE 0.4 UA »).
  Tenir une étoile reste la friction de lecture — le geste pan sur le
  vide vide d'étoile n'entre jamais en conflit avec le hold.
- **`fetch_map_sector` attendait ça depuis V3.2** : le RPC viewport est
  déjà paramétré par rect — le voyage charge les secteurs voisins à
  l'approche des bords. La première vague d'incréments est
  intégralement client.
- Plus tard (V3.7c) : le rayon d'écoute des FRÉQUENCES suit la caméra —
  la musique des sphères devient locale au lieu où l'on se trouve.

### Garde-fous d'âme

- Trois planètes clairsemées dans un monde surtout vide — pas un menu.
- Aucun compteur de collection, aucune récompense de voyage : on va
  quelque part parce que la gravité y tire, pas pour gagner.
- Reduce-motion : orbites gelées (le ciel devient une carte), voyage
  par taps successifs au lieu de l'inertie.

### Incréments

- **V3.7a — Le Voyage** : monde 2× écran, pan + inertie douce, HUD de
  dérive en UA, chargement des secteurs voisins (RPC viewport existant),
  conflit de gestes hold/pan arbitré. Zéro backend.
- **V3.7b — Les Planètes** : trois ancres fixes, orbites déterministes
  des échos par intention, halos CustomPainter + lente rotation, tap
  planète = glissement de caméra (« voyager vers »), le soleil vide au
  centre. Zéro backend.
- **V3.7b (visuel centre)** : le trou noir — disque noir-sur-noir,
  anneau rosé discret, lentille gravitationnelle très douce sur les
  étoiles proches (déplacement apparent), jamais éblouissant.
- **V3.7c ✅ (livrée 2026-09-01)** : comètes (momentum > 0 → ellipse
  excentrique autour du vide, périhélie frôlant le trou noir,
  aphélie au-delà des planètes, excentricité croissant avec le
  momentum — déterministe), constellations de lignage (parent_id via
  migration 20260901100000 ; segments faint vers le point de
  renaissance ; parent consumé = ancre fantôme), musique des sphères
  (le centre d'écoute FRÉQUENCES s'ouvre là où repose l'œil —
  travelPositionProvider). pgTAP 58/58, 103 tests Dart, déployé et
  vérifié live.

## V3.8 — Le Cadavre Exquis ✅ (livré 2026-09-01)

À travailler — trois déclinautions, de la trace involontaire à
l'œuvre collective à l'aveugle :

1. **Constellations de lignage** (presque gratuit, complète V3.7c) :
   relier les points d'une chaîne phénix (`parent_id` existe déjà) —
   la carte du voyage d'une pensée à travers N inconnus. Personne ne
   dessine : le monde dessine en lisant. Zéro backend.
2. **UNE LIGNE — le vrai cadavre exquis** : un troisième mode de
   lancement. Chaque inconnu ajoute une ligne SANS voir les
   précédentes (le serveur ne renvoie jamais les fragments, seulement
   le compte) ; sa ligne devient une étoile au point suivant d'une
   figure émergente (angle d'or). À 5-7 contributions elle se
   referme, et une seule personne peut alors la lire entière une
   fois, puis elle se dissout. Le contributeur ne verra JAMAIS le
   tout qu'il a aidé à faire — on donne une ligne au vide, même
   l'auteur collectif ne se relit pas.
3. **Garde-fou d'âme (le point dur)** : l'attente est le danger (le
   contributeur voudra revenir voir). Parade : seul L'Aube murmure à
   la prochaine visite (« la constellation que tu as touchée s'est
   refermée ») — jamais de push, jamais de compteur vivant, zéro
   stardust, zéro signature.
- **Livré** : migration 20260901110000 (4 RPC — contribute_line
  renvoie le COMPTE, jamais les fragments ; fermeture auto à 4-7
  lignes ; lecture unique du fermé par un non-contributeur seulement
  — KENOS_CONTRIBUTOR_BARRED ; purge 7 j), anneaux pointillés sur la
  carte (points remplis par les inconnus, fermé = anneau indigo
  plein), panneau « UNE LIGNE, À L'AVEUGLE », lecture du poème entier
  numéroté, murmure de l'Aube (constellationsTouched), pgTAP 71/71,
  112 tests, déployé.

**V3.11a — le cadavre scellé relit ✅ (2026-09-02)** : bug de
production corrigé — `consume_constellation` assemblait `text` avec
la CLÉ déchiffrée de l'escrow (pas le poème) : toute constellation
refermée se lisait en lignes VIDES dans l'éther réel (la démo en
clair et le pgTAP en clair masquaient le défaut). Migration 0011 : le
bundle du gagnant porte désormais ciphertext + clé (parité
`consume_echo`), ouvert sur l'appareil — le serveur ne voit toujours
aucune ligne ; les clients déjà déployés sont guéris par le seul
serveur. Chemin scellé épinglé en pgTAP (96/96), parsing client
extrait et testé (round-trip Ether Seal réel).

**V3.11b — la figure émergente ✅ (2026-09-02)** : la promesse V3.8
tenue — chaque ligne donnée devient une étoile à la station d'angle
d'or (~137,5°) suivante autour de la graine, spirale vers l'extérieur :
la constellation SE DESSINE à mesure que les inconnus écrivent.
Arithmétique pure sur l'index (déterministe : tous les clients voient
la même figure), étoiles pleines / stations creuses, segments pâles
pour ce qui est déjà tracé, graine au centre ; fermée = lueur indigo
sur figure complète. Le panneau de lecture montre la figure complète,
une fois, au-dessus du poème qu'elle garde. 8 tests.

## V3.9 — Les Vestiges ✅ (livrée 2026-09-01)

Le cold start : un éther vide n'offre rien à découvrir. La réponse est
de la culture réelle, curatée — JAMAIS de faux échos (le contrat
sacré : une étoile = une vraie pensée humaine ; une confidence
fabriquée tuerait la confiance en tout ce qu'on lit).

- **Forme** : éclats géométriques gravés, ternes, qui culbutent — la
  grammaire visuelle dit « artefact culturel », pas « confidence ».
- **Rituel différent** : décryptage ~1 s, RE-LISIBLES (une citation ne
  brûle pas — ce serait du gâchis), aucune réception, aucune trace,
  aucun rebond, AUCUNE stardust (elle mesure la connexion humaine).
- **Hors décompte** : « N ÉCHOS EN ORBITE » ne compte que les humains ;
  « L'ÉTHER EST CALME » reste honnête même si des vestiges dérivent.
- **Contenu** (curaté, français, public domain, sourcé) : citations sur
  le vide et le lâcher-prise (stoïciens, Rilke, Bachelard, haïku),
  étymologies (kénose, dérive, silence, vacance), micro-histoires,
  invites respiratoires. Embarqué en JSON dans l'app : zéro backend,
  honnête hors-ligne.
- **Répartition** : clairsemés (3-4 par secteur), trouvés en voyageant
  — une bibliothèque du vide, jamais un fil.
- **Livré** : 12 vestiges (citations, étymologies, haïku, histoire des
  bouteilles à la mer), JSON embarqué, éclats gravés tournant
  lentement, panneau serif sourcé re-lisible (« CECI NE BRÛLE PAS —
  IL REVIENDRA »), 3 tests, déployé.

## V3.10 — Les Extraits : portes culturelles ✅ (idée Hugo, livré 2026-09-01)

Un écho peut être habité par la voix d'un autre : l'auteur colle un lien
**Spotify** (titre) ou **YouTube** (extrait horodaté) dans le Miroir. Ce
n'est pas du contenu qu'on stocke — c'est une **porte**, ouverte dans la
fenêtre de révélation, qui mène hors du vide. Distinct des Vestiges
(culture curatée par l'app, re-lisible) : ici c'est l'auteur qui prête
une voix extérieure à sa confidence, et la porte ne s'ouvre que pour le
lecteur unique.

- **Rien ne se stocke** : pas de bucket, pas d'octets — une référence
  compacte (`spotify:track:<id>` / `youtube:<id>:<secondes>`), **scellée
  sous la clé éphémère de l'écho** comme le texte (Ether Seal jusque
  dans le goût musical : un dump de la base ne révèle ni l'un ni
  l'autre). Le serveur borne le scellé (≤ 512) sans jamais voir l'ID —
  prix assumé identique à la ligne de 280 caractères.
- **Anti-injection par construction** : le client ne lance JAMAIS la
  chaîne brute — il parse strictement la référence et construit l'URL
  canonique (`open.spotify.com/track/<id>`,
  `youtube.com/watch?v=<id>&t=<s>s`). Une référence forgée ne peut pas
  devenir une URL arbitraire.
- **La fenêtre reste 10 s** : l'éphémérité absolue n'est pas négociable.
  La porte apparaît derrière le même voile de dé-bruitage V3.5
  (« SIGNAL BROUILLÉ… » tant que l'œil n'a pas tenu), survit à la
  dissolution du texte (jusqu'à la fin du panneau — trace incluse), puis
  disparaît : rien ne persiste localement. Ce qui a été ouvert *dehors*
  demeure — c'est le monde extérieur, pas KENOS.
- **Hors du vide, littéralement** : V3.10 = deep-links (sortie assumée
  vers l'app/browser). Lire *dans* le vide (embed YouTube, preview 30 s
  Spotify) exige webview/clés API — reporté à V3.10b via Edge Function
  si le besoin se confirme (Roadmap+).
- **Un seul attachement par écho** (fragment OU extrait) : l'invariant
  « un fragment optionnel borné » reste vrai, le Miroir les rend
  exclusifs.
- Démo : l'éther semé compte des échos à extrait (parité scellement
  incluse) ; mode hors-ligne honnête (la porte peut être fermée, le HUD
  le dit doucement).

**Livré et vérifié** (2026-09-01) : HUD allégé en prod ; dialogue de
porte, parse strict (queue de tracking Spotify dépouillée, horodatage
YouTube `1:30` affiché) et chip en navigateur réel ; le chemin serveur
SONG/EXCERPT prouvé bout-en-bout par appel PostgREST authentifié
(ligne scellée en base, ref 84 chars). **Limitation web constatée
(v3.10b)** : la couche d'édition web croise les sessions du champ du
Miroir et du champ de dialogue (l'hôte d'édition unique peut
entrelacer les deux textes — famille du bug « lettres se mélangent »
déjà signalée), et le mode clavier dérive le viewport (clics bas peu
fiables sur desktop). Deux envois réels depuis l'app ont perdu la
porte (media_kind NULL en base) après manipulation du clavier ; le
correctif candidat : défocaliser avant d'ouvrir le dialogue +
réinitialiser proprement l'état d'édition à la fermeture.

**Correctif livré (v3.10b, 2026-09-01)** : le Miroir défocalise son
champ AVANT d'ouvrir le dialogue (un seul hôte d'édition vivant), le
champ du dialogue a son FocusNode dédié, et « SCELLER LA PORTE »
ferme la connexion d'édition puis attend une frame AVANT de parser —
seul un état committé peut devenir une porte (garde anti double-tap
incluse). Trois tests épinglent le contrat : cession de l'hôte
d'édition, texte du Miroir intact + porte attachée, lien invalide
sans porte. Reste documenté (non corrigé) : la dérive du viewport en
mode clavier sur desktop web — famille navigateur (scroll-into-view
de l'input HTML), à traiter séparément si elle gêne encore.

**V3.10b' — la voix dans le vide (livrée 2026-09-01)** : les portes
musicales proposent « ÉCOUTER UN FRAGMENT » (preview Spotify 30 s)
DANS la fenêtre de révélation, après le voile — jamais en auto-play
(l'oreille demande, comme l'œil tient). Edge Function `door-preview`
(client credentials, token caché au warm scope, id de piste strictement
validé) ; dégradation honnête à tous les étages (pas de secrets, hors
ligne, piste sans preview → `{url: null}`) : la porte seule demeure,
aucune erreur, aucun blocage. **La voix empruntée brûle avec l'écho** :
elle se tait au burn (stop explicite), la porte survit jusqu'à la fermeture
du panneau. Les vidéos gardent leur porte extérieure (l'embed exige une
webview — refus de complexité maintenu). Démo : décline toujours (test
épinglé). 4 tests (song vs vidéo, HUD de dégradation, parité démo).

## V3.12 — Le Champ de Réception & le Ciel Vivant ✅ (livrés 2026-09-02)

Nés d'une montée en charge seedée (4 200 échos, 180 inconnus, 30 jours
de rampe) : le premier regard demandait tout le ciel (94 Ko, plafond
400 atteint), le ciel n'avançait que 4 fois par seconde, et la
distance à l'œil ne comptait pas. Tout cela est mort.

- **Le premier regard ne charge que le ciel visible** : le rect de la
  caméra d'ouverture + la marge de voyage, au budget viewport
  (`SectorGrid.viewBudget = 180`) — 42 Ko sur le même éther (−55 %).
  Le reste se découvre en voyageant (machinerie V3.7a, fusion par
  union). RECALIBRER ne refetch plus (le dédoublonnage de rect
  l'absorbe). La démo passe de 14 à 120 étoiles : elle révèle enfin
  les coûts du vrai éther.
- **L'œil est écoutable, le ciel est mémoïsé** : `TravelCamera` devient
  `ChangeNotifier` — les gestes ne rebuild plus l'écran, seulement les
  couches qui regardent à travers lui. Tri/profondeurs mémoïsés, porte
  epsilon sur le tilt, `RepaintBoundary` par étoile.
- **Les orbites battent au framerate, au niveau du rendu** : `StarShift`
  (boîte proxy à décalage de peinture piloté par `ValueNotifier`) — le
  drift est un passage de layout + recomposition GPU des rasters en
  cache, zéro rebuild de widget. Le souffle garde son métabolisme 4 Hz ;
  le ticker ne fait jamais de `setState`. Le halo de profondeur quitte
  le `ImageFiltered` de bucket (un blur re-filtre dès que son contenu
  bouge — chaque frame, maintenant) et vit dans le glow de chaque
  étoile : lointain = plus doux, plus large.
- **Le champ de réception** (`ParallaxMath.receptionIntensity`, rayon
  0,16 + fondu 0,18 en unités monde) : à portée de l'œil, une étoile
  est vive et tenable ; au-delà, elle s'estompe à ~30 % — un
  scintillement — et le Mindful Hold ne s'arme plus. Zoomer, c'est
  approcher. Les étoiles scellées ignorent le champ (des ancres, pas
  des bouteilles). **La bouteille à la mer se mérite à la distance.**
  Le mécanisme s'enseigne seul : une ligne au Seuil (« à portée de ton
  œil ») et un whisper unique par session (« TROP LOIN.
  RAPPROCHE-TOI. »).
- **Trois familles d'étoiles, distinguées par la FORME** : les
  scellées lisent comme des **anneaux creux** teal (le contenu est
  parti — même l'auteur ne relit plus : donné = creux), l'éther
  lisible garde ses lumières **pleines** (une confidence attend
  dedans), et chaque lecture consumée laisse une **cicatrice** — un
  point creux froid, sans contenu, local à l'appareil (cap 80, fondu
  à l'horizon 30 jours de l'éther). Le voyage de lecture se peint.
- **L'ergonomie du choix (retour utilisateur 2026-09-03)** : les modes
  du Miroir ont des NOMS (`IMAGE · SON · PORTE · CADAVRE` — les icônes
  muettes étaient invisibles au doigt), le thème se lit (10 px/55 %).
  **Lancer un cadavre exquis existe enfin** : `CADAVRE` transforme le
  Miroir, l'anneau naît près du regard, et le lanceur est invité à
  donner la PREMIÈRE ligne (il n'est qu'un inconnu de plus). Les
  cadavres se comptent au HUD (`N CADAVRES`), s'expliquent une fois
  (voile une-fois, grammaire du guide des ondes), et leurs anneaux
  gagnent en lisibilité (46 px). Zéro migration — le RPC seed n'avait
  JAMAIS d'UI.
- **Outillage de charge** : seed SQL reproductible (30 j de rampe,
  tous les cas de vie, scellés AES **lisibles** générés par
  `tool/gen_load_payloads.dart`, vérification e2e
  `make db-verify-load`), wipe propre (`make db-wipe-load`), serveur
  de dev `no-store` (une tab en cache a déjà servi le mauvais éther
  toute une soirée). Portes : 171 tests Dart, e2e 18 ✓, analyze 0,
  déployé et vérifié live.

## V3.13 — Le cadavre exquis, règle classique ✅ (arbitrage Hugo, livré 2026-09-03)

Retour utilisateur : « on doit voir au moins la ligne qui nous
précède ; les constellations finies doivent être accessibles à ceux
qui ont participé, et à la manière des artefacts aux autres. » La
règle surréaliste originelle, en fait — et une âme assouplie,
arbitrée :

- **La ligne qui précède** : `peek_previous_line` montre la queue du
  poème (UNE ligne, scellée, clé libérée de l'escrow, ouverte sur
  l'appareil) AVANT d'écrire ; `contribute_line` renvoie compte +
  précédente. Jamais le tout — on enchaîne, c'est tout.
- **Le poème refermé est un artefact** : `read_constellation` le
  livre à TOUS (contributeurs inclus), re-lisible comme les
  Vestiges, jamais consommé. `consume_constellation` reste en alias
  non destructif — les clients déjà déployés guérissent seuls.
- **L'artefact vit une lune** : purge CLOSED > 30 j (`closed_at`),
  OPEN > 7 j inchangé. L'éther oublie, même ses plus beaux poèmes.
- Ce qui reste sacré : pendant l'écriture personne ne voit le tout,
  zéro push, zéro compteur vivant, zéro plaintext serveur.
- Copies à la vérité : feuille de contribution (« LA LIGNE QUI
  PRÉCÈDE »), panneau de lecture (« UN POÈME D'ÉTRANGERS — IL
  RESTE, REFERMÉ »), Miroir, voile une-fois, L'Aube, landing.
  Gates : 107 invariants pgTAP (âmes inversées épinglées :
  contributeur-lit, artefact-survit, alias-non-destructif, purge
  lune), 176 tests Dart, e2e 18/18.

## V3.14 — La constellation-chanson ✅ (idée Hugo, livrée 2026-09-03)

« On doit pouvoir faire ça avec de l'audio… avec la symphonie
améliorée qui enregistrerait et diffuserait pour la personne
suivante. » Arbitrages : **notes pures** (la voix est une empreinte —
l'anonymat de l'éther n'y survivrait pas ; documentée comme mode
futur possible, les yeux ouverts), **poème OU chanson** au largage
(jamais mélangés), **écoute à l'infini** comme l'artefact.

- **Une ligne de chanson = une phrase de notes** : ≤ 8 indices dans
  la gamme pentatonique publique des ondes, scellés en JSON sous la
  clé éphémère de la ligne (~60 caractères — la borne 2000 du RPC
  ne bouge pas). **Zéro octet audio dans l'éther** : rien à stocker
  au-delà du scellé, rien à modérer, anonyme par construction.
- **La règle classique devient sonore** : le compositeur ÉCOUTE la
  phrase qui précède (synthétisée sur son appareil depuis les notes
  déscellées — le peek V3.13 interprète la charge), puis pose ses
  notes sur le vide (tap : bas = grave, haut = cristallin — le
  mapping exact des ondes).
- **Le rythme voyage avec la mélodie** (2026-09-03, « hyper
  important ») : chaque intervalle entre touches du compositeur est
  chronométré et scellé dans la phrase (`d`, tenues bornées 120-4000
  ms — un flutter au minimum, un souffle au maximum, jamais de
  silence infini). La lecture restitue chaque tenue exacte — chez le
  compositeur, chez le suivant qui écoute la phrase précédente, et
  dans la chanson refermée. La portée s'écrit de gauche à droite :
  chaque point à SA hauteur, à SON instant ; la teinte suit la
  progression (palette des ondes).
- **La figure chante** : refermée, la chanson est un artefact qui se
  traverse — phrase après phrase, chacune synthétisée à SA station
  de l'angle d'or, placée dans le champ stéréo (flutter_soloud,
  repli sur les assets cuits). **Lecture séquentielle** : une phrase
  à la fois, jamais le tout d'un coup — la réponse à la surcharge.
  REJOUER à volonté, la station qui chante respire en cyan.
- Migration 20260903050411 : `kind` POEM/MELODY (garde
  KENOS_INVALID_KIND), `seed_constellation(p_kind)` (param optionnel
  — le smoke nocturne reste vert), `fetch_constellations` expose le
  genre (et passe à 30 j — les artefacts vivent une lune). Le
  marqueur carte : chansons ouvertes en cyan (l'instrument des
  ondes), poèmes en blanc, refermés en indigo.
- Gates : 111 invariants pgTAP (+4 : défaut POEM, seed MELODY, le
  genre au fetch, jamais de SHOUT), 181 tests Dart, e2e 18/18.

## V3.14b — Le Jardinier & le Curateur ✅ (livrés 2026-09-03)

L'éther de production devait vivre : des anneaux ouverts à remplir
(offre), et des artefacts lisibles dès le premier jour (culture).

- **Le Jardinier** — `kenos_garden_seed(target, max_new)` : plante des
  anneaux OUVERTS (jamais une ligne — les anneaux attendent les
  inconnus), auto-régulé : il compte ce qui vit et ne plante que le
  manquant (câblage pg_cron fourni commenté ; `make db-garden` en
  local). Mélanges poèmes/chansons, cibles 4-7, positions dérivantes.
- **Le Curateur** — `curated_by` : les artefacts lisibles naissent de
  VRAIE poésie de domaine public, créditée (philosophie Vestiges :
  contenu réel, jamais de fausses confidences). `curate_constellations.sql`
  sème 7 constellations refermées — Rimbaud, Verlaine, Baudelaire,
  Apollinaire, Nerval, Labé — lignes dans l'ordre du poète, ouverture
  sur l'appareil, **le nom du poète à la lecture** (`— RIMBAUD —` en
  footer, jamais l'illusion que des inconnus l'ont écrit). Idempotent,
  effaçable en un prédicat (`curated_by is not null`). `make db-curate`.
- Appliqué en production le 2026-09-03 : 13 anneaux ouverts + 7
  artefacts crédités, vérifiés via REST authentifié. Gates : 104
  invariants pgTAP (+7 : le jardinier plante par paliers jusqu'à la
  cible puis s'arrête, n'écrit JAMAIS de ligne, ne plante que
  POEM/MELODY, l'attribution voyage au fetch), 189 tests Dart.

## V3.14c — Les Vestiges traversent l'éther ✅ (livrés 2026-09-03)

Les Vestiges vivaient dans le bundle (12 éclats, honnête hors-ligne —
mais gelés entre les releases). Le Curateur les nourrit désormais
depuis la base : **32 éclats** — les 12 originaux (positions kept) +
une première récolte de 20 (faits d'astronomie, étymologies grecques
et latines, micro-histoires Voyager/Sénéque/Labé, haïkus, citations
de domaine public), crédités, upsertables sans release.

- Migration 0015 : table `kenos_vestiges` (kind quote/etymology/
  haiku/history/fact, texte 1-400, live flag) + `fetch_vestiges()`
  RPC (≤ 200 en vol). Culture délibérément LISIBLE — pas de scellé,
  pas de burn : un éclat se relit toujours.
- Client : **l'éther d'abord, le bundle en repli** — connecté, la
  carte lit la bibliothèque curatée ; en démo/hors-ligne, les 12
  éclats du bundle portent la culture. Jamais de blocage.
- La rotation quotidienne (~2/3 dérivants, déterministe) reste
  client : même ciel pour tous les appareils ce jour-là. L'état lu
  reste local (un fantôme, jamais un burn). Purge : les vestiges
  **n'expirent jamais** — la culture ne pourrit pas, le curateur la
  retire (`live = false`).
- `make db-curate` (constellations + vestiges). Appliqué en prod le
  2026-09-03, vérifié REST : 32 éclats servis. Gates : 106 pgTAP
  (+2 : la bibliothèque sert ses éclats, un éclat retiré quitte le
  ciel), 189 tests Dart, e2e 18/18.

## V3.12 — Le Système nommé (idée Hugo, 2026-09-02) ✅

Le ciel reçoit sa mythologie : **sept corps nommés**, chacun expliqué
au clic (et au survol desktop, étiquette + curseur). Les trois ancres
d'intention deviennent des mondes identifiables — **La Lune** (APAISER,
un croissant qui renaît), **Vénus** (CONFIER, l'anneau de l'amour à
voix basse — la proposition même de Hugo), **Polaris** (ÉCLAIRER,
l'étoile fixe en phare : elle N'ORBITE PLUS, le point immobile du ciel
tournant — glyphes distincts par nature). La plaque dit le nom, la
nature, un poème, l'intention et le compte d'échos en orbite vivant
(« 3 échos dérivent autour d'elle en ce moment »), avec VOYAGER VERS.
Quatre **corps errants** dérivent au-delà des orbites — **Pluton**,
**Triton**, **Europe**, **Titan** — des catégories ouvertes : leur
plaque dit « RIEN N'ORBITE ICI — PAS ENCORE », l'imagination du tri
que l'éther ne connaît pas encore. Trouvés en voyageant (arcs lents
déterministes, 0,62-0,74 UA du vide). Zéro migration : la mythologie
vit client, le thème→orbite reste la clé sacrée du Miroir. 7 tests.

## V3.15 — Le Bouclier de Trace ✅ (livré 2026-09-04)

L'IA au service de l'âme, pas contre elle. Le contenu scellé
(échos, constellations, chansons) est structurellement invisible —
AES-256-GCM sur l'appareil, par design, pour toujours. La TRACE est
la seule contenu utilisateur en clair que l'éther voie jamais :
c'est précisément là que la modération Mistral (`mistral-moderation-
latest`, free tier, 11 catégories) intervient.

- **Edge Function `trace-shield`** : proxy vers la modération Mistral
  (clé en secret serveur, jamais dans le client). Seuils calibrés
  sur sondage live (fuites réelles = 1.0, traces saines ≤ 0.05) :
  `pii > 0.8`, `selfharm > 0.85`. **Fail-open par contrat** : clé
  absente, réseau mort, JSON cassé → la trace passe, le bouclier est
  un invité, jamais une porte.
- **PII = l'anonymat est le contrat** : l'app AVERTIT, jamais ne
  bloque — « Ce que tu t'apprêtes à laisser semble porter des
  données personnelles… l'anonymat, lui, ne revient pas. »
  LAISSER QUAND MÊME / REPRENDRE MA LIGNE. Protéger l'âme de l'app
  au moment exact où l'humain la menace lui-même.
- **Selfharm = un moment de soin, jamais une censure** : le cri
  appartient à celle ou celui qui l'a écrit. « Tu n'es pas obligé·e
  de la porter seul·e — le 3114 (national, 24h/24, gratuit) écoute,
  et le 15 en urgence. » LAISSER LA TRACE / REPRENDRE MA LIGNE.
- Démo/hors-ligne : le bouclier ne s'appelle même pas. Chaque
  drapeau ne s'affiche qu'une fois par session d'écriture.

Gates : 5 tests (décodage fail-open, types lâches sans faux positif,
sans session = passage), déployé et vérifié live sur les trois cas
(PII levé, saine passe, selfharm levé).

## V3.16 — L'Observatoire ✅ (livré 2026-09-04 — dashboard gardien, idée Hugo)

L'astronome ne lit jamais les messages : il compte les étoiles. Une
vue d'usage du ciel pour le gardien du projet — **des formes et des
comptages, jamais de textes ni d'identifiants** (le modèle de menace
de SECURITY.md reste la loi : le dashboard est contentless par
construction, comme les rapports).

- **Design Readiness Gate (validé à l'écriture de cette entrée)** :
  1. *Identité* — réutilisation stricte de l'identité enregistrée kenos
     (registry portfolio-os) ; aucun design importé d'ailleurs.
  2. *Jetons* — uniquement AppColors/AppFonts/KenosTheme existants ;
     ROSE interdit dans l'Observatoire (réservé à la destruction) ;
     données en teal/cyan/indigo/purple/ember ; Space Mono pour toute
     donnée, Playfair pour la phrase humaine.
  3. *Composants signature* — le **Seuil du Gardien** (sheet
     glassmorphism email+mdp), le **Spectre** (barres quotidiennes
     30 j), la **Grille des secteurs** (heatmap 8×8).
  4. *États critiques* — verrouillé (seuil), chargement, vide («
     l'éther est encore silencieux »), erreur (+ RÉESSAYER),
     identifiants refusés.
  5. *Parcours clé* — appuyage long sur L'Aube (OriginNode) → Seuil
     du Gardien → métriques. Portrait mobile, colonne ≤ 560.
  6. *A11y* — contrastes des jetons, labels sémantiques, focus
     ordonné sur le formulaire, cibles ≥ 44 px.
  7. *MVP vs Roadmap* — voir ci-dessous.

- **MVP** : route cachée `/observatoire` ; authentification **Gardien**
  (compte Supabase email+mdp dédié, claim `role=admin` dans
  `app_metadata` — non falsifiable, jamais `user_metadata`) via un
  **second client Supabase** (la session anonyme céleste n'est jamais
  touchée) ; RPC `admin_fetch_metrics` (security definer, refus
  `kenos_forbidden` hors gardien, jsonb 100 % agrégé : série
  quotidienne, état vivant, heatmap 8×8, dérivés) ; capture durable
  `kenos_metrics_daily` (un compte/jour) incrémentée **dans la même
  transaction** que launch/consume/rebound/trace/report/seed/line —
  aucune nouvelle lecture, `FOR UPDATE SKIP LOCKED` intact ; nouveaux
  usagers par trigger contentless sur auth.users ; lecteurs actifs
  pliés idempotemment dans kenos_purge avant la purge 1 j ; mode démo
  iso-sémantique (LocalAdminRepository).
- **Roadmap+** : export CSV, temps réel, actions de modération,
  activation pg_cron du rollup, graphes multi-métriques.

Gates : 144 pgTAP (22 nouveaux : deltas exacts par snapshot sur les
compteurs, refus anon/lambda/user_metadata-forgé, succès gardien,
pliure purge), 218 tests Dart (7 nouveaux : seuil refusé/données/rang
révoqué/éther silencieux/démo déterministe), `flutter analyze` 0,
advisors 0, e2e local réel GoTrue (compte gardien créé, claim
promu, connexion mot de passe, RPC, refus 400/403), migration
20260904043728 poussée au cloud, nightly smoke 25 ✓ / 0 ✗ (probe
`admin_fetch_metrics` + payloads V3.13/15 manquants réparés au
passage). Reste à Hugo : créer le Gardien prod (dashboard +
`supabase/snippets/create_guardian.sql`) et vérifier le seuil sur
device (cloud + démo).

## V3.16 — Les Vestiges multilingues ✅ (livrés 2026-09-04)

Arbitrage Hugo : « on garde KENOS » — la voix produit reste FRANÇAISE,
canonique, pour toujours. Ce qui traverse les frontières, c'est la
CULTURE CURATÉE : chaque éclat existe en canon FR + traductions,
servi selon la langue du device, avec repli honnête sur le français.

- **LA LOI DU PRODUIT** (écrite noir sur blanc) : le contenu
  utilisateur — échos, constellations, chansons, traces — n'est
  JAMAIS traduit. Scellé sur l'appareil, il traverse les frontières
  dans la langue où il a été chuchoté. Comme une vraie bouteille.
- Migration 0016 : `locale` sur `kenos_vestiges` (PK id+locale),
  `fetch_vestiges(p_locale)` normalise (`fr-FR` → `fr`) et replie
  sur le canon FR — le ciel n'est jamais vide.
- **Traducteur** (`tool/translate_vestiges.dart`) : Mistral traduit
  le canon dans la voix kenos (sens, pas les mots), passe de
  vérification, staging humain, SQL upsert. Les positions suivent le
  canon : une étoile ne bouge pas parce qu'on la lit en anglais.
  (Première passe : traduction humaine — la clé Mistral avait épuisé
  son quota du jour, le Semeur reprendra pour le volume.)
- **L'anglais servi** : 32 éclats EN en prod, vérifiés REST par
  locale (en = anglais, fr-FR = canon, de = repli français).
- L'interface reste française (la voix fait le produit). La landing
  pourra suivre le même schéma plus tard.

Gates : 152 invariants pgTAP (+3 : la locale normalize, le canon FR
par défaut, le repli honnête), 252 tests Dart, e2e 18/18.

## V4 — Les Clusters : galaxies privées (idée Hugo, 2026-09-01 — **GELÉ, arbitrage Hugo 2026-09-02** : on va au bout du Cadavre Exquis et des Symphonies d'abord)

Créer une mini-galaxie invitable (amis, collègues), vivant en parallèle
de l'univers complet. **La plus grosse tension philosophique depuis le
Sling-Shot** : la kénose est de se vider vers des *inconnus* — dans un
cercle connu, l'anonymat devient un leurre (on devine qui a écrit →
autocensure, ou « c'était sur moi ? »), et les mécaniques sacrées
(lecture unique, burn) risquent de devenir des effets de soirée. C'est
la mort de Secret et Yik Yak ; KENOS n'assume pas les cercles clos.

- **Fausse piste écartée** : le multi-tenant in-app (`galaxy_id` sur
  `echoes`, memberships, invitations, RLS par galaxie) touche *tous*
  les RPC, chaque invariant pgTAP, la purge, l'Aube et les vestiges —
  coût maximal pour un risque d'âme maximal. Refusé pour l'instant.
- **Alternative quasi gratuite, à valider par l'usage** : une galaxie
  privée = **un déploiement Supabase séparé** (mêmes migrations), une
  build PWA/APK pointant dessus (`--dart-define=SUPABASE_URL`), le lien
  de partage EST l'invitation. Zéro code, sémantique sacrée intacte,
  l'échelle reste « un éther entier ». Si des équipes l'utilisent
  vraiment, le multi-tenant redevient une question — avec ses garde-fous
  (cold start : les vestiges dérivent-ils dans les clusters ? une
  galaxie meurt-elle ? qui paie ?).
- **Gate avant tout code** : l'anonymat petit-cercle est-il croyable ?
  Qui est le garant d'une galaxie (modération) ? Répondre avant d'écrire
  une ligne de SQL.

## V3.17 — Le Soutien du sanctuaire (décision Hugo, 2026-09-04)

Le sanctuaire reste gratuit : **pas de publicité, pas d'abonnement, pas de
paywall sur le cœur** (lire, écrire, dériver). La couverture des frais
(Supabase free tier aujourd'hui, Pro ~25 $/mois demain, frais des stores
ensuite) passe par le soutien volontaire — décision prise après revue des
options (dons, IAP offrande, cosmétiques, affiliation musicale écartée).

- **GitHub Sponsors** (`github.com/sponsors/Jahoz`) : 0 % de commission,
  ponctuel ou mensuel. Section « 07 / Entretenir le vide » ajoutée au
  mini-site (`site/index.html`), lien en pied de page + lien sobre dans
  le header sticky (toujours accessible au scroll, quasi muet par défaut,
  teal au survol ; tagline masquée < 640 px) — composants existants
  uniquement, identité registry intacte. **Refusé** : tout CTA flottant
  persistant (bandeau/bouton sticky) — le pattern caritatif agressif
  contredit le contrat zen ; le header sticky suffit à la permanence.
- **Transparence** : les sommes financisent l'hébergement de l'éther ;
  ce ne sont pas des dons fiscaux (pas d'association). Le soutien se vit
  hors du sanctuaire — l'éther ne sait jamais qui donne.
- **Fiscal** : revenus occasionnels (2042-C-PRO) tant que les flux
  restent modérés et sporadiques ; bascule micro-entreprise si
  régularité, ou au premier IAP.
- **L'offrande IAP (Roadmap+)** : si une communauté se forme — IAP
  consommable « cloche/dérive » (0,99-2,99 €), déblocage strictement
  local (secure storage), jamais de compte, jamais de télémétrie, jamais
  de ROSE en achat. Puis éventuellement packs cosmétiques.
- **Interdits (contrat kenos)** : publicité, abonnement, revente de
  données (de toute façon impossible — Ether Seal), paywall sur le
  Mindful Hold.
- **Hébergement du site** : la page de soutien est « commerciale » au
  sens du tier Vercel Hobby — migration à arbitrer vers Cloudflare
  Pages / GitHub Pages avant promotion active du lien.

## V3.18 — La landing rafraîchie (2026-09-04)

« On a fait pas mal de choses… il faut que ça claque. » Le one-pager
disait six territoires ; l'éther en vit neuf. Vérité produit d'abord —
chaque phrase correspond à une livraison réelle :

- **Univers : 6 → 9 territoires** (grille 3×3) : ajout du **Système
  nommé** (V3.12 — Lune/Vénus/Polaris + errants muets) et du
  **Reliquaire** (mémoire de sept jours locale, sept objets marqués
  braise) ; **Portes** et **Vestiges** séparés (crédits poésie domaine
  public — Rimbaud, Verlaine, Baudelaire) ; comètes rafraîchies
  (traînée phénix V3.12c).
- **Le Seuil gagne une ligne de garanties** : Ether Seal AES-256-GCM,
  lecture unique atomique, zéro donnée personnelle, bouclier qui
  avertit sans censurer, « le gardien compte les étoiles, jamais les
  mots » (V3.15/V3.16 en une phrase).
- **L'état du ciel actualisé** : univers entier livré / ciel vivant
  maintenant (refresh silencieux, mains marquées V3.18-app, bouclier) /
  cercles privés gelés inchangés.
- Composants existants uniquement — aucune nouveauté visuelle
  importée ; tokens registry intacts (teal/cyan pour la donnée, la
  braise n'apparaît qu'en mots).

## V3.19 — LE SALON : la constellation invitable ✅ (idée Hugo, livrée 2026-09-04)

Le cadavre exquis historique se jouait en salon, entre amis, à
l'aveugle — le rite est porté. Un anneau peut naître derrière une
porte : **un lien unique**, porté par le semeur à qui il choisit. Le
lien EST l'invitation (l'alternative « quasi gratuite » documentée
pour les clusters) — et la boucle de découverte est native : pour
poser sa ligne, l'invité entre dans le vide.

- **Arbitrages (recommandations adoptées, toutes réversibles)** :
  UN LIEN par anneau (chaque porteur pose une ligne, la règle
  un-inconnu-une-ligne intacte — invitations nominatives → Roadmap+) ·
  CACHÉ EN ÉCRITURE (un salon ouvert n'existe pas sur la carte, pas
  d'éther à deux classes ; refermé, l'artefact rejoint le ciel,
  indiscernable d'un poème d'étrangers) · **la clé est une
  capability** : 16 octets aléatoires en hex, la base ne garde que
  l'empreinte sha256 (un dump ne tient aucune porte), le clair vit
  dans le lien et sur l'écran du semeur — une fois.
- **Le claim EST la contribution** : la clé se vérifie DANS la
  transaction qui écrit la ligne (`KENOS_INVITE_UNKNOWN` — absent et
  faux se ressemblent, la porte ne dit rien). Aucun registre
  d'invités, aucun siège fantôme ; le lien meurt avec l'anneau
  (purge inchangée : ouvert 7 j, refermé une lune).
- **La porte SQL** : `seed_constellation(+p_invited)` rend la clé une
  fois · `contribute_line` / `peek_previous_line` l'exigent ·
  `fetch_invited_constellation` résout les MÉTADONNÉES seules (jamais
  la clé) · `fetch_constellations` ignore les salons ouverts.
- **Le seuil de l'invité** (`/#/c/<clé>` — hash routing GoRouter,
  zéro config serveur, prêt pour universal links le jour des stores) :
  un invité neuf croise le Seuil d'abord (`returnTo` + `onEntered` —
  le retour sur la même route est un no-op GoRouter, l'écran réagit
  lui-même), puis figure d'attente (stations de l'angle d'or,
  pleines/creuses), progression honnête, POSER MA LIGNE/PHRASE — le
  rituel existant, verbatim. Six états : résolution, clé morte (« LE
  SALON S'EST TU »), refermé (→ lire l'artefact public), déjà
  contribué, injoignable (+ RÉESSAYER), l'invitation.
- **Le semeur** : le seuil du cadavre choisit son public — DANS LE
  VIDE (défaut) ou EN SALON — puis la feuille de partage montre le
  lien UNE fois (PARTAGER `share_plus` / COPIER, fermeture uniquement
  par « J'AI PARTAGÉ » : la clé ne se perd pas par accident).
- **Observatoire** : compteur `salons_seeded` (sans contenu, même
  transaction) et `salons_open` dans l'état vivant. **Braise** : la
  main tendue de l'invitation — ember, avec parcimonie ; ROSE reste
  réservé à la destruction.
- Roadmap+ : invitations nominatives par siège, universal links /
  stores, URLs en chemin, ~~ancre locale des salons ouverts pour les
  participants, métrique `salon_opened`, mémo « mes salons »~~ (✅
  ancre locale + mémo « mes salons » → V3.31), mélange
  inconnus/invités dans un même anneau.

Gates : 174 invariants pgTAP (+22 : la clé rendue une fois et
l'empreinte ≠ clé, salon ouvert invisible / refermé visible, refus
sans et avec fausse clé, auto-close par la porte, peek gardé,
artefact public, aucun payload client ne porte la clé, chemin public
inchangé, métrique, empreinte inaccessible aux clients), 272 tests
Dart (+20 : parité démo de la porte, forme du lien, les états du
seuil, le parcours Seuil→salon, le panneau de partage, le choix du
public), analyze 0, e2e 28/28 (+10 sur l'éther local réel).

## V3.20 — Le garde-semeur et le faucheur (2026-09-06)

Le produit est public : l'audit anti-spam de lancement a montré un
socle réel (1 écho / 20 s, 1 lecture / 5 s, 3 vagues / 5 s, une
ligne par main par anneau, longueurs bornées serveur) — et deux
failles. Toutes deux colmatées :

- **Le garde-semeur** (trigger `BEFORE INSERT` sur
  `kenos_constellations`) : l'ancienne cadence ne comptait que les
  anneaux où l'appelant avait ÉCRIT — un script qui ne faisait que
  semer échappait à toute limite. Le trigger tamponne `seeder_id`
  (JWT serveur, jamais servi : `fetch_constellations` liste ses
  colonnes) et impose **1 semis / 2 min par main** et **5 anneaux
  ouverts par main** (en refermer un libère la place). Les mains de
  l'éther (jardiner, curater, migrations — sans JWT) sont exemptées ;
  être trigger le rend insensible aux réécritures futures de
  `seed_constellation`. Les anneaux survivent à leur semeur
  (`on delete set null`).
- **Le faucheur** : `kenos_purge` concentrait toutes les règles de
  rétention mais personne ne l'appelait jamais. pg_cron maintenant :
  `kenos-purge` chaque heure (:17) et `kenos-garden` chaque jour
  (07:30 UTC, remet le champ d'anneaux à 14). Le spam a désormais un
  fossoyeur automatique.
- Roadmap+ (au chaud) : **CAPTCHA sur l'entrée anonyme** (réglage
  dashboard Supabase, hCaptcha/Turnstile) — toutes les limites sont
  par compte, créer N comptes multiplie tout par N ; Supabase bride
  les signups par IP (~30/min) mais rien ne prouve l'humanité.
  À envisager si le trafic monte ou au premier incident.

Gates : +15 invariants pgTAP (`seed_guard.sql` : le trou bouché, la
cadence, le plafond, la place libérée, l'exemption sans claims,
l'absence de fuite du semeur) ; fixtures `rpc.sql` pliées à la
cadence (backdating selon la convention du fichier, mains de l'éther
sans claims). Suite pgTAP complète verte.

## V3.26 — L'origine et le voyage (2026-09-08)

La notion perdue de parcours revient à l'interception : chaque
lecture devient l'histoire d'un déplacement.

- **Le voyage conté** : la révélation lecteur gagne sa télémétrie —
  « DÉRIVÉ PENDANT … », « LANCÉ À X A.L. DE TON ŒIL » (distance
  réelle du point de lancement à l'œil au moment de l'interception,
  la devise A.L. du compteur de dérive).
- **L'origine réelle** (opt-in) : « NOMMER L'ORIGINE » au Miroir —
  le navigateur résout pays · région · ville (lookup IP libre, sans
  clé, UNE fois par session), l'auteur voit exactement ce que le
  lecteur apprendra. Le libellé voyage avec le sceau, servi SEULEMENT
  dans le bundle de consommation atomique — jamais sur la carte,
  jamais dans aucun fetch (pgTAP le veille). Borné à 96 caractères.
- **Privacy par architecture** : le lookup se fait dans le navigateur
  de l'auteur — l'éther ne voit jamais l'IP, seulement le libellé
  choisi. Anonymat par défaut, origine par choix.
- Hotfix au passage : un relicte 6-arguments de `launch_echo`
  (l'aube pré-média du projet) rendait PostgREST ambigu — mort, et
  sentinelle pgTAP : un seul `launch_echo`, pour toujours.

Gates : +7 pgTAP (`echo_origin.sql` : stockage, bundle, non-fuite
carte, borne 96, appel 8-args des clients déployés, sentinelle
d'unicité) ; +3 tests Dart (`origin_voyage_test.dart` : rivage,
anonymat préservé, distance tue à portée de main) ; parité démo
complète. 278 Dart verts, analyze 0, preuve live REST en prod.

## V3.28 — La Légende du Ciel (2026-09-08)

Le constat (Hugo) : « toujours des problèmes de répartition et
d'orbite — on doit mieux comprendre visuellement l'organisation pour
naviguer dans l'espace. » Trois causes structurelles, trois
arbitrages (2026-09-08), une même loi : le ciel doit se lire.

- **Les essaims en coques** : la bande hash-continue (0.075-0.145)
  devient TROIS coques discrètes (0.085 / 0.110 / 0.135), chacune à
  tempo fixe (210/300/390 s) — chaque anneau tourne comme un anneau,
  trois voies lisibles par planète au lieu d'un brassis. Les guides
  dessinés disent enfin vrai (l'ancienne paire 0.08/0.13 mentait).
- **Naître là où on dérive** : les coordonnées de lancement ne sont
  plus aléatoires — l'écho naît dans la bande de gravité de sa
  planète d'intention (`launchCoordsFor`). Le fetch par secteur, la
  télémétrie A.L. et les ancres de lignée racontent la même histoire
  que l'écran. Parité démo exacte.
- **Les errants ramenés** : l'anneau 0.62-0.74 vivait largement HORS
  du ciel naviguable — des rumeurs hors-cadre. Ramené à 0.55-0.65 :
  le lointain reste le lointain (clair de l'aphélie de Vénus), mais
  la marge du voyageur le visite vraiment.
- **LA CARTE DU CIEL** : le bouton CARTE (HUD) ouvre le schéma du
  système à l'échelle — cœur et exclusion, voies des ancrès et
  positions vivantes, coques, phare, anneau des errants, champ du
  repos, ton œil et son rayon de réception. Chaque corps nommé est
  un départ : la caméra glisse vers sa position vivante. Trois lois
  en légende : les échos orbitent l'intention qu'on leur confie ·
  les vestiges reposent — la culture ne tourne pas · les comètes
  traversent tout : des pensées portées.

Gates : +4 tests Dart (coques : appartenance et tempo par coque ;
naissance : bande de la bonne planète, bornes, déterminisme ; errants
bornés ; carte : construction, lois, voyage-referme) ; suite complète
284 verts, analyze 0. Les positions rendues changent à l'ouverture
suivante (coques nouvelles) — voulu : c'est la lisibilité demandée.

## V3.31 — L'Ancre du Salon ✅ (livrée 2026-09-10)

Le trou était en prod : le semeur refermait les deux feuilles sans
copier le lien — et sa propre porte lui devenait invisible pour
toujours (l'anneau ouvert n'existe pas sur la carte, le lien n'est
montré qu'une fois). L'ancre referme ce trou sans plier une loi :

- **Le mémo des portes** (`SalonAnchorStore`) : chaque appareil
  retient les salons ouverts qu'il porte — semeur dès le semage,
  invité dès sa première ligne revendiquée. La clé vit en
  `secure_storage` : le contrat « la clé existe dans le lien et sur
  l'appareil du porteur, nulle part ailleurs » tient, littéralement.
  Aucun contenu : jamais une ligne, jamais un poème — où dort
  l'anneau, comment frapper, rien d'autre.
- **La braise sur la carte** : graine ember et halo fin là où dort
  l'anneau — visible de son porteur seul. Pas de stations : l'anneau
  caché ne se dessine pas. Mains ayant donné : l'orbite fine « mine »
  en ember (grammaire partagée avec les cadavres publics). Statique
  et sobre — ROSE reste réservé à la destruction, rien ne bouge seul.
- **Le tap frappe à la porte** : ouvert et mains vides → l'offre de
  contribution (le semeur n'est qu'un étranger de plus pour son
  poème) ; ligne déjà donnée → « TA LIGNE EST DÉJÀ DANS CE CORPS » ;
  refermé → l'ancre se dissout, l'artefact public se lit aussitôt
  (indiscernable, la loi tient) ; mort → « LE SALON S'EST TU »,
  l'ancre s'en va avec la clé.
- **La loi des sept jours, en local** : une ancre plus vieille que
  le fauchage des anneaux ouverts se taille seule au chargement —
  même coupée du réseau, la mémoire ne garde pas des clés mortes.
- **Rafraîchissement** : ouverture de la carte et retour au premier
  plan, jamais dans le souffle des 90 s — les portes ne tirent pas
  sur l'éther.

Gates : +7 tests Dart (mémoire des portes : survie au redémarrage,
upsert, ordre, oubli, sept jours, JSON corrompu, zéro contenu) ;
suite 295 verts, analyze 0. Aucun SQL touché : la base ne sait
toujours pas qu'une porte est gardée — l'indiscernabilité de
l'artefact refermé reste totale.

## V3.32 — La Porte Ne Ment Plus ✅ (livrée 2026-09-11)

La plaie venait de prod : partout où l'app proposait une ligne, le
refus tombait à l'envoi — « L'ÉTHER A REFUSÉ LA LIGNE. », sans
raison. Deux causes, deux remèdes :

- **Le peek est la vérité de la porte** : la feuille demande déjà la
  ligne précédente à l'éther en s'ouvrant — elle avalait toutes les
  réponses et offrait son clavier même à un anneau mort. Un refus
  `KENOS_*` (anneau fauché à sept jours — `KENOS_NOT_FOUND` —,
  refermé ailleurs, clé de salon morte) tue maintenant le compositeur
  avant le premier mot : la feuille dit ce qui est vrai (« CET ANNEAU
  A RETOURNÉ AU VIDE. », « LE POÈME S'EST REFERMÉ AILLEURS. ») et
  n'offre plus que « RETOURNER AU VIDE ». Seul un éther injoignable
  laisse l'offre en place (fail-open, comme `hasContributed`) — rien
  n'a été refusé, le ciel était loin.
- **Chaque refus dit son nom** : `KENOS_NOT_FOUND`,
  `KENOS_UNAUTHENTICATED` et l'injoignable réseau (« L'ÉTHER EST
  INJOIGNABLE — LA LIGNE RESTE À TOI. ») entrent dans la grammaire de
  `contributeRefusalMessage` ; le message générique ne survit que
  pour un vrai refus PostgREST sans code connu. Le semis reçoit la
  même honnêteté : cadence (« LE CIEL SOUFFLE — DEUX MINUTES ENTRE
  DEUX ANNEAUX. ») et plafond de cinq anneaux ouverts (« TA MAIN
  TIENT DÉJÀ CINQ POÈMES OUVERTS. ») — les deux gardes actionnables,
  avant le silence.
- **Contrat** : `peekPrevious` propage les refus `KENOS_*` (null
  reste « le poème n'a pas commencé ») — le panneau de contribution
  est le seul appelant, la parité démo tient (`SalonKeyRefused`
  traverse).

Gates : +9 tests Dart (`dead_ring_test` : anneau dissous, refermé,
clé morte — jamais de clavier, jamais de ligne partie vers un mort ;
injoignable — fail-open ; mappers contribution et semis exhaustifs) ;
suite 304 verts, analyze 0. Aucun SQL touché.

## V3.33 — Le Corpus du Lundi ✅ (livrée 2026-09-11)

L'audit du LAUNCH_KIT disait vrai : le backlog d'artefacts ne tenait
plus que neuf lundis (à sec mi-novembre) — et le lundi de l'artefact
est un moteur de la vague d'annonces. Vingt slots curatés (11-30)
portent la réserve à vingt-neuf lundis, jusque début avril 2027.

- **La loi tient** : vrais fragments du domaine public, crédités
  (poète + œuvre + année), 4-7 lignes — la forme de l'anneau, jamais
  une ligne inventée. Huit voix françaises (Rimbaud, Apollinaire,
  Nerval, Lamartine, Verlaine, Mallarmé, Charles d'Orléans, La
  Fontaine), douze anglophones (Whitman, Byron, Stevenson, Yeats,
  Housman, Wordsworth, Emily Brontë, Edward Thomas, Hardy, Teasdale,
  Burns, Clare) — et les ciels y sont chez eux : « Of cloudless
  climes and starry skies », « Under the wide and starry sky »,
  « Ma seule étoile est morte ».
- **Domaine public vérifié poème par poème** : auteur mort depuis
  plus de 70 ans ET publication d'avant 1929 — les deux régimes
  satisfaits, l'Union comme l'Amérique disent oui. Au moindre doute
  sur un texte ou une édition, le poème est écarté, jamais deviné.
- **Insertion idempotente** au format exact du corpus (apostrophes
  ASCII dans le JSON, `''` doublé dans les littéraux SQL) ;
  `on conflict (slot) do update` rafraîchit les textes sans jamais
  toucher `released_at` — un slot libéré reste dépensé. Gates en
  conteneur jetable : 30 slots, 4-7 lignes chacun, slugs uniques,
  re-jeu vert (INSERT 0 30 deux fois).

Aucun code, aucun schéma : la mécanique V3.30
(`kenos_artifact_release`, cron du lundi 06:45 UTC) reste exactement
celle qui vit en prod. Déploiement quand la sélection est relue :
`bash scripts/prod_admin.sh filemulti
supabase/snippets/artifact_backlog.sql` (l'en-tête du fichier dit
tout). La relecture de goût n'est pas déléguée.

## V3.34 — La profondeur au voyage ✅ (livrée 2026-09-14)

Le constat (Hugo) : « peut-on améliorer la spatialisation, les notions
de voyages et distance ? » Le voyage était réel mais PLAT : la
parallaxe existait (accéléromètre, z par étoile) et ne bougeait pas
quand on voyageait — un seul plan de vitesse, paner ne donnait aucune
sensation de traversée.

- **Le champ profond** (`DeepFieldPainter`) : deux couches de poussière
  ancrées dans le monde mais chevauchant PLUS LENTEMENT que lui —
  facteurs 0.30 (le champ lointain, 90 motes) et 0.55 (la dérive
  proche, 48 motes). L'œil avance, le monde défile à sa vitesse, la
  poussière traîne derrière : le pan devient un passage, pas un
  scroll. Scenery, jamais matière : rien à lire, rien à tenir, rien
  compté — IgnorePointer, sous toutes les couches du monde, aucune
  interaction avec le champ de réception ni le souffle.
- **Le zoom aussi recule** : les couches profondes grossissent moins
  sous le pincement (zoom effectif `1 + (z−1)·f`), la poussière reste
  poussière — jamais un disque.
- **Déterministe par LCG stable** (pas `Random` : sa graine est
  définie par l'implémentation, et le ciel lointain doit être le même
  partout) ; recouvrement de viewport prouvé par test pour tout état
  légal de la caméra ; culling par mote (une comparaison hors écran).
  Zéro ticker : le champ lointain ne respire pas, il ne fait que
  reculer.

Gates : 10 tests Dart (`deep_field_test` : lois des couches,
déterminisme, bornes du plan, l'exactitude du facteur — la poussière
recule de f·δ quand le monde défile de δ — recouvrement pour toute
caméra légale, smoke de peinture, shouldRepaint) ; suite complète
327 verts, analyze 0. Zéro backend, zéro migration, parité démo
triviale (le décor n'a pas d'éther).

## V3.35 — Les paysages du vide ✅ (livrés 2026-09-14)

La distance était un nombre (le compteur A.L.) et un rayon (le champ
de réception) — jamais des LIEUX. Trois territoires, dits par le rayon
au cœur, alignés sur les lois existantes du ciel :

- **LE GOUFFRE** (r < 0.19) : le quartier du trou noir, juste au-delà
  de l'exclusion du repos (0.15) — où les comètes frôlent et rien ne
  repose. **LES JARDINS DE L'INTENTION** (0.19–0.54) : les deux voies
  et leurs coques — Polaris (r ≈ 0.523) veille le système, elle
  n'appartient pas au pays lointain. **LE PAYS LOINTAIN** (r ≥ 0.54) :
  au-delà de la bande de Vénus (0.515), les errants (0.55–0.65) y
  vivent — le vocabulaire de la CARTE DU CIEL, tenu.
- **Le HUD dit toujours où dérive l'œil** : la ligne silencieuse porte
  le territoire (« DÉRIVE 0.42 A.L. · LES JARDINS · … ») — la distance
  devient un lieu, pas qu'un nombre.
- **La traversée murmure, une fois** : franchir un territoire le dit
  en un souffle (titre machine + ligne serif, la grammaire du
  murmure d'œil), 7 s, IgnorePointer — puis le ciel s'en tait pour
  toujours. Le territoire de NAISSANCE n'est jamais salué (le ciel ne
  se salue pas lui-même) ; le franchir au retour, si.
- **Le drone boit le rayon** : la courbe `droneFactor` — plein dans
  les jardins (1.0, le son des pensées en orbite), bu par le gouffre
  (0.5), mince au pays lointain (0.6). L'axe du VOLUME seulement :
  l'axe du pitch appartient au Mindful Hold, les deux couplages ne se
  combattent jamais. epsilon 0.05, best-effort, muet en repli.

Gates : 13 tests Dart (`void_territories_test` : bornes honnêtes
contre l'exclusion, le coin de Polaris (0.523 — elle jardine), la
bande des errants, nœuds et jambes de la courbe du drone ;
`territory_whisper_test` : le paysage se dit en le traversant, UNE
fois — le territoire de naissance jamais salué, le retour si ; le HUD
dit toujours où dérive l'œil) ; suite complète 327 verts, analyze 0.
Zéro backend, zéro migration — le murmure vit sur le pouls de la
caméra, jamais sur un timer propre.

## V3.36 — La chute des jours ✅ (livrée 2026-09-14, révisée à la livraison)

La promesse non tenue de V3.7 : « les échos non interceptés à la
dérive s'approchent du trou noir jusqu'à la purge des 30 jours ».
Le retour de Hugo le 14/09 la rendait urgente : « on a du mal à
comprendre la notion de distance et la durée depuis laquelle un écho
dérive » — le temps et l'espace du ciel étaient déconnectés, un écho
de 29 jours orbitait comme un écho frais. La chute les fusionne :
**l'âge devient une distance**.

- **La loi (révisée)** : l'orbite d'un écho non lu DECROÎT avec l'âge —
  48 h de grâce dans sa voie (une pensée fraîche ne s'affaisse
  nulle part), puis chute linéaire sur le reste de sa lune, de sa
  coque jusqu'au bord du monde qu'on lui a confié (`landingRadius`
  0.02). La purge à 30 jours est l'atterrissage : **ce qui n'est
  jamais lu rentre chez son intention**. Autour de chaque monde,
  l'essaim se lit désormais trié radialement par temps de dérive.
- **Pourquoi tomber vers le monde et non vers le trou noir** (la
  variante de la première spec, écartée) : le fetch par secteur croit
  aux coordonnées de largage STOCKÉES ; une mourante rendue près du
  cœur serait invisible — son rect d'origine est loin. La chute vers
  le monde garde chaque mote DANS la bande de sa planète : le culling
  reste honnête, zéro SQL, zéro fetch en plus. Et le ROSE reste pur —
  réservé au trou noir, à l'accrétion et au burn ; une pensée qui
  rentre chez elle n'est pas une destruction. Le puits par union de
  la première spec : mort avec la variante qui le motivait.
- **Les arbitrages, pris (réversibles)** : (c) les scellées tombent
  aussi — même l'auteur voit sa confidence approcher du monde (la loi
  ne connaît pas l'auteur, testé) ; (b) la touche rose des derniers
  jours : refusée — la position EST le récit, aucun compteur, aucune
  étiquette, aucun coût visuel. Les comètes ne tombent pas : elles
  traversent déjà tout, elles meurent à leur manière (testé).
- **La distance lisible, aussi** : le souffle du HUD porte désormais
  ce que coûte la lumière la plus proche — « SOUFFLE VERS 3 H —
  0.84 A.L. » — la devise A.L. de la carte, enseignée en voyageant.
  La CARTE DU CIEL gagne sa quatrième loi : « les pensées non lues
  retombent vers le monde qui les porte ».
- Reduce-motion : la chute est une POSITION, pas une animation
  (l'époque gèle, l'âge passe — comme les orbites). Démo : parité
  exacte, le seed couvre tous les âges.

Gates : +5 tests Dart (`kenos_system_test` : la grâce — 47 h sur SA
coque à 1e-9 ; la chute monotone, atterrissage à la lune pile ; les
scellées soumises à la même loi ; les comètes vieillies traversent
toujours) ; +2 (`parallax_math_test` : la cadence du scintillement) ;
`sky_map_test` étendu à la quatrième loi ; suite complète verte,
analyze 0. Aucun SQL touché.

## V3.37 — Le pas des étoiles ✅ (livrée 2026-09-14)

Le signalement de Hugo : « en zoom maximal les échos qui se
déplacent saccadent ». Deux causes dans la machinerie de dérive :

- **Le layout par étoile et par frame** : `RenderStarShift` répondait
  à chaque mise à jour d'orbite par un `markNeedsLayout` — un passage
  de layout complet par étoile visible et par frame, là où l'offset
  n'est lu que par `paint` et le hit-test (les tailles ne changent
  jamais). C'est `markNeedsPaint` désormais : le raster en cache se
  recomposite, rien ne se relayoute.
- **Le plafond 30 fps du scintillement** : l'horloge des lueurs
  lointaines ne battait qu'un tick sur deux (la batterie du
  sanctuaire) — invisible à l'œil au repos, lisible en saccades dès
  que le zoom ×8 amplifie les vitesses. `glimmerFullRate` : passé
  `deepWatchZoom` (3×) le champ suit chaque battement ; en dessous le
  demi-rythme tient.
- Piste documentée si les saccades persistent sur appareil (non
  corrigée faute de profil) : les cercles pleins des voies/coques
  dans `SystemPainter` à 12.5 Hz (des rayons ×2.5 en zoom profond),
  et le raster des halos soufflants à 4 Hz — candidats à un
  respiration du pas ou à des arcs clippés, à trancher sur profil
  DevTools, pas au doigt mouillé.

Gates : +2 tests (`parallax_math_test` : le seuil du plein rythme) ;
`StarShift` inchangé en comportement visible (la suite widget le
couvre) ; suite complète verte, analyze 0.

## V3.38 — Le nom qui chevauche son monde ✅ (livrée 2026-09-14)

Le signalement de Hugo : « problèmes d'affichage et de décalage au
survol sur le module la carte ». Le coupable : l'étiquette de survol
des corps nommés (desktop) était figée à SA PREMIÈRE position — elle
ne se recalculait qu'au changement de cible, jamais pendant. Trois
défauts en découlaient : un monde qui orbite (la Lune, Vénus) ou un
ciel qui panne sous un pointeur immobile laissait le nom flottant au
vide ; l'ancrage en pixels fixes (−60/−44) imprimait le nom SUR le
corps dès le zoom profond ; le clamp supposait une largeur de 128 px.

- **L'état porte la CIBLE, jamais la position** : `_hoverTarget`
  (record wanderer/index, comparaison par valeur — un déplacement DANS
  le même monde ne coûte aucun setState). L'étiquette dérive sa place
  en direct sur le battement des cieux (le monde survolé continue
  d'orbiter) ET sur le pouls de la caméra (le ciel glisse sous le
  pointeur immobile). Un `Positioned` statique à l'origine porte une
  étiquette translatée — le ParentData ne vit jamais dans les
  builders qui battent.
- **L'ancrage honnête** : le nom se pose à DROITE de la zone de tap du
  corps (`planetTapRect`/`wandererTapRect` + 10 px) — à tout zoom la
  zone grandit avec le monde, le nom ne le recouvre jamais ; clamp
  rapporté à la largeur réelle du viewport.
- Reproduit et épinglé par tests AVANT la correction (l'ancien code
  échoue les trois : nom centré sur le monde, immobile au pan, largeur
  supposée) ; vérification visuelle tentée sur la PWA locale — le
  canvas vivant à 60 fps a raison de la surface de capture IAB, le
  test widget reste la preuve.

Gates : +3 tests Dart (`hover_label_test` : naît à côté jamais dessus,
suit le monde au pan ~120 px tolérance glide/orbite, quitte le monde
→ nom éteint) ; suite complète 337 verts, analyze 0.

## V3.39 — La carte retrouvée ✅ (livrée 2026-09-14)

Second signalement de Hugo, décisif : « il y a toujours un décalage…
la carte n'affiche QUE LA LUNE ». Le vrai coupable n'était pas le
survol (V3.38 a corrigé un vrai défaut, mais pas CELUI-LÀ) : le
schéma de LA CARTE DU CIEL plantait **en plein peinture**. Son
`_labelAt` créait un `TextPainter` NU — sans `textDirection` — et
sous le Flutter courant, `layout()` lève `Bad state`. L'exception
tombe au PREMIER libellé du schéma… LA LUNE. En release, le canvas
garde ce qui fut dessiné avant le jet et saute le reste : **une voie,
un monde sans nom — et plus rien**. Pas de Vénus, pas de Polaris, pas
d'errants, pas de cœur, pas d'œil. Le « décalage » et le « que la
lune », mot pour mot.

- **Pourquoi la suite n'a rien vu** : `sky_map_test` affirmait
  `find.text('LA CARTE DU CIEL')` — or `find` parcourt l'arbre des
  widgets, jamais les pixels ; une feuille dont le peintre jette
  reste « trouvable ». Seule une capture raster (golden) a exposé
  l'exception — le harnais temporaire a rendu la feuille : noire.
- **Le correctif** : `textDirection: TextDirection.ltr` sur le
  TextPainter du schéma (un painter nu n'a pas de DefaultTextStyle
  ambiant à qui se fier). L'Observatoire (`spectrum_bars`) l'avait
  déjà — le grep des `TextPainter(` nus ne trouve plus que la CARTE.
- **La garde** : un paintsmoke réel dans `sky_map_test` — les
  RenderCustomPaint de la feuille peints sur un vrai canvas ; toute
  exception de peinture tue le test désormais. (Une golden commitée
  aurait divergé par les fontes entre macOS et la CI ; le paintsmoke
  est déterministe partout.)
- Preuve du rétablissement : le golden du harnais passe de 7 Ko de
  noir quasi pur à 47 Ko de schéma complet (voies, coques, mondes
  étiquetés, errants, cœur, œil, chips, légende).

Gates : +1 test (`sky_map_test` : le schéma se peint SANS exception) ;
suite complète 338 verts, analyze 0. Une ligne de code changée — la
plus rentable du projet.

## V3.40 — Le vide traversable ✅ (livrée 2026-09-14)

Le signalement de Hugo : « des temps en temps des corps célestes se
positionnent vraiment trop près du bord de l'espace — difficilement
atteignables, et ça casse l'aspect immensité ». La cause est
GÉOMÉTRIQUE : les anneaux sont des cercles autour du cœur, l'éther un
carré [0,1] (+ une marge d'œil de 0,1). Les errants (r 0,55–0,65)
DÉPASSENT le carré sur les axes — Europe file jusqu'à x = 1,15 quand
l'œil ne voyait jamais au-delà de 1,10 : littéralement invisible et
inatteignable à certains passages. Vénus à son aphélie (0,87) et
Polaris dans son coin (0,13) colletaient le mur.

- **La réponse : agrandir le vide, pas reculer les corps.** La marge
  traversable passe de 0,1 à **0,5** — l'œil chevauche [−0,5, 1,5] :
  au-delà de la dernière lumière il existe du vide VRAI et
  traversable. Chaque corps nommé devient centrable à tout instant
  (loi épinglée par test sur 32 échantillons d'un jour et demi — les
  croisements d'axes compris), et « LE PAYS LOINTAIN — et le vide est
  plus vaste » devient une vérité qu'on peut parcourir. Le fetch par
  secteur reste honnête (le rect est clampé à [0,1] serveur ; hors de
  l'éther, il se dégénère et ne demande rien).
- **Le champ profond suit** : plan du décor élargi à [−0.4, 1.4],
  densité portée à 110/60 motes — la traversée du vide garde sa
  profondeur jusqu'au bout (couverture re-prouvée par le test existant
  qui énumère les caméras légales).
- **La CARTE** : l'œil du voyageur au-delà du rim se tient au bord du
  schéma (la direction gardée — le vide n'est pas la carte à dessiner).
- Reculer les errants à la place fut écarté : le monde se serait senti
  plus PETIT (le pays lointain ramassé dans le carré), l'inverse du
  symptôme signalé.

Gates : +2 tests (`travel_camera_test` : tout corps nommé centrable à
tout instant ; le vide reste borné — le monde n'est pas infini) ;
suite complète 340 verts, analyze 0. Zéro backend : la géométrie du
voyage vit client.

## V3.41 — Les deux portes ✅ (livrée 2026-09-14)

Le signalement de Hugo : les deux boutons d'action principaux
(SEMER UNE CONSTELLATION / FORMULER UN ÉCHO) sont « trop discrets, et
le violet sur fond d'espace est pas top ». L'audit confirmait : 9 px
de texte, la porte ÉCHO TRANSPARENTE (les étoiles imprimaient à
travers les mots), la porte CONSTELLATION en indigo 0.55 sur noir (le
violet boueux), et 36 px de haut — sous le plancher 44 px du projet.

- **Design Readiness Gate** : une seule famille, « LES DEUX PORTES »
  (`_GateDoor`) — la hiérarchie porte par la LUMIÈRE, pas par le
  bruit. La première porte (le Miroir, le geste du produit) : remplissage
  opaque teal 0.10 sur Void Black, bordure teal 0.85, texte pureLight
  0.95 à 10.5 px, souffle teal ~4 s — la lumière respire, LE TEXTE
  JAMAIS (plus de scale : l'espace entre les mots reste stable,
  lisible). La seconde porte : même famille un cran plus bas —
  hairline pureLight, texte 0.82, sans souffle. Cibles ≥ 44 px,
  `Semantics(button)`, relâchement qui tamise. **L'indigo meurt sur
  les portes** — il vit sur la carte (anneaux, artefacts fermés), là
  où il a du contraste ; registre tenu, aucun jeton neuf, ROSE
  toujours interdit.
- **Moins de Material, plus du registre** : le bouton cadavre était
  un OutlinedButton Material — le registre interdit les widgets
  brandés par défaut ; les deux portes partagent désormais le même
  composant signature.
- Au passage, un défaut de conception des tests de survol (V3.38)
  fut corrigé : ils visaient La Lune à l'horloge réelle — son orbite
  basse passe derrière les portes du bas à la mauvaise heure. Les
  sondes portent désormais La Lune à un point connu par un drag
  exact sans inertie (doigt immobile au relâcher) : les tests ne
  dépendent plus de l'heure.

Gates : +2 tests (`gates_test` : deux portes ≥ 44 px, remplissages
OPAQUES (alpha 1.0 — le ciel n'imprime pas à travers), bordures teal
ou lumière (plus de violet), la première porte porte le souffle et la
voix pleine) ; preuve visuelle par golden temporaire (texte 1,5–2× le
HUD, hiérarchie lisible) ; suite complète 342 verts, analyze 0.

## V3.42 — Le sens du Miroir ✅ (livrée 2026-09-14)

Le signalement de Hugo : « l'outil de formulation n'a pas le bon
sens — on ne voit pas qu'on peut catégoriser ou attacher une photo,
un son, un lien… ça arrive trop en bas et c'est trop discret ».
L'audit tenait : le champ de texte était `Expanded` — il mangeait
tout l'écran et poussait SOUS LE PLI, en chuchotant (9 px, alpha
0,55), tout ce que l'outil propose : l'intention (APAISER · CONFIER ·
ÉCLAIRER, texte nu), les attaches (`IMAGE · SON · PORTE`, mots
séparés par des points), l'origine.

- **L'intention d'abord** : les trois intentions montent SOUS le
  titre, en pastilles véritables — la sélection porte SA lumière
  (remplissage teinté du thème, bordure, texte), les autres gardent
  un hairline. Catégoriser se voit AVANT d'écrire : c'est la gravité
  de l'écho, pas une note de bas de page.
- **L'éditeur borné** : minLines 4, maxLines 9, plus jamais
  `Expanded` — la confidence a de la place sans manger l'écran.
  L'échafaudage `IntrinsicHeight`+`Center` (qui exigeait un enfant
  flexible pour absorber le clavier) cède la place au pattern
  remplir-sinon-scroller : la colonne s'étire et se centre quand elle
  est petite, scrolle quand elle est grande.
- **Les attaches vues avant d'être choisies** : une ligne serif dit
  ce qui peut voyager (« Une seule chose peut voyager avec elle,
  scellée sous la même clé »), et trois puces à bordure portent un
  **＋ visible** — `＋ IMAGE`, `＋ SON`, `＋ PORTE` (le ＋ vit À CÔTÉ du
  nom : les libellés exacts restent, les tests du dialogue de porte
  les épinglent). Attaché → la puce passe teal, le ＋ devient ·.
  L'enregistrement actif reste ARRÊTER — en teal désormais : arrêter
  un souffle n'est pas une destruction, le ROSE garde sa loi.
- **Le sceau en famille** : SCELLER & LANCER revêt la grammaire de la
  première porte (V3.41) — surface opaque lavée teal, bordure teal,
  10.5 px, voix pleine quand le sceau est possible, tamisée à 0.35
  quand il ne l'est pas. Toujours `OutlinedButton` : les tests du
  chemin d'envoi l'épinglent.
- **Un premier regard suffit** (loi épinglée par test sur 390×844) :
  intention, éditeur, attaches et sceau vivent dans le premier écran,
  dans cet ordre — rien ne se découvre en scrollant. Les harnais PII
  et porte-clavier passent en surface téléphonique (ils héritaient du
  800×600 par défaut, où la colonne enrichie dépassait le pli).

Gates : +3 tests (`mirror_sense_test` : l'ordre intention → éditeur →
attaches → sceau ; tout dans le premier écran ; trois ＋ visibles et
un éditeur né borné) ; preuve structurelle par golden temporaire
(pastilles sélectionnées teal, puces à bordure, sceau plein cadre,
rien coupé) ; suite complète 345 verts, analyze 0.

## V3.43 — Les grandes fenêtres ✅ (livrée 2026-09-14)

Le signalement de Hugo : boutons de création comme « miroirs », la
disposition est à revoir sur tablette et desktop. Large ne devait
plus être un téléphone étiré :

- **Les deux portes, côte à côte** (≥ 560 px) : deux portes de seuil
  se tiennent l'une à côté de l'autre, posées sur le même sol — la
  première garde son souffle de lumière plus haut. Sous 560, le
  téléphone garde l'empilement, là où vit le pouce.
- **Le Miroir en compositeur** (≥ 880 px) : la confidence possède la
  colonne de gauche, HAUTE (12–26 lignes — le desktop doit de la
  chambre au secret), et tout le reste se tient à droite :
  l'intention, les attaches ＋, l'origine, le sceau, le murmure. Un
  seul regard, rien ne scrolle. Sous 880, la colonne téléphonique de
  V3.42 reste, épinglée par ses tests. Les deux dispositions
  composent les MÊMES pièces (l'éditeur, les sections, le sceau
  extraits en méthodes partagées) — une seule loi, deux géométries.
- **LA LEÇON (attrapée par les tests, la plus chère de la
  session)** : le `Container` des portes portait
  `alignment: Alignment.center` — une boîte d'alignment S'ÉTEND à
  toute contrainte libre qu'on lui donne. Dans la colonne, il
  étalait la porte en largeur (inoffensif) ; dans le Flex horizontal,
  il a étiré chaque porte à 770 px de HAUT — le bloc avalait la
  moitié basse du ciel et **tout toucher de la carte**. Diagnostiqué
  par la chaîne de hit-test elle-même (`Align → SafeArea → Flex →
  porte`, au centre de l'écran). L'alignment est mort ; le padding
  symétrique centre déjà le texte. `CrossAxisAlignment.end` pose les
  portes sur le même sol.

Gates : +2 tests (`gates_test` : empilées sur téléphone, côte à côte
et même sol en large ; `mirror_sense_test` : le compositeur — le
secret à gauche, le sceau à droite, un regard) ; suite complète 347
verts, analyze 0.

**V3.43b — la mesure suit la disposition (2026-09-14)** : la capture
de Hugo à 1910×960 montrait le Miroir encore en colonne étriquée — le
compositeur large vivait TOUJOURS sous le cap téléphone de
`contentMaxWidth` (560) : deux colonnes serrées dans une bande
centrée, exactement ce que la disposition large venait corriger. Le
cap monte avec la disposition (`mirrorWideMaxWidth` 1020) : à 1910,
l'éditeur tient 507 px à gauche, les choix et le sceau se tiennent à
droite. Épinglé par le test (« l'éditeur ÉCHAPPE au cap »). Au
passage : une capture hébergeant un vieux bundle (PWA en cache) peut
montrer l'avant — recharger l'onglet avant de juger un déploiement.

**V3.43c — le compositeur est pour les fenêtres VRAIMENT larges
(2026-09-14)** : la seconde capture de Hugo (après rechargement fort)
montrait l'écueil inverse — sa fenêtre Retina fait 955×480 LOGIQUES :
le compositeur s'y déclenchait (≥ 880) et s'étalait bord à bord, mais
dans 480 px de haut l'éditeur haut poussait le sceau sous le pli.
Son mot de référence : « la partie constellation est bonne » — la
colonne unique propre et centrée. Le seuil monte à 1150 logiques :
sous lui, la colonne honnête (celle de l'écran constellation) sert
toutes les fenêtres ; au-dessus, le compositeur à pleine mesure.
Épinglé par test à 955×480 (empilement, sceau atteignable en un
geste).

**V3.43d — la colonne se tient au centre (2026-09-14)** : le verdict
final de Hugo tranchait net — le Miroir restait « ferré à gauche »
tandis que l'écran constellation était juste. Le code ancien du
Miroir portait un avertissement que la refonte V3.42 a supprimé avec
le `Center` : « sans le Center, la colonne s'épingle au bord gauche
(le bug de l'Aube, même famille) ». Le remplir-sinon-scroller a
remplacé `IntrinsicHeight`+`Center` — et perdu le Centre : toute
fenêtre plus large que la mesure montrait une colonne ferrée à
gauche, aucun test n'assertait le centrage. Le `Center` revient, au
-dessus du ScrollView exactement comme l'écran constellation — et le
test 955×480 épingle désormais le titre à moins de 40 px du milieu.

## V3.44 — Tous les supports, civilisés ✅ (livrée 2026-09-15)

L'audit demandé par Hugo après la série des grandes fenêtres :
qu'est-ce qui reste rugueux, par support ? Six livraisons d'un lot.

- **Le murmure « L'ÉTHER S'EST RAFRAÎCHI » (PWA)** : le service
  worker sert le dernier bundle INSTALLÉ jusqu'à la fermeture de
  tous les onglets — un correctif déployé y semblait « pas déployé »
  (cette confusion a mal jugé deux livraisons le 14/09). La barre
  (grammaire de la barre d'installation) parle quand un worker plus
  récent attend : RECHARGER recharge en contournant le cache
  (`?fresh=`), la frame suivante est le nouveau ciel. Vérifié au
  chargement, au focus, chaque minute — et `reg.update()` force le
  navigateur à chercher maintenant (il ne revient de lui-même que
  toutes les ~24 h).
- **ÉCHAP, le réflexe universel** : le Miroir se renonce au clavier
  (jamais pendant le scellement — une pensée en cours de scellement
  est au-delà du retrait, le geste aussi) ; les feuilles natives
  (CARTE, plaques) refermées par Échap sont désormais ÉPINGLÉES par
  test — un cadeau du framework qu'aucun test ne gardait.
- **La porte vit sous le curseur** : bordure et lavis se vivifient
  au survol des deux portes (pleine lumière), et les étoiles à
  portée de réception prennent le curseur main — le pointeur
  desktop sait enfin ce qui se tient.
- **Le téléphone plie l'inventaire** : sous 430 px, la ligne
  silencieuse garde DÉRIVE, le lieu et le souffle (le chemin de la
  maison et le où-suis-je) — les comptes (SCELLÉES,
  CONSTELLATIONS, VESTIGES) attendent un ciel plus large. Les puces
  ＋ passent à 44 px, le plancher du pouce.
- **La CARTE respire sur tablette** : ≥ 700 px, la mesure du
  schéma monte à 460 (les anneaux reprennent leur stature) ; les
  portes du HUD gagnent un cran de taille (11 px) au-dessus de 700.

Gates : +5 tests (`desktop_polish_test` : Échap renonce le Miroir,
Échap referme la CARTE, le survol vivifie la porte — alpha pleine
lumière, 390 px plie l'inventaire, la CARTE 460/compacte) ; suite
complète 353 verts, analyze 0.

Roadmap+ (arbitrages Hugo, hors lot) : **tenir une étoile au
clavier** (maintenir ESPACE 3 s comme le doigt — accessibilité et
desktop d'un coup, mais le rituel du hold se touche : à trancher) ·
**liens profonds du ciel** (un lieu du vide partageable en hash,
comme les salons `/#/c/<clé>` — généraliser le mécanisme).

## V3.45 — Ta main dans ce corps ✅ (livrée 2026-09-15)

Le signalement de Hugo : « j'ai du mal à repérer une constellation
fermée dans laquelle j'ai participé… on devrait au moins pouvoir
voir le résultat du cadavre exquis en tant que participant. L'aube
l'annonce pourtant. » L'audit a trouvé TROIS trous enchaînés — la
machinerie existait presque tout entière (mémoire des contributions
V3.31, lecture du poème refermé pour tous V3.13) mais elle ne se
voyait pas, ne guidait pas, et l'Aube mentait :

- **Le marqueur était invisible** : l'orbite « mine » faisait 4,2 px
  à alpha 0,45 DANS LA COULEUR DE L'ANNEAU — sur un artefact fermé
  indigo, une orbite indigo pâle parmi cent anneaux indigo. Elle
  passe en **EMBER** (la grammaire des salons : « mains ayant donné »
  — l'orbite ember), 5,5 px, alpha 0,85 : ta main se lit d'un coup
  d'œil sur tout ciel.
- **L'Aube prédisait des fermetures** : son compteur grimpe à la
  LIGNE (anneau encore ouvert), mais elle disait « s'est refermée ».
  Désormais elle dit vrai (« Ta main porte des poèmes d'étrangers…
  l'orbite ember les garde ») — et la fermeture RÉELLE est annoncée
  par la carte : au chargement des constellations, un poème de ta
  main refermé et non lu déclenche un murmure une-fois (« UN POÈME
  DE TA MAIN S'EST REFERMÉ » — refermé, lisible, ember) ; dit =
  mémoire persistante (`closureTold`), le ciel ne radote pas.
- **Rien ne menait au poème** : le souffle du HUD prend désormais la
  priorité du poème — « UN POÈME DE TA MAIN S'EST REFERMÉ — SOUFFLE
  VERS 3 H » jusqu'à la lecture (`PoemBreath`, pur). Le participant
  ne chasse plus : il suit le souffle, reconnaît l'ember, tape,
  relit.

Gates : +4 tests (`poem_breath_test` : le poème de ta main prend le
souffle — horaire exact ; ouvert/étranger/lu/gardé jamais ; le plus
proche gagne ; `closureTold` traverse le redémarrage) ; ligne d'Aube
épinglée réécrite (`awakening_test`) ; suite complète 357 verts,
analyze 0. Zéro SQL : toute la machinerie est locale, le poème
refermé reste public et indiscernable pour l'éther.

## V3.46 — La mesure du poème ✅ (livrée 2026-09-15)

La question de Hugo : « on ne sait pas comment la refermer… y a-t-il
un nombre maximal de lignes ? il faudrait un indicateur. » La réponse
existait mais était muette : chaque anneau naît avec une CIBLE de 4
à 7 lignes (tirée au semis) et **se referme de lui-même** quand la
dernière station se remplit — personne ne scelle un cadavre. La
figure d'angle d'or montrait les stations (pleines = données,
creuses = dues), mais la grammaire ne s'expliquait nulle part et
nulle part n'écrivait « N sur M ».

- **La feuille de contribution dit la mesure** : sous le titre, les
  stations en rang — `● ● ○ ○ ○` — puis la loi en machine :
  « LIGNE 3 SUR 5 — LA DERNIÈRE REFERME LE POÈME » (la chanson parle
  en phrases). La main sait où le poème en est, où il finit, et
  qu'elle tient la dernière quand c'est le cas.
- **Le guide une-fois des cadavres** apprend la loi : « les stations
  creuses disent ce qui reste : la dernière ligne le referme de
  lui-même » — en gardant la promesse de l'artefact indigo lisible
  par tous.
- L'accusé post-ligne disait déjà la fermeture (« LA CONSTELLATION
  S'EST REFERMÉE ») — il devient cohérent avec ce qui précède.
- Au passage : la feuille devient scrollable (la feuille-chanson
  débordait d'un pixel avec la mesure — et le champ méritait le
  pli clavier depuis toujours).

Gates : +3 tests (`poem_measure_test` : la mesure exacte 3/5 avec
deux pleines trois creuses ; la chanson en phrases ; la main
avant-dernière sait) ; suite complète 360 verts, analyze 0.

**V3.47 — l'anneau planté dit ce qu'il est (2026-09-15)** : la
question de Hugo : « pourquoi des constellations cliquables avec
"Personne n'a encore écrit"… un faux bouton de création ? » Ce ne
sont pas des leurres — ce sont les anneaux du JARDINIER (V3.14b :
le cron sème des anneaux OUVERTS pour qu'une première main ait
toujours où atterrir ; un semeur silencieux plante pareil). Mais
rien ne le disait : même le gardien du produit y voyait un leurre.
La feuille d'un anneau vierge dit désormais sa vérité — « Cet
anneau a été planté vide dans l'éther. La première ligne est à toi
— elle ouvrira le poème » — et le guide une-fois l'apprend aux
nouveaux (« Les tout vides sont des anneaux plantés »). Épinglé par
test (le mot « planté », la mesure d'accord : tout creux). 361
verts, analyze 0.

## V3.48 — Tenir au clavier ✅ (livrée 2026-09-16)

Le premier des deux arbitrages laissés ouverts par V3.44. La
friction du rituel est les 3 secondes et le champ de réception —
JAMAIS le doigt : ESPACE tenue sur une étoile focalisée arme le
même hold, ESPACE relâchée l'achève (chemin partagé `_startHold`,
répétition matérielle filtrée par l'état). Tab traverse les étoiles
vivantes (les scellées ne se focalisent pas — leur geste est une
affaire de pointeur délibéré), et l'étoile focalisée porte un fin
anneau teal — le pointeur du clavier, discret par nature. Au-delà
du champ, le murmure « TROP LOIN » — même loi, même voix. Un
`debugPrint` de diagnostic errant est parti avec.

Gates : +3 tests (`keyboard_hold_test`, harnais autonome à
contrôleur espion : ESPACE tenue 3 s consomme ; relâchée à 0,9 s ne
consume rien ; hors champ jamais) ; suite 368 verts (avec V3.49),
analyze 0.

## V3.49 — Les liens du ciel ✅ (livrée 2026-09-16)

Le second arbitrage : un lieu du vide partageable en hash, comme
les salons. `/#/ciel/<x>/<y>` pose l'œil là où l'inconnu se tenait
(`SkyLink` : format à deux décimales, parse fail-open au cœur sur
lien forgé, URL construite sur l'origine réelle — la règle salon).
La plaque des corps nommés porte « PARTAGER CE LIEU » (position
VIVANTE du corps ; fire-and-forget comme l'audio). Aucun contenu,
aucune identité : une coordonnée publique, déjà servie à tous.

- **LA LEÇON (une journée entière de diagnostic pour un mensonge
  d'impression)** : le test de route échouait avec un œil
  « Offset(0.9, 0.9) » pour une URL « 0.95/0.95 » — après
  instrumentation croisée, `dart:ui` imprime les Offset à UNE
  décimale : les valeurs étaient exactes depuis le début. Le VRAI
  défaut : les pages `_fade` sans clé partagent l'élément Navigator
  — la carte vivait `didUpdateWidget`, pas `initState`, et le pan
  n'arrivait jamais. L'arrivée d'un lien se traite désormais dans
  `didUpdateWidget` (pan + rect + murmure « UN ŒIL T'A CONDUIT
  ICI »), robuste aux deux montages.
- Au passage, le test de lecture unique d'`app_flow` est dé-
  horloge : il épinglait un TOTAL d'étoiles (les voyages du pick
  fusionnent légitimement des voisines, selon l'heure des orbites) ;
  il épingle désormais l'ID de l'étoile tenue — la loi, pas le
  compteur.

Gates : +4 tests (`sky_link_test` : build/parse bornes et fail-open,
l'URL porte le hash ; la route pose l'œil au pays lointain et
murmure l'arrivée) ; suite complète 368 verts, analyze 0. Roadmap+
restant : le seuil d'onboarding pour un lien ciel chez un visiteur
neuf (aujourd'hui il voit la carte directement — même trou
préexistant que /mirror).

## V3.50 — Le seuil garde toutes les portes ✅ (livrée 2026-09-16)

Le dernier Roadmap+ fermé : un visiteur NEUF arrivant par un lien
ciel (ou /mirror, ou un /space nu) voyait la carte directement — le
seuil des trois règles ne gardait que '/'. Désormais le redirect du
routeur envoie TOUT visiteur non-entré vers le seuil, avec sa
destination en paramètre (`?vers=`) : ENTRER ouvre la porte **là où
il allait**. Le salon reste souverain (son accueil embarque ses
propres règles — le redirect ne le touche jamais, épingle par
l'URL).

- **`onboardedProvider` vivant** : né de `bootstrapProvider` (l'instantané
  du démarrage, immuable par loi), basculé par le ENTRER du seuil.
  Dérivation par défaut → aucun harnais existant ne bouge.
- **LA LEÇON (attrapée par le test)** : le routeur ne doit JAMAIS
  `watch` cet état — sa reconstruction remettait toute la navigation
  à zéro (l'œil retombait au cœur, le lien perdu). Le redirect le
  `read` à chaque navigation : frais sans reconstruction.
- Une fois entré, visiter /onboarding renvoie à l'espace (jamais
  deux fois le même seuil dans une session) — et chaque lien profond
  atterrit directement, sans boucle.

Gates : +4 tests (`threshold_route_test` : lien ciel chez un neuf →
règles → ENTRER atterrit au PAYS LOINTAIN ; le miroir garde son
seuil ; l'URL du salon jamais détournée ; après ENTRER, aucun
retour du seuil) ; suite complète 372 verts, analyze 0.

## V3.51 — La garde des artefacts ✅ (livrée 2026-09-16)

Née de la session de réflexion d'avant-vague : le constat, vérifié
dans le code, qu'un **artefact refermé est public et re-lisible 30
jours** alors qu'aucun chemin de signalement ni de retrait n'existait
— `report_echo` garde les échos, et les seuls `delete` sur les
constellations étaient ceux du faucheur, par âge. Un anneau refermé
sur des lignes haineuses aurait brillé en public un mois, sans
remède qu'une session SQL de panique. Avant une vague Show HN, c'est
le seul chantier urgent.

- **Le signalement suit la grammaire des échos** : contentless (un
  code de motif, jamais un texte), un par main (`KENOS_*` honnête à
  chaque refus), **fermé seulement** — un anneau ouvert ne porte rien
  de lisible, il n'y a rien à juger (`KENOS_INVALID_STATE`). Cap
  10 signalements/jour/main : la liste du gardien n'est pas un
  panneau d'affichage non plus.
- **L'Observatoire reste contentless, par construction** (arbitrage
  Hugo) : `admin_list_constellation_reports` ne rend QUE des formes —
  combien de mains, quel motif (le dernier), l'âge, le genre,
  curatée ou d'étrangers, la lune qui reste, et **la graine** (la
  coordonnée publique que le ciel sert déjà à tous). Jamais une
  ligne, jamais un poète, jamais un rapporteur — épinglé par
  invariant pgTAP (`?|` sur text/curated_by/reporter_id = false).
- **VOIR DANS LE CIEL** : chaque ligne de signalement porte un lien
  ciel (`/#/ciel/x/y`, la grammaire V3.49) qui pose l'œil sur
  l'artefact — le gardien lit le poème **dans le ciel public, où il
  vit**, jamais dans le dashboard. La session gardien survit au
  voyage (le provider ne meurt pas avec l'écran).
- **RETRANCHER, jamais automatique** : le seul geste de modération
  du gardien — l'artefact retourne au vide exactement comme le
  faucheur l'aurait pris à 30 jours (lignes et signalements en
  cascade, aucun orphelin — épinglé avec le reaper). Aucun seuil,
  aucun compteur ne décide : le brigandage de masse ne censurera
  jamais un ciel, un humain seul tranche. La confirmation porte la
  question en **rose** (la couleur de la destruction est réservée,
  jusque chez le gardien) : « RENVOYER CE POÈME AU VIDE ? — LE
  LAISSER VIVRE ».
- **Client** : le panneau de lecture d'un artefact vivant porte
  « SIGNALER CE POÈME » (muet par design — un devoir disponible,
  jamais une suggestion ; la relique du reliquaire n'a rien à
  signaler, le poème est parti). Parité démo exacte (une main, un
  signalement ; anneau ouvert refusé).
- **Métriques** : `corpses_reported` / `corpses_retracted` (compteurs
  contentless, même transaction), l'état vivant porte
  `constellation_reports_open` — et **un ciel signalé n'est jamais
  silencieux** (un signalement attend l'œil du gardien : l'Observatoire
  ouvre le registre, pas le panneau « éther silencieux »).

Gates : +34 invariants pgTAP (`artifact_reports.sql` : le chemin du
signalement et ses cinq refus, la tempête capée à dix, le guichet
gardien contre l'anonyme/le lambda/le claim forgé, la liste
contentless épinglée clé par clé, le retrait — refusé, introuvable,
vivant, public, cascade, métrique — et le reaper qui emporte le
signalement avec sa lune) ; +9 tests Dart (parité démo, le panneau
offre et transmet, une main ne signale pas deux fois, la grammaire
des refus, le registre du gardien, la question rose, le retrait
confirmé, le silence brisé) ; suite complète 381 verts, analyze 0,
pgTAP 238, e2e 28/28. **Déployé et vérifié** (2026-09-16) : `db push`
(schema_version 20260916120000), PWA sur kenos-lemon (gates bundle +
domaine verts), smoke nocturne étendu aux trois nouveaux RPC —
**31 ✓ / 0 ✗**.

**Arbitrages de vague toujours OUVERTS (posés à Hugo, sans réponse à
l'écriture)** : le ressemage (J-0 vs maintenant vs désert), la langue
(EN minimale vs français assumé vs i18n complet), la seconde clé du
salon (si zéro ligne vs à volonté vs jamais), le calendrier des
lunes sur la landing (poètes seuls vs rien vs archive complète).

## V3.52 — La voix du premier pas ✅ (livrée 2026-09-16)

Les quatre arbitrages de vague, tranchés par Hugo (« Go » sur les
recommandations, 2026-09-16) :

- **A2 — le ressemage : À J-0 DE LA VAGUE.** Le ciel reste désert
  jusqu'à la veille de l'afflux : 360 échos scellés semés juste avant
  Show HN / la presse (`make prod-sow`), désemés quand l'adoption est
  lancée (`make prod-desow`). Fraîcheur maximale au moment où les
  regards arrivent — la reco du LAUNCH_KIT, actée.
- **A3 — la langue : PASSE EN MINIMALE** (livrée ci-dessous).
- **B2 — la seconde clé du salon : SI ZÉRO LIGNE.** Le semeur peut
  tailler une nouvelle clé tant que l'anneau n'a reçu AUCUNE ligne —
  la porte n'a jamais été touchée, personne n'est remplacé. À livrer
  (prochain chantier).
- **C3 — les lunes passées : LA LISTE DES POÈTES.** La landing montre
  quels poètes ont habité le ciel et quels lundis — jamais les poèmes.
  À livrer.

**A3 livré — le premier parcours parle anglais** : le build WEB sert
l'anglais à un voyageur dont la plateforme parle anglais ; le français
reste canonique partout et pour tous les autres. La loi V3.16 tient
plus que jamais : **le contenu utilisateur n'est jamais traduit** — la
voix habille les portes, jamais les confidences. Le natif garde la
voix canonique (la vague est un lien ; les stores sont Roadmap+).

- **`KenosVoice`** (`core/voice/kenos_voice.dart`) : `pick(fr, en)` —
  chaque chaîne traduite vit À SON SITE D'APPEL, une seule source de
  vérité par ligne. `resolve` : anglais SI web ET plateforme `en*` ;
  français sinon. En VM de test `kIsWeb` est faux → toute la suite
  existante continue d'épingler le canon français, déterministe ; les
  tests anglais surchargent le provider.
- **Le périmètre du premier parcours** (tout le reste reste français —
  le ciel, le HUD, les territoires, les salons, l'Aube) : le SEUIL
  (trois règles, la ligne du champ de réception, ENTRER), LES DEUX
  PORTES de la carte, LE MIROIR entier (intentions SOOTHE/CONFIDE/
  ILLUMINATE + murmures, éditeur, attaches +IMAGE/+SOUND/+DOOR,
  dialogue de porte, origine, sceau, garde PII, refus d'envoi), LA
  RÉVÉLATION (télémétrie, dissuasion du rebond, trace — moment de
  soin inclus : les numéros français restent exacts, dits en anglais
  —, signalement écho, porte culturelle et voix empruntée), LE
  PANNEAU D'ARTEFACT (titre, footer, garder, SIGNALER CE POÈME →
  REPORT THIS POEM, dialogue et motifs). `EchoReportReason` et
  `EchoColorTheme` portent leurs libellés anglais auprès des français.
- Les écrans secondaires (cadavres, salon, fréquences, observatoire)
  restent français : le voyageur profond accepte le sanctuaire tel
  qu'il parle — le funnel dira s'il faut plus.

Gates : +8 tests Dart (`first_journey_voice_test` : les quatre lois du
mapper — web+en, canon pour tout le reste, natif canon, pick — le
seuil parle ses règles en anglais, les portes, le Miroir compose en
anglais, le panneau d'artefact signale en anglais) ; 7 harnais de test
gagnent le ProviderScope que la voix exige ; suite complète 389 verts,
analyze 0.

## V3.53 — La seconde clé ✅ (livrée 2026-09-17, B2 arbitré Hugo 2026-09-16)

Un invité silencieux condamnait sa place : la cible ne serait jamais
atteinte, l'anneau mourrait à sept jours sous l'œil du semeur. La
règle tenait — UN LIEN, il meurt avec l'anneau — au prix du geste
perdu. L'arbitrage la plie sans la briser :

- **Le semeur taille une nouvelle clé SI ET SEULEMENT SI l'anneau a
  reçu ZÉRO ligne** (`reseed_salon_key`) : la porte n'a jamais été
  touchée, personne n'est remplacé. Une ligne existe et la porte est
  verrouillée pour toujours (`KENOS_LINES_EXIST`) — un invité venu
  est un invité à jamais.
- **UN SEUL LIEN VIVANT** : l'empreinte sha256 est échangée dans la
  même transaction — l'ancienne clé meurt à l'instant où la nouvelle
  naît. Un dump ne tient toujours aucune porte ; le clair traverse le
  fil exactement une fois, au semeur, comme au semis.
- **Le silence de la porte tient** : anneau absent, anneau public et
  salon d'un autre répondent le MÊME `KENOS_NOT_FOUND` — même
  l'existence d'une porte ne fuit pas. Fermé → `KENOS_CLOSED`. Anon
  → permission refusée. La vie de l'anneau (7 jours) est intacte :
  une clé neuve ne ressuscite rien.
- **Le client** : l'ancre ember d'une porte INTACTE pose la question
  (« LA PORTE N'A PAS ENCORE ÉTÉ TOUCHÉE » — entrer comme un inconnu,
  ou tailler) ; la coupe rafraîchit l'ancre locale (la clé vit sur
  l'appareil du porteur, contrat V3.31) et montre le lien UNE fois —
  la feuille de partage V3.19, verbatim. Grammaire des refus honnête
  pour chaque garde. La base ignore toujours l'ancre.
- Pas de métrique neuve : une rotation de clé n'est pas un événement
  de vie (rien n'est entré dans l'éther).

Gates : +12 invariants pgTAP (`salon_reseed.sql` : la coupe et son
format, la clé d'origine morte, la vivante qui résout et claim, la
base ne garde que l'empreinte, l'étranger/le public/l'absent dans le
même silence, le fermé, l'anon, une ligne et tout verrouillé) ; +5
tests Dart (parité démo — la neuve vit, la morte refuse, la ligne
verrouille, l'anneau public n'est pas un salon — la grammaire, la
question de la porte intacte et son renoncement) ; suite complète
394 verts, analyze 0, pgTAP 250.

## V3.54 — Les lunes passées ✅ (livrée 2026-09-17, C3 arbitré Hugo 2026-09-16)

La profondeur du rite du lundi se voit désormais sur la landing :
**quels poètes ont habité le ciel, et quels lundis — jamais les
poèmes**. La loi tient partout : « l'éther oublie, même ses plus
beaux poèmes » — le site n'est pas l'éther, il ne retient que des
noms.

- **`fetch_past_moons()`** : les lunes LIBÉRÉES seules (aucune fuite
  du corpus à venir), poète + titre + genre + le lundi — JAMAIS une
  ligne, jamais une note de source (épinglé en pgTAP, clé par clé).
  Accordé à **anon** : la landing est une page statique derrière la
  clé publiable, et une lune libérée est un fait public (la carte
  montre le poète à tous pendant trente jours). Plafonné à un an de
  lundis.
- **Le backlog entre dans le schéma versionné** (`create table if not
  exists` dans la migration — il ne vivait que dans le snippet
  opérateur : une base reconstruite par migrations n'en avait pas).
  Le snippet garde son rôle : remplir le corpus. La table reste
  opaque aux clients (RLS, révoquée — épinglé).
- **La landing FR et EN** gagnent la section « LES LUNES PASSÉES »
  (entre l'état du ciel et le soutien, renuméroté 08) : une liste
  date·poète·titre dans les jetons du registre. **Dégradation
  honnête** : la liste statique embarquée est la vérité au dernier
  déploiement ; `ether.js` la remplace par la vérité vivante quand
  l'éther répond, se tait sinon — jamais de blocage, jamais de
  mensonge.

Gates : +6 invariants pgTAP (`past_moons.sql` : l'anon lit le
calendrier, la plus récente d'abord, le lundi est une date et rien
d'autre, l'avenir reste secret, jamais une ligne ni une note, la
table opaque) ; sonde smoke en EXÉCUTION anon (le calendrier est la
seule surface anon-exécutable avec les fetch de lecture) ; pgTAP 256
au total. Aucun code app — la landing vit sa vie.

## V3.55 — Le ciel a six gorges ✅ (livrée 2026-09-17, signalement Hugo)

« Saturation du son quand on enchaîne trop vite les notes et leur
nombre. » Deux causes conjointes, diagnostiquées dans le moteur :

- **Chaque note sonnait SIX SECONDES quoi qu'il arrive** : l'enveloppe
  nébuleuse (1,2 s de montée / 2,4 s de présence / 2,4 s d'exhale) est
  celle des ONDES — mais les CHANSONS passent par le même `playNote`.
  Une phrase rapide (tenues dès 120 ms) empilait des sinus de 6 s
  pendant que la mélodie avançait : à la troisième note, la boue ; à
  la sixième, l'écrêtage dur.
- **Aucun budget de voix** : chaque note ouvrait une voix neuve sur le
  moteur (flutter_soloud) comme sur le repli (un AudioPlayer par
  note). N sinus à ~0,6 s'additionnent bien au-delà de 1.

La loi du synthétiseur, appliquée partout :

- **`VoiceBudget`** (`core/audio/voice_budget.dart`, arithmétique pure
  sur des heures de fin) : **six voix simultanées**, la PLUS ANCIENNE
  cède quand une neuve demande (vol de voix, fondu de 140 ms — jamais
  de clic), et chaque voix chante à **1/√n** — la PUISSANCE totale
  reste celle d'une note seule, un accord n'est jamais un écrêtage.
  Les voix mortes se taillent seules à l'admission.
- **La tenue EST la présence** : `playNote` gagne un `hold` — une note
  tenue touche doucement (120 ms), sonne EXACTEMENT sa tenue, exhale
  (≤ 360 ms, jamais plus longue que la note) et meurt : plus une note
  qui sonne au-delà de sa phrase. Les ondes gardent leur nébuleuse
  (l'asset qu'elles remplacent, 6 s — épinglé par test).
- **Le repli aussi** : `AudioController.playAsset` plafonne ses
  one-shots à six (le plus ancien est arrêté net) et joue à volume/√n.
- Appelants : l'écoute du compositeur et la lecture de chanson passent
  la tenue de chaque note ; l'écran FRÉQUENCES reste nébuleux.

Gates : +6 tests Dart (`voice_budget_test` : le ciel vide chante
plein, la septième vole la plus ancienne à 1/√6, les mortes libèrent,
la tempête vole dans l'ordre ; la nébuleuse reste 6 s, le flutter de
120 ms vit 240 ms, le souffle de 2 s finit à 2,36 s) ; suite complète
400 verts, analyze 0. Zéro SQL, zéro migration — la loi vit dans le
moteur et son repli.

## V3.56 — Le nom de l'éclat ✅ (livrée 2026-09-17, signalement Hugo)

« Le titre semble pas ok quand on ouvre un vestige. » Une coquille
d'UNE LETTRE, vive depuis la première livraison de l'éclat : le
panneau titrait **« VESTITVE — CITATION »** (`vestige.dart`, un T à
la place du G). Le test existant ne pouvait pas l'attraper — il
épinglait `kindLabel` (exact), jamais le titre assemblé du panneau.
Corrigé, et le titre est désormais épinglé tel qu'il se lit :
`'VESTIGE — CITATION'` + `VESTITVE` introuvable.

La même question a rouvert le dossier « régulièrement » : **aucun
cron ne sème les vestiges — la porte est humaine par contrat** (l'IA
propose, deux passes vérifient, le staging se relit). Le rituel
était documenté nulle part : il vit désormais dans le LAUNCH_KIT
(« le Semeur d'éclats », une moisson par mois, ~20 minutes). État :
32 FR + 32 EN en prod (corpus initial), une moisson d'astronomie et
d'étymologies grecques EN STAGING à la racine du repo, prête pour la
relecture.

Gates : +2 assertions dans le test existant (`vestige_test` : le
titre du panneau VESTIGE — CITATION, la coquille introuvable) ; suite
complète 400 verts, analyze 0. Zéro SQL.

## V3.56 — La lunette du gardien ✅ (livrée 2026-09-17, idée Hugo)

« Améliorer l'observatoire. » Cinq évolutions, un seul axiome tenu :
l'Observatoire reste CONTENTLESS par construction — le gardien lit
des formes, jamais un texte, jamais un nom.

- **La fenêtre du spectre** : le registre demande toujours à l'éther
  son ciel le plus large (90 jours, le plafond du RPC) ; une fenêtre
  7/30/90 J ne choisit que ce que l'œil voit. Rafraîchissement
  manuel intact — le gardien demande, l'éther répond.
- **Les quatre souffles** : un sélecteur habille les barres jumelles
  des autres compteurs du registre quotidien — ÉCHOS (semés/lus),
  SOUFFLES (renaissances/traces), CADAVRES (semés/fermés),
  VOYAGEURS (naissances/lecteurs). Les données vivaient déjà dans le
  jsonb récupéré ; seul l'œil était étroit. Ferme l'item Roadmap+
  « graphes multi-métriques » de V3.16.
- **La lune contre la lune** : les trente derniers jours contre les
  trente précédents — sommes, flèches, deltas honnêtes (« — » quand
  le passé fut silence). Arithmétique client pure ; la section se
  tait tant que l'éther n'a pas donné deux lunes de ciel.
- **L'âge de la dérive** : une section `census` rejoint
  `admin_fetch_metrics` — les trois âges des échos dérivants (moins
  d'un jour, la semaine, plus de sept jours : le ciel est-il fluide
  ou encombré ?), leurs genres (un écho sans média est un texte),
  leurs teintes (TEAL/INDIGO/LUMEN portant les couleurs propres de
  la carte). Redéclaration complète du RPC, zéro table touchée, zéro
  lecture nouvelle — les clés viennent des vocabulaires fixes, une
  forme comme partout dans ce registre.
- **L'archive du gardien** : ARCHIVER LE REGISTRE construit le CSV
  sur l'appareil (les noms de colonnes du wire, des compteurs sans
  contenu) et le confie à la feuille système ; le presse-papiers,
  honnêtement, quand aucune feuille ne vit (la grammaire du partage
  salon). Ferme l'item Roadmap+ « export CSV » de V3.16. L'éther
  n'est pas redemandé et ne sait jamais que le registre est parti.

Gates : +6 invariants pgTAP (262 au total : le census existe pour le
gardien, les trois âges somment le ciel dérivant, chaque écho compté
une fois par genre, un écho sans média est un texte, les
vocabulaires fixes jamais dépassés — comparaisons via helpers
definer, la table echoes étant RLS-fermée) ; suite Dart complète
412 verts (dont la parité démo : le census démo somme à la dérive,
comme au serveur), `flutter analyze` 0. Temps réel et notifications
restent refusés (V3.16) : le guet quotidien (« la braise du guet »)
et la mémoire des lunes restent Roadmap+.

## V3.57 — Le Semeur d'éclats ✅ (livrée 2026-09-17, arbitrage Hugo : « le processus doit passer par l'Observatoire »)

Le pipeline des vestiges était un pèlerinage de fichiers locaux :
outil Dart + clé IA locale, staging markdown à la racine, SQL écrit à
la main, console opérateur. La porte était humaine — la route était
pénible. **La porte reste humaine ; la route devient un écran** : LE
SEMEUR D'ÉCLATS, module dédié de l'Observatoire (route
`/observatoire/eclats`, même seuil, même session gardien, bouton
LES ÉCLATS dans la barre du registre).

- **`kenos_vestige_proposals`** : les éclats vérifiés attendant le
  goût du gardien. Les vestiges étant de la culture publique en clair
  (servie telle quelle à tous), le module les affiche sans tordre la
  loi contentless — elle garde les mots des utilisateurs, jamais ceux
  des poètes. **Rien n'est public avant le geste du gardien.**
- **Cinq RPC gardien** : lister les propositions, publier/écarter
  (publier INSÈRE dans la bibliothèque FR canon + compte
  `vestiges_published`, contentless ; écarter SUPPRIME), lire la
  bibliothèque, retirer/rétablir (`live`). La garde exige plpgsql —
  deux fonctions nées en `language sql` étaient **sans aucune garde**
  (le pgTAP l'a attrapé avant tout déploiement : n'importe quel
  authentifié aurait lu propositions et bibliothèque) : converties,
  épinglées.
- **Edge Function `vestige-sow`** : la clé IA part dans les secrets
  serveur (contrat door-preview : absente → `{sown:0,
  reason:"unconfigured"}` et le module le DIT). Deux passes portées
  de l'outil (la voix kenos, puis le fact-checker impitoyable) ;
  **toute l'autorisation et la validation vivent dans le RPC testé**
  (genres, mesures 10-400, dédoublonnage normalisé contre
  bibliothèque ET propositions) — la fonction n'est que la route.
- **L'écran** : À RELIRE (cartes éclat + PUBLIER DANS LE CIEL /
  ÉCARTER + TOUT PUBLIER), SEMER (4/8/12 + thème libre), LA
  BIBLIOTHÈQUE (RETIRER/REMETTRE — réversible, donc pas de ROSE).
  Parité démo exacte : propositions vivantes, gestes réels, semaille
  en conserve (raison `demo`) quand il n'y a pas de moteur.
- La moisson en staging (9 éclats) migre en propositions
  (`snippets/vestige_proposals_seed.sql`, idempotent) — la relecture
  se fera DANS le module, doublon de la Voie lactée compris. Le
  fichier staging de la racine meurt avec elle.

Gates : +21 invariants pgTAP (`vestige_sower.sql` : les cinq portes
contre l'anonyme/le lambda, la moisson gardée en SQL — genre inconnu
et mesure folle filtrés, jamais deux fois le même éclat —, publier
vit dans le canon FR ET dans le ciel client (`fetch_vestiges`
épinglé avant/après retrait), écarter, introuvable, retirer/rétablir
épinglés À LA SOURCE client) ; +3 tests Dart (la boucle complète —
lire, publier, écarter, retirer, semer — ; la clé absente dite
honnêtement ; le semeur démo fait pousser et la décision déplace
vraiment) ; 415 verts, analyze 0, pgTAP 283. **Sessions croisées** :
deux V3.56 vivent dans la roadmap (le nom de l'éclat / la lunette du
gardien) — livraisons parallèles, numérotation tenue ici à V3.57.

## V3.60 — La Braise ✅ (livrée 2026-09-19, arbitrage Hugo : « garder son identité en restant anonyme — sans trahir le projet »)

Changer d'appareil tuait un voyageur : session anonyme par corps, les
bouteilles adressées perdues, les portes tenues verrouillées, les
anneaux semés orphelins. La solution classique (pseudonyme, email,
magic link) aurait créé UN COMPTE — identifiant unique corrélable,
récupérable, l'inverse du manifeste. **La Braise est une passe de
main, pas une récupération** : un lien unique forgé sur l'ancien
corps, ouvert sur le neuf, les deux appareils côte à côte. L'ancien
s'éteint à la passe ; s'il est perdu avant elle, la braise meurt avec
lui — assumé : kenos ne garde aucune identité qui survit à son corps.

- **Grammaire salon, exactement** : clé 16 octets hex, la base ne
  garde que sha256 (`kenos_passages`) et seulement dix minutes ; la
  clé traverse le fil une seule fois, à la forge. Absent, faux,
  expiré, déjà claimé, self-adressé : même `KENOS_PASSAGE_UNKNOWN`.
  Un dump ne tient aucune braise ; après le claim, même l'empreinte
  est consumée (la ligne meurt dans la transaction).
- **Le ballot ne quitte jamais le fil** : onboarding, stats, guides,
  ancres vivantes (cap 8) — JAMAIS les cicatrices ni les échos
  envoyés (pas de moyen de viser ses propres étoiles en dérive :
  « même l'auteur ne relit plus » tient). Scellé AES-256-GCM sous
  HKDF-SHA256 de la clé de passage, porté par le fragment `#` du
  lien : le serveur n'en voit pas un octet, pas même l'existence.
- **Le claim EST le remap** : une transaction `FOR UPDATE SKIP
  LOCKED` (la grammaire sacrée) re-adresse les réceptions en attente,
  les échos en dérive (l'exclusion de sa propre carte tient), les
  anneaux semés (le reseed reste au semeur), les lignes et
  signalements — les collisions de PK composites laissent la ligne à
  l'ancien corps : un stranger, une ligne, jamais d'exception. Puis
  `kenos_passed` (tombstone contentless, à vie) éteint l'ancien :
  `launch_echo` y répond `KENOS_BRAISE_PASSED` (« CE CORPS A TRANSMIS
  SA BRAISE ») — il peut encore errer et lire, il n'adresse plus.
- **Discret par ordre** : rien au Seuil, rien sur la carte, rien au
  premier parcours. La réception est un deep link sans UI d'entrée
  (`/pass/` porte son propre Seuil — ou aucun, quand le ballot
  scellé voue que les règles furent franchies sur l'autre corps) ;
  la forge est une ligne mono au bas de l'Impact, le seul lieu du
  vécu intime (« quiet impact, one tap away »). Le lien montré une
  fois, comme la clé du salon.
- **Parité démo exacte** : forge en mémoire, claim unique, replay
  refusé — même silence que le serveur.

Gates : +21 invariants pgTAP (`braise.sql` : forge/fingerprint/
structure, remaps et collision, replay/TTL/faux/self, extinction
forge+launch, RLS, purge) ; +22 tests Dart (`braise_test.dart` : la
démo porte la même braise, le ballot scellé survit à son voyage, la
fusion des mémoires, le replant des ancres par IO seam, le seuil du
corps neuf puis la passe, le ballot qui épargne le Seuil, les états
morts/éteint/injoignable, le lien montré une fois, le mapper du
refus) ; analyze 0, pgTAP 304. (Note de numérotation : un V3.59
avait été dépensé hors roadmap par `decfe96` — la présente vit à
V3.60.)

**V3.60a-c — les trois compléments (livrés 2026-09-19).** **a)**
l'extinction locale ROSE : forger depuis un corps déjà éteint propose
« ÉTEINDRE CE CORPS » — le seul geste destructeur local du produit ;
tout le vécu de l'appareil s'efface (souvenirs, portes, cicatrices,
Seuil) et le voyageur peut renaître étranger (+4 tests Dart :
l'honnêteté d'eraseAll, les portes ne ressuscitent pas, la feuille
ROSE depuis l'Impact, rester ne touche à rien). **b)** la pastille
QR : le lien de passe vit aussi en QR scannable sur la feuille de
forge — contraste standard sur plaquette claire, lue par la caméra
du device neuf ; une dépendance de rendu seulement (qr_flutter),
zéro permission de scan ; au-delà du plafond QR la pastille ne
brûle pas et le texte reste la voie honnête. **c)** le census
gardien : `braises_passed` (bumpé DANS la transaction du claim —
aucune lecture nouvelle, l'atomicité sacrée intacte) et
`braises_pending` (empreintes vivantes, un stock qui ne peut être
que minuscule ou périmé) rejoignent le registre contentless ; une
carte « Braises en main » sur le dashboard, la parité démo tenue
(+1 invariant pgTAP, +1 test Dart). Gates finaux : analyze 0,
447 tests Dart, 305 invariants pgTAP.

**V3.60d — les étoiles filantes (livrées 2026-09-19, vœu du cockpit
Telos : « J'aimerai voir passer des étoiles filantes »).** Une étoile
lâche tout et traverse, puis le silence : géométrie déterministe
(`ShootingStar.fromSeed` — descente diagonale 22°–65°, enveloppe
d'opacité née et morte dans le noir, jamais de pop), une seule à la
fois, une tous les 9–22 s. La passe seule tourne à cadence image,
isolée dans son RepaintBoundary sous IgnorePointer (le
silence-batterie tient : 8 fps pour le scintillement ambiant, ~1 s
de ticker pour la filante) ; gelée sous reduce-motion — un météore
est un décor, jamais une information. +5 tests Dart (déterminisme
par graine, descente jamais verticale ni plate, trajet colinéaire à
la direction, enveloppe d'opacité, pinceau muet hors fenêtre).

**V3.60e — le ciel respire (livrée 2026-09-19, arbitrage Hugo :
« trop condensé, ça respire pas — pas l'impression d'immensité
recherchée »).** Le fond cessait d'être un espace : il était une
texture. Le champ mort suit désormais une loi de puissance de
magnitudes (exposant 2,6 — une poussière à peine là, quelques
balises) et ses couches se rééquilibrent loin-lourdes : 96 étoiles
au lieu de 120, partagées 50/33/17, la coquille lointaine réduite à
des murmures (alpha ≤ 0,09) que seules les proches osent dépasser
(≤ 0,50). Les nébuleuses perdent 25 à 40 % de voile selon l'halo et
~15 % d'empan : le noir redevient la matière première de
l'immensité, et les étoiles vives de la carte (échos, vestiges)
y détachent d'autant.

**V3.60f — le vœu restait hors cadre (livrée 2026-09-19, vu par
Hugo : « pourquoi je ne vois pas d'étoiles filantes en prod ? »).**
La filante volait — cadence 9–22 s respectée, ticker vivant,
portes reduce-motion ouvertes — mais invisible : `travel` était
borné par `longestSide` (la HAUTEUR en portrait) alors que la
course horizontale disponible n'était que la largeur ; sur écran
portrait, presque toute trajectoire sortait du cadre presque
immédiatement. Le diagnostic a tenu par triple épreuve : sonde
widget déterministe (le vol a lieu, 10,8 s), hook console sur
l'app web réelle (`beginPass` à cadence exacte, gates fausses),
sonde pixel d'isolation (graine 42 : zéro pixel brillant, tête à
x = −68 px). La géométrie est désormais bornée par **le bord réel
du ciel dans la direction propre de l'étoile** (construction
`fromSeed(seed, sky)` : course de 50 à 90 % de la distance
disponible), et l'entrée se fait dans la moitié du ciel d'où le
vol repart — chaque traversée couvre au moins un demi-ciel,
quel que soit l'aspect. +2 tests (régression : la tête reste
dans le cadre, 300 graines × 3 ciels ; la tête peint des pixels
visibles à mi-passe — la graine 42 en témoigne).

**V3.61 — l'échelle du monde (livrée 2026-09-20, arbitrage Hugo :
« tout est trop serré, on a pas l'impression d'espace — ajuste
vraiment l'échelle »).** Trois leviers, une seule grammaire : **le
regard** (zoom par défaut 1,75 → 2,4 : l'œil au repos tient ~42 %
du ciel au lieu de ~57 % — moitié moins d'objets dans le cadre,
espacements ~1,37× plus larges ; l'ancre `eyeBaseZoom` suit, l'échelle
des corps au repos reste 1,0) ; **le repos des corps** (dégagement
0,055 → 0,08 et spirale phyllotaxis proportionnelle : vestiges et
anneaux respirent ~45 % plus — l'esquive des couloirs planétaires
reste à 0,055, deux orbites distantes de 0,11 ne pardonnent pas
plus) ; **la poussière** (le deep field normalise sur l'ancre, plus
sur un 1,75 codé dur). Le fond cessait d'être une carte postale
serrée : le vide mène, les mondes encadrent. Calibrations suivies
(6 tests) ; gates : analyze 0, 454 tests Dart. La preuve par
l'image : ~10 éléments visibles, 65-70 % de vide au premier regard.

**V3.62 — l'ordre du ciel (livrée 2026-09-20, arbitrage Hugo : « le
trou noir est trop petit promotionnellement, les vestiges prennent
trop d'importance — il faut trou noir > planètes > lunes, avec des
variantes et un impact visuel fort »).** Le ciel était une foule
d'équivalents : ~35 hexagones identiques à pleine voix noyaient un
cœur de 17 % de largeur. L'ordre est rétabli, rang par rang :
**le cœur** (×2,2 — `/12` → `/5,5`, ~36 % de largeur au repos ;
anneau d'accrétion murmuré puis voix — sweep à 0,30, liseré 0,40,
halo de gravité flouté ; l'exclusion de repos suit, 0,15 → 0,22 :
rien ne se pose sur le vaisseau amiral) ; **les mondes** (`/26`,
variantes : La Lune ×1,0 cratérée, Vénus ×1,12 doublement annelée,
Polaris ×0,8 phare pointu — dessous le cœur, au-dessus de tout le
reste) ; **les lunes** (`/56`, silhouettes déjà propres — cœur,
mi-éclairée, fissurée, brumeuse) ; **les éclats** (le whispered :
alpha 0,52 → 0,30, remplissage presque rien, et **budget des 14
plus proches de l'œil** — fraîches et gardées exemptes, la
bibliothèque vit dans sa feuille). Les couloirs planétaires se
rapprochent (0,26/0,37 → 0,19/0,28) : la couronne entre dans le
premier regard mais reste hors du champ de réception (0,16) — les
mondes encadrent les lumières tenables, ils ne s'y assoient pas
(le test de hold l'a exigé : à 0,16 le couloir fusionnait avec le
champ, et plus rien ne se tenait). Un test honnête au passage : le
« Polaris dégagé » posait sa graine hors du phare depuis toujours —
il testait le couloir déguisé ; il pose désormais sur le phare.
Gates : analyze 0, 454 tests Dart.

**V3.63 — le vide est un lieu (livrée 2026-09-20, arbitrage Hugo :
« penser à l'immensité, accentuer la sensation de voyage — on doit
créer du vide »).** Le vide traversable existait depuis V3.40, mais
il portait les mêmes voiles et la même poussière que le cœur :
voyager lisait comme une texture qui glisse, pas une distance qui
se franchit. La présence de l'éther connu devient géographie
(`etherPresence` : pleine jusqu'à 0,35 du cœur, smoothstep vers rien
à 1,1 — le bord de la marge) : **le ciel ambiant se vide en
s'éloignant** (chaque étoile morte porte son billet de départ —
sous-ensemble déterministe, puis rien ; les voiles meurent à 20 % ;
la poussière profonde garde un plancher de 30 % — un vide avec du
relief, pas un noir plat), **les corps reculent dans le sillage**
(un cœur proportionnel à l'écran restait amiral vu du grand large,
flottant dans le vide qu'il devait rendre immense — chaque corps
porte désormais son facteur de distance), **et le foyer brûle dans
le dos** (la lueur teal/indigo de l'éther habité, boussole
raccrochée au cadre dans la vraie direction du cœur — si loin qu'on
soit, le voyageur sait où ça brûle). Vérifié par l'image : milieu de
cadre en noir quasi pur, système vu au loin compact et soumis,
foyer lisible — « l'isolement avec une lueur au dos ». +7 tests
(présence pleine/fondante/monotone/nulle, répignage des couches).
Gates : analyze 0, 461 tests Dart.

**V3.64 — la distance réelle (livrée 2026-09-20, arbitrage Hugo :
« toujours pas la sensation d'immensité, tout est encore trop
proche »).** Le diagnostic était structurel : le champ de réception
(rayon 0,16) couvrait presque toute la demi-vue (0,21) — **tout ce
que l'œil voyait, il pouvait le lire** ; aucune distance n'était
réelle, l'éther était une pièce. Deux mouvements inverses :
**la bulle de lecture rétrécit** (0,16 → 0,085, fondu 0,18 → 0,12 —
lire devient un lieu où l'on SE REND ; le reste du visible est
scintillement d'approche, la bouteille redevient cherchée) ; **le
regard s'élargit** (zoom par défaut 2,4 → 1,7, ancre suivie ; le
plancher de survey s'ouvre à 1,0 — l'éther entier d'un regard, une
carte majestueuse où rien n'est à portée). Le paradoxe V3.61 se
dénoue : resserrer le regard avait désencombré l'écran mais rendu
tout l'écran atteignable ; la vraie immensité est moins d'objets à
l'écran que de distance entre eux et soi. Vérifié par l'image :
« ciel vaste et presque vide, petite zone atteignable — pas une
salle », 1 lueur lisible pour 8 lointaines. Calibrations suivies
(3 tests). Gates : analyze 0, 461 tests Dart.

**V3.66 — l'éther n'est jamais étiré (livrée 2026-09-20, arbitrage Hugo
sur captures tablette : « tout est concentré au centre, il faut
exploiter plus de surface »).** Le coupable était la
projection : `worldToScreen` divisait les DEUX axes par le même
`viewExtent` puis multipliait par largeur/hauteur réelles — sur un
écran 16:10, l'éther carré [0,1]² était étiré ×1,6 en largeur
(orbites elliptiques, contenu tassé sur la diagonale, ~60 % de
surface gâchée ; les plans profonds portaient le même défaut).
La loi nouvelle : **échelle uniforme** — `pxPerWorld =
shortestSide / viewExtent`, le petit côté porte le regard, le grand
côté montre PLUS de monde (la tablette voit 1,6× de large, le
téléphone 2,2× de haut — jamais d'étirement, les cercles restent
des cercles). La caméra apprend l'aspect (`attach`) : rect visible
rectangulaire et honnête (le fetch serveur suit), murs de clamp
par axe. Deux remplissages suivent la surface : **le budget de
vestiges respire** (14 sur téléphone, jusqu'à 26 sur tablette — la
même bibliothèque sur 3× de ciel ne doit pas lire comme une
poignée tassée) et **le champ d'étoiles mortes croît avec l'aire**
(96 plafonnés à 240 — sur tablette, 96 étoiles lisaient comme une
rumeur). Et la barre d'installation PWA devient autonome : Chrome
Android ne tire plus `beforeinstallprompt` après deux bannières
rinçées — la barre s'affiche quand même avec le chemin manuel
honnête (⋮ → Installer l'application), clé de rejet bumpée pour
rejoindre les appareils silenciés. Leçon de test : la projection
uniforme a déplacé TOUS les corps sur portrait — le pan de test
gestait désormais sur une étoile tenable, dont le hold gagnait
l'arène ; le geste part maintenant de la gorge (vide par loi
d'exclusion, stable sous toute projection). Vérifié par l'image en
1280×800 : anneaux circulaires, contenu sur toute la largeur, tiers
latéraux habités, barre d'install présente. +5 tests (uniformité,
rect honnête, aller-retour screen↔world, murs par aspect, regard
carré sans attach). Gates : analyze 0, 466 tests Dart.

**V3.66 — le système s'ouvre, la matière s'étale (livrée 2026-09-20,
arbitrage Hugo sur capture tablette démo : « la répartition des
échos, la proximité des planètes avec le trou noir, la répartition
générale — et la fluidité »).** La projection honnête (V3.65) avait
exposé la structure réelle du ciel : **trois planètes serrées contre
le trou (lanes 0,19/0,28) portant chacune leur matière en perles
 serrées (shells 0,085–0,135)** — tout le contenu vivait en trois
grains collés au centre, le reste n'était que décor. Trois
mouvements : **les lanes s'ouvrent** (0,19/0,28 → 0,26/0,40 — les
mondes respirent à distance de bras de l'abîme ; Polaris garde le
ciel clair, à 0,12 de la voie de Vénus), **la gravité s'étale**
(shells → 0,13/0,18/0,23, bande de naissance 0,11–0,24 : la matière
s'étale en halos larges, les halos des planètes voisines se
mêlent où les lanes s'approchent, le bord externe atteint le pays
lointain 0,63 ; comètes démo 8 % → 18 %), et **le fetch croit le
rendu** (slack 0,05 → 0,68 : un écho vit jusqu'à 0,63 de ses
coordonnées stockées — l'ancien slack culait exactement les points
driftés DANS le champ ; battement TTL 5 min pour ré-apprendre les
pertes, le containment garde les refetch de pan à zéro). Fluidité :
**le deal d'étoiles mortes est caché** (240 RNG + pow par frame →
paramètres générés une fois, le ticket de présence testé au paint)
et **le voyage ne re-fetch plus** (un sync entier + TTL au lieu
d'une RPC par fin de geste — le rebuild de liste par geste disparaît
avec). Vérifié par l'image 1600×1000 démo : trois planètes détachées
chacune avec son halo propre, matière sur toute la largeur, comètes
traversantes ; portrait : composition aérée, essaims distincts.
Tests : Polaris 0,15 → 0,10 (Vénus s'est rapprochée), fusion
réécrite sur la sémantique TTL (containment skip tient, le battement
fusionne et purge), +horloge injectable. Gates : analyze 0, 466
tests Dart.

**V3.67 — la foule remplace le diagramme (livrée 2026-09-20,
arbitrage Hugo sur captures Mac : « répartition moins linéaire et
synchronisée des échos, la Lune encore trop près du trou noir, on
n'exploite pas l'espace »).** Trois couches de vérité tombaient
ensemble : les échos liés orbitaient en **trois anneaux parfaits
tournant à l'unisson** (la loi V3.28 elle-même), **toute la matière
vivant à moins de 0,73 du centre** (l'espace profond n'était que
décor), et La Lune à 0,26 de l'abîme. La loi nouvelle a trois
mouvements : **les lanes s'ouvrent encore** (0,26/0,40 → 0,30/0,44 —
La Lune et Vénus détachées ; Polaris garde le ciel clair à 0,08 de
la voie de Vénus), **la pensée errante naît** (~42 % des lancements,
verdict déterministe sur `created_at` — connu du lancement AU rendu,
aucune loi serveur ne bouge : semées sur l'anneau 0,20–0,62 du ciel,
elles dérivent en anneaux lents de 3–10 h autour du VIDE — l'espace
entre les mondes porte enfin sa propre matière), **et les liées
quittent le compas** (chaque écho porte SON ellipse : aphélie
coque + jitter 0–0,06, excentricité 0,08–0,31, orientation et tempo
0,82–1,18× hachés de l'identité — le halo lit comme une foule
d'arcs croisés, jamais comme un anneau tiré au compas ; la chute
des jours décline désormais l'APHÉLIE, la forme garde son sens).
Le fetch suit (slack 0,78 : lane 0,44 + aphélie 0,29 ; les errantes
restent près de leur anneau de naissance par construction). Leçon
de conique : l'aphélie de `a(1−e²)/(1+e·cosθ)` est `a(1+e)`, pas
`a` — l'axe est dérivé de l'aphélie visée. Tests : bande elliptique
balayée (±0,01 pour la marche de la planète pendant le balayage),
dé-synchronisation (deux nés au même instant ne tournent pas du
même pas), errance (grange exclue, anneau constant), grâce/chute/
pleine lune réécrites sur l'enveloppe de l'ellipse, orbites dans
l'éther traversable ±0,25 (le rim est réel, V3.40). Vérifié par
l'image 1680×1000 : « foule organique sur toute la largeur, pas
d'arcs géométriques, centre équilibré ». Gates : analyze 0, 467
tests Dart.

**V3.68 — le joyau dans l'immensité (livrée 2026-09-22, arbitrage
Hugo : « tout est encore trop condensé autour du trou noir, on doit
sentir qu'on est dans un espace immense »).** Le diagnostic était
cette fois GÉOMÉTRIQUE : le système (lanes 0,30/0,44 + halos
jusqu'à 0,73 de rayon) était PLUS LARGE que la fenêtre visible au
repos (0,59 au zoom 1,7) — l'œil vivait À L'INTÉRIEUR de
l'escorte, et aucun réarrangement de matière ne peut lire comme
immense depuis l'intérieur. Quatre mouvements conjoints :
**le regard recule** (zoom par défaut 1,7 → 1,25 — la fenêtre
passe à 0,80 : le système tient dans le cadre avec des marges de
vide), **le système se compacte** (lanes 0,24/0,38, shells
0,09/0,14/0,19, jitter 0,05 — l'enveloppe tombe à 0,62 ; les
escadrons liés redeviennent l'escorte de leur monde, pas le
locataire du ciel), **la foule part au large** (errantes 42 % →
65 %, anneau de naissance 0,20–0,62 → 0,28–0,92 : la matière
peuple le champ profond jusqu'aux coins du rim — l'immensité est
une séparation d'échelles : un système joyau, des dériveuses entre
les étoiles), **et la marge s'étend** (0,5 → 0,65 : au regard 1,25
les vieux murs auraient recager les cieux nommés — Europe
atteignait 1,118 ; l'immensité doit être TRAVERSABLE). La présence
suit (fade 0,35–1,1 → 0,55–1,25 : la bande habitée couvre le regard
reculé, seul le vrai rim se vide). Vérifié par l'image 1680×1000 :
système à 20-25 % de la largeur, vide réel entre le joyau et les
errantes, lumières jusqu'aux bords — verdict « immensité
atteinte » ; portrait : composition tenue. Pins suivis (zoom
défaut, zoomScale 8 ≈ 3,05 / 1,0 ≈ 0,875, présence, murs
d'aspect, bornes traversables ±0,5/1,5, anneau errant 0,27–0,93).
Gates : analyze 0, 467 tests Dart.

**V3.91 — la lecture d'abord, le destin ensuite (livrée 2026-10-21,
chantier « reveal simplification » inscrit depuis la session V3.90).**
Le panneau de lecture unique portait déjà le rail de destin
(RELANCER/CENDRES) et son hint SOUS la confidence, et après la
brûlure le rebond ne survit plus que comme un swipe invisible pendant
l'offre de trace — un geste que personne ne découvre, et un choix
demandé pendant qu'on lit encore. La loi coupe cela en deux :
**la lecture ne porte plus que la confidence et son compte à rebours**
(le rail et son hint quittent la phase reading ; la porte douce V3.88
et SIGNALER restent — la garde est une loi, pas du mobilier), et
**le destin devient un moment propre APRÈS la brûlure** : la
dissolution ouvre la phase fate — « L'écho s'est dissous. / son
destin t'appartient » — où le rail revient en pleine lumière :
RELANCER — UN AUTRE LA LIRA (phénix, teal) ou REPOSER — LE LAISSER
EN PAIX (lumière neutre : le rose appartenait au compte à rebours, et
la destruction est faite ; ROSE reste réservé à la destruction par
loi). REPOSER mène à l'offre de trace (« As-tu été touché ? »), qui
perd son en-tête redondant ; REPARTIR SANS RIEN existe aux deux
seuils. Le swipe vertical vit au moment du destin seul (panneau
élastique ±, up = phénix, down = repos) : la lecture scrolle libre,
le reposé n'a pas de fenêtre de regret — un destin décidé est décidé.
La lecture unique, l'atomicité FOR UPDATE SKIP LOCKED et la chute
V3.87 (l'événement céleste sort avec le rideau) ne bougent pas.
Tests : le flux app traverse le destin (REPOSER → trace), la chute
V3.86 attend le rideau à travers les DEUX seuils (destin puis trace),
et un test né prouve la loi — pas de rail sous la lecture, rail
présent au destin, RELANCER referme seul (phénix ou refus honnête).

## Piste 3D — sky3d (POC posé 2026-12-28, jugée le 2026-12-29 : remplacer)

Hugo a ouvert la piste le 28/12 : « une version threejs de kenos pour
amener le projet dans une autre dimension — en conservant la version
actuelle au chaud et en prod ». La preuve vit dans `poc/sky3d/`
(three.js 0.188.0, zéro build, dossier marqué « liberté créatrice » de la
charte — jamais fusionnable tel quel) ; zéro ligne du produit n'a bougé.
Son README porte le détail : lois portées, lois ajoutées, vérifications,
protocole de jugement.

- **Ce qu'elle prouve** : les lois du ciel (Constitution V3.75 – V3.81)
  tournent en vraie 3D — parité Dart↔JS de 102 valeurs à 0 dérive — et la
  boucle entière y est simulée, fidèle phase par phase (Seuil, son,
  Miroir, lecture, destin, trace, signal, vestiges, poèmes, CARTE DU
  CIEL). 60 fps à 1280×800 et 390×844, 13 appels de dessin,
  `flutter analyze` à 0.
- **Ce qu'elle ajoute** : quatre lois pour la 3D (inclinaison de cour,
  profondeur → altitude, posture, champ visible) et quatre pour la boucle
  (drone par territoire, ondes visibles, voyage par la carte hors dérive,
  ciel sourd pendant une feuille) — à arbitrer.
- **La question ouverte** : la 3D rend-elle le ciel plus lisible
  (distance, âge, orbites) sans désorienter ? Quatre questions, quatre
  appuis : le jugement est à Hugo. Vue en chemin, une coquille du
  produit : « S'empty de soi-même pour faire place. »
  (`assets/vestiges.json`) — à corriger là-bas.
- **Si oui** : (a) un client web three.js complet — la prod étant la PWA ;
  la frontière enregistrée dans le portefeuille dit aujourd'hui
  « Flutter/Dart only » côté app, elle changerait — ou (b) three.js greffé
  dans le Flutter web (`HtmlElementView`, web seulement). **Si non** : le
  ciel Flutter reste, la preuve reste classée. Rien n'est mergé tant que
  la question n'est pas tranchée.

**Jugement rendu le 29/12/2026** — Hugo : « vraiment un bon début…
  il faut finaliser cette version qui va remplacer notre ancienne
  version, en reprenant l'ensemble des fonctionnalités et en les
  optimisant, améliorant, sécurisant. » Porte (a), et plus loin qu'un
  client : le ciel three.js devient **le** produit. Le même jour, le
  ciel V4 est posé dans le POC (mondes éclairés, trou noir en trois
  couches, nébuleuse, bloom ; 60 fps à 1× et 2× ; commit `f0ddf84`,
  branche locale `poc/sky3d`, non poussée) et trois lois de rendu y sont
  corrigées — billboard, horloge des shaders, échelle de la lentille
  (`poc/sky3d/README.md`, « Le ciel V4 »). **Le plan du remplacement est
  `docs/PORT_WEB_V4.md`** : décisions posées, liste de parité domaine par
  domaine, treize dérives du client Flutter à trancher (dont les orbites
  qui dépendent de l'appareil et les comètes invisibles en réel), les
  durcissements de sécurité, le phasage en six phases avec la bascule en
  dernière.
  Bloqueur nommé : cinq fichiers de règles générés disent
  « Flutter/Dart only » — à corriger dans la source du portefeuille
  (`sync-repomix-configs.sh`, fiche kenos) avant la première ligne du
  client.

## 4. Règles inchangées (rappel)


- Single-read atomique, Ether Seal, RPC-only, ROSE destructif,
  haptique/audio non bloquants, demo mode iso-sémantique, lints
  `unawaited_futures` et Cie. Toute mécanique nouvelle passe par les
  mêmes épreuves (pgTAP + tests Dart + parity démo).
