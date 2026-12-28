# sky3d — le ciel de KENOS en trois dimensions (POC)

> Preuve de concept posée le 2026-12-28, poussée le même soir en boucle
> complète (Seuil, son, Miroir, lecture, destin, signal, CARTE). Dossier
> `poc/` : le marquage « liberté créatrice » de la charte — lisible et
> relisible, jamais fusionnable tel quel dans `lib/`. Zéro ligne du
> produit n'a bougé.

## Objectif

Répondre à une question : **la 3D vraie rend-elle le ciel plus lisible
que le 2D à parallaxe — distance, âge, orbites — sans désorienter ?**

Le produit a répondu trois fois en 2D aux demandes de spatialisation
(V3.28, V3.34, V3.36), puis a adopté la Constitution V3.75 – V3.81. Ici
les mêmes lois tournent dans three.js — et la boucle entière du produit
avec elles : on entre, on écrit, on lance, on tient une étoile, on lit,
on décide, on reçoit le signal.

## Scope

Dedans :

- **le système** — trou noir et anneau d'accrétion, La Lune, Vénus,
  Polaris, les quatre errants ;
- **l'éther de démo** — 120 échos sur leurs ellipses (loi de l'âge), les
  comètes et leur queue, 12 vestiges, 3 poèmes refermés, la poussière ;
- **le Seuil** — les trois règles, la porte « Touche le vide pour
  entrer » ; le premier geste réveille le son ;
- **le son** — drone, quatre cloches, ondes nébuleuses, synthétisés en
  Web Audio (voir plus bas) ;
- **le Miroir** — écrire, choisir une intention, sceller (brouillage),
  lancer ; cadence de 20 s ; l'écho propre naît en anneau creux teal
  près de l'astre de son intention et s'enfonce dans la profondeur ;
- **la lecture, puis le destin** (`reveal_sheet.dart`, phase par phase) —
  tenue 3 s → révélation « DÉRIVÉ PENDANT… » → brûlis 10 s, dissolution,
  cicatrice → « L'ÉCHO S'EST DISSOUS. / son destin t'appartient » →
  RELANCER (le phénix, momentum + 1 : verdict 1,7 s, pas d'offre de
  trace), REPOSER (l'offre de trace → verdict 1,6 s) ou REPARTIR SANS
  RIEN ; le geste par glissé (haut = phénix, bas = repos) ; la chute ou
  la trainée part quand le rideau se lève (V3.86) ; au-delà de dix
  minutes, l'éther refuse le rebond ;
- **le signal** — 12 à 30 s après un lancement, l'étoile scellée pulse
  braise ; la tenir ouvre « voir = brûler », une fois ;
- **ce qui ne brûle pas** — tenir un vestige ou une station de poème
  l'ouvre en lecture (source, note) ;
- **la CARTE DU CIEL** — le système d'un coup d'œil, l'œil et son champ,
  les trois lois ; y toucher voyage (900 ms, instant en réduction) ;
- **le voyage** — glisser puis inertie, molette ou pince, deux postures
  (oblique, vue du ciel), l'inclinaison à deux doigts ou Maj + glisser,
  la parallaxe d'inclinaison ;
- étoiles filantes, haptique (`navigator.vibrate`), murmures
  (« TROP LOIN. RAPPROCHE-TOI. », territoires), « réduire les
  animations », Échap.

Pas dedans : backend, Ether Seal, salons et constellations, Braise,
extraits, gardes (anonymat, soin, signalement), Observatoire. La
réception de démo est simulée (`src/author.js`), les traces ne partent
nulle part ; comme dans le dépôt de démo du produit, un phénix ne
reçoit pas de signal.

## Lancer

```bash
cd poc/sky3d
pnpm install     # three 0.188.0, épinglé dans le manifest et le lockfile
pnpm start       # http://127.0.0.1:4309 — python3 -m http.server, local uniquement
```

Sur le téléphone du même réseau :
`python3 -m http.server 4309 --bind 0.0.0.0`. Hors contexte sécurisé le
navigateur bloque les capteurs : la preuve retombe sur la dérive
sinusoïdale — la loi du produit sur le web.

Interrupteurs, pour le jugement seulement : `?pitch=90` `?yaw=30`
`?zoom=4` `?flat=1` `?motion=reduce`.

## Lois

### Portées telles quelles — et prouvées

| Loi | Source (Dart) | Portage |
|---|---|---|
| Lanes, tempo, Polaris fixe | `core/heavens/heavens.dart` | `src/laws.js` |
| Naissance auprès de l'astre, compagnon de lune (1 sur 6) | `heavens.dart` | `launchCoords`, `ridesAMoon` |
| Loi de l'âge : distance = âge, phase intégrée (V3.80) | `kenos_system.dart` | `echoPosition` |
| Comètes : ellipse autour du vide | `kenos_system.dart` | `cometPositionAt` |
| Repos : exclusion, voies, phare, dispersion d'or | `kenos_system.dart` | `resolveResting` |
| Champ de réception 0,085 / 0,12, présence de l'éther | `parallax_math.dart` | `receptionIntensity`, `etherPresence` |
| Territories du vide | `void_territories.dart` | `territoryAt` |
| Œil : zoom 0,9 – 8, marge 0,7, plancher selon la diagonale, glisse 0,94 | `travel_camera.dart` | `src/rig.js` |
| Poussière déterministe (LCG de Lehmer) | `deep_field.dart` | `deepFieldDust` |
| Palette, thèmes, durées, tailles des astres | `app_colors.dart`, `echo_color_theme.dart`, `system_painter.dart` | `src/tokens.js` |

La preuve, depuis la racine du dépôt :

```bash
flutter test poc/sky3d/parity/dart_probe_test.dart | node poc/sky3d/parity/check.mjs
```

Le 28/12/2026 au soir : **102 valeurs, écart 0,0, 0 dérive** — planètes,
lunes, échos liés, compagnons de lune, comètes, aphélie, excentricité,
repos, réception, territoires, présence, plancher de zoom, poussière,
dérive de profondeur, drone. Le `String.hashCode` de Dart y est
reproduit bit à bit : même id, même étoile, sur le ciel Flutter et ici.

### Ajoutées pour passer en 3D — quatre, à arbitrer

1. **Inclinaison de cour.** L'ellipse de chaque écho lié est inclinée
   autour de son astre de ±15° (hash de l'id) : la cour devient un
   essaim, plus un cercle. `?flat=1` retire la loi — le strict 2D.
2. **La profondeur devient une altitude.** `coord_z` (0,05 – 1, la
   profondeur de lancement) porte l'écho de ±0,04 au-dessus du plan.
3. **La posture.** Un pitch (30 – 90°), un lacet, une distance. À 90°,
   lacet nul, la posture est exactement le cadrage du ciel 2D : le petit
   côté porte 1/zoom, le nord en haut.
4. **Le champ se voit.** Un disque et un liséré teal au rayon de
   réception. Dans le produit, seules les étoiles pâlissent.

### Ajoutées pour la boucle — quatre, à relire

1. **Le drone suit le territoire.** `droneFactor` : la courbe du
   produit (0,5 au cœur, 1 dans les jardins, 0,6 au large), lue sur la
   distance de l'œil au trou noir.
2. **Les ondes se voient.** La Symphonie garde ses lois (registre selon
   Y, timbre selon X, balance selon la position, gain selon la distance)
   et dessine en plus une nébuleuse de six secondes — absente en
   réduction, où seule la note reste.
3. **Le voyage par la carte ne compte pas dans la dérive.** Le ledger
   garde ce que la main a glissé ; RECALIBRER non plus.
4. **Le ciel n'écoute pas pendant qu'une feuille parle.** Miroir,
   lecture, destin, trace, signal : glisser, zoomer, incliner sont
   sourds jusqu'à la fermeture, et un glissement bloqué ne laisse pas
   d'inertie.

## Le son

`tool/gen_audio.py` cuit des WAV ; ici tout est synthétisé en direct
avec les mêmes recettes — même gabarit sonore, zéro fichier :

- **le drone** — une paire qui bat (70,0 / 70,09 Hz), une octave, une
  quinte, un sub, trois souffles (5, 1 et 13 cycles par 36 s), l'air du
  vide (bruit filtré à 550 Hz) ; volume 0,32 × territoire ;
- **quatre cloches** — scellement E5, envoi G5, révélation C6, brûlis A3
  (partiels inharmoniques, attaque franche, longue queue), panées là
  où la lumière est ;
- **les ondes nébuleuses** — la pentatonique de Do sur quatre octaves,
  gonflée en 1,2 s, exhalée en 2,4 s ;
- la tenue monte le drone jusqu'à la quinte (1 → 1,5) ; au plus
  six coups à la fois, en accord 1/√n.

Chaque appel est protégé : le son est la moitié de l'expérience, jamais
un point de panne.

## Ce qui a été vérifié — le 28/12 au soir, Chromium headless

Deux visées, 1280×800 et 390×844 ; cache du navigateur désactivé pour
la passe finale ; **aucune erreur console** après les deux imports
corrigés du début.

- Seuil : la porte franchie, l'`AudioContext` passe en `running`.
- Miroir : compteur 47 / 280, intention unique, théâtre de scellement
  (la page se vide d'un coup, le texte se dissout en glyphes), cadence
  « Le ciel souffle — 20 s », réouverture vierge, RENONCER, Échap.
- Lecture : anneau de tenue à mi-course à 1,5 s ; révélation avec
  brouillage ; « L'ÉCHO S'EST DISSOUS. » ; RELANCER crée le phénix
  (momentum 1, parent lié, pas d'offre de trace, trainée montante au
  rideau) ; REPOSER mène à la trace, qui se laisse ou se saute ;
  REPARTIR SANS RIEN et Échap referment en portant la chute ; onze
  minutes après la lecture, le rebond est refusé (« l'éther a refusé
  le rebond — repose un instant »).
- Signal : l'étoile passe au braise, la feuille s'ouvre une fois, le
  signal brûle, l'étoile revient teal.
- Vestige (Rilke) et poème (« Demain, dès l'aube ») lisibles avec
  source et note ; rien n'est consommé.
- CARTE : un toucher déplace l'œil au point visé (écart < 1 px), Échap
  la replie ; la carte est un hublot rond.
- Voyage : glissement + inertie puis arrêt ; molette ; orbite au clic
  droit (l'anneau d'accrétion devient une ellipse) ; touches ; le ciel
  sourd pendant une feuille ; taper dans le Miroir ne pilote pas le ciel.
- Tactile (événements de toucher réels, 390×844) : un doigt glisse puis
  glisse encore ; deux doigts écartés approchent (zoom 1,35 → 4,44) ;
  deux doigts vers le haut inclinent (58° → 76°) ; un doigt tenu arme
  la lecture.
- « réduire les animations » : texte instantané, pas d'inertie, pas de
  dissolution, de chute, d'onde ni de filante ; la cicatrice, le
  phénix et la fenêtre de lecture restent.
- Son, à la sonde et non à l'oreille (headless) : 11 oscillateurs au
  franchissement (drone + cloche), 3 de plus par note, 12 pour quatre
  cloches, aucune erreur.
- **60 fps** sur les deux visées ; **13 appels de dessin** au repos
  (10 + les trois poèmes), un de plus par nébuleuse visible.
- `flutter analyze` : 0 issue ; la suite entière du dépôt passe (540
  tests) avec la sonde de parité dedans ; `make anchor-check` résout.
- Audit mimosa profond du dossier (statique, hors durée d'exécution) :
  0 finding, 0 avis de vulnérabilité sur la dépendance (`three`
  0.188.0) ; sceau `sha256:95dcd408…`.

Non conduit par le harnais : le ressenti de l'haptique, l'oreille. Le
tactile a été conduit par émulation (événements de toucher du
navigateur), pas sur un vrai téléphone.

## Les quatre questions — protocole de jugement

Ouvrir la preuve en posture oblique, puis `make dev` à côté.

1. **La distance se sent-elle ?** Glisser vers une cour, molette pour
   approcher. Le point saisi reste sous le doigt ; le champ de réception
   est un lieu où l'on entre.
2. **L'âge se lit-il ?** Une étoile naît serrée contre son astre et
   s'éloigne en pâlissant sur trente jours. Rapproche-toi d'un astre :
   les jeunesses brillent près de lui, les vieilles flottent au large.
3. **Les orbites se démêlent-elles ?** Basculer VUE DU CIEL ↔ VUE
   OBLIQUE. À plat, les cours sont des cercles qui se chevauchent ;
   inclinées, elles se superposent en profondeur.
4. **La 3D désoriente-t-elle plus qu'elle n'éclaire ?** La question de
   garde. Trois appuis : les cercles au sol (voies, cour, exclusion), le
   nom des astres toujours affiché, VUE DU CIEL à un geste.

Mon relevé (le mien — le jugement est à Hugo) : oui sur les trois
premières ; sur la quatrième, rien de désorientant à 34 – 58°, la posture
basse (30°) aplatit les lointains et mérite un garde-fou si on continue.

## Design Readiness Gate

1. **Identité** — Cosmic Zen / Dark Introspection, entrée `kenos` du
   registre ; aucun design importé.
2. **Jetons** — Void Black, teal, cyan, indigo, purple, pureLight de
   `app_colors.dart` ; ROSE réservé à la destruction (l'anneau
   d'accrétion, la chute, rien d'autre) ; braise pour le signal.
3. **Composants signature** — le trou noir et son anneau, les cours, le
   HUD machine, l'anneau de tenue, les feuilles glass, la porte du
   Seuil, le hublot de la carte.
4. **États critiques** — trop loin (murmure once), hors champ
   (scintillement pâle), lecture en cours, cadence du Miroir, signal en
   attente, « réduire les animations ».
5. **Parcours clé** — seuil → miroir → lancer → signal ; voyage →
   approche → tenue → lecture → destin → trace ; portrait 390×844 et
   paysage 1280×800 tenus.
6. **A11y** — la fenêtre de lecture de 10 s reste fonctionnelle sous
   « réduire les animations » ; le ciel se fige (horloge gelée au
   chargement), les transitions sont instantanées, l'inertie s'arrête ;
   cibles de 44 px sur les boutons ; intentions en radiogroup.
7. **MVP vs Roadmap** — tout ce qui n'est pas dans le Scope.

## DoD et stop condition

- **DoD (atteint le 28/12/2026)** : le ciel de démo tourne en three.js
  avec les lois du produit, sans y toucher ; la parité est prouvée ; la
  boucle du produit est entière, simulée et fidèle phase par phase ;
  « réduire les animations » est tenu ; 60 fps sur les deux visées ;
  `flutter analyze` à 0.
- **Stop condition** : le jugement d'Hugo sur les quatre questions.
  - Oui → choisir entre (a) un client web three.js complet — plus cher,
    plus propre, la prod étant la PWA ; la frontière enregistrée du
    dépôt dit aujourd'hui « Flutter/Dart only » côté app : elle changera
    — et (b) three.js greffé dans le Flutter web
    (`HtmlElementView`, web seulement, deux cieux à vie). Portail :
    ~27 k lignes de Dart, `cosmic_map` en porte ~12 k ; le reste (Ether
    Seal, salons, braise, gardes, Observatoire, 447 tests) ne gagne
    rien à la réécriture.
  - Non → le ciel Flutter reste ; la preuve reste classée ici.

## Notes

- Les halos, les lissés et la taille des étoiles sont réglés à l'œil,
  non relevés du peintre Flutter ; les tailles des astres, elles, sont
  portées (trou 0,10, mondes 0,028, errants 0,010).
- Les textes de démo sont les propres graines du produit
  (`local_echo_repository.dart`, `assets/vestiges.json`,
  `artifact_backlog.sql`). Une coquille du produit voyage telle quelle
  par parité : « S'empty de soi-même pour faire place. »
  (`assets/vestiges.json`) — à corriger là-bas, pas ici.
- Les voix du rituel sont celles du produit, vérifiées par grep :
  `reveal_sheet.dart` (le destin, la trace, « relancée vers l'éther
  pour un autre inconnu »), `reception_sheet.dart` (la feuille du
  signal), `vestige.dart`, `void_territories.dart`, `session_whispers.dart`,
  `mirror_screen.dart` et `onboarding_screen.dart` (les pages d'entrée).
  Écrites pour la démo, à relire : « SCELLÉE — MÊME TU NE LA RELIRAS
  PLUS », « Écris la pensée, choisis son intention. », « Le ciel souffle
  — N s », les portes « Sceller & lancer » et « Renoncer », les notes
  des lectures (« IL RESTE, REFERMÉ — RE-LISIBLE ») et la mesure du
  signal (A.L. parcourues).
- Les couleurs se mélangent comme sur un canvas 2D (aucun espace
  linéaire) : la loi du ciel Flutter, gardée.
- `window.__sky3d` expose le compteur de frames, l'œil, le ciel, le son
  et le rituel pour le jugement — rien ne quitte la page.
