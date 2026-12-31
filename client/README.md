# client/ — le client web V4 de KENOS

> Le client three.js qui remplace l'app Flutter
> ([`docs/PORT_WEB_V4.md`](../docs/PORT_WEB_V4.md)). Les phases 0 à 3
> du plan sont rendues et prouvées — le ciel, la boucle, les médias, la
> culture sur l'éther ; la phase 4, la porte de parité, est en cours ;
> la bascule (phase 5) n'arrive que sur le
> mot d'Hugo, et l'app Flutter (`web/`, `lib/`) reste en prod jusqu'alors.
> La maquette [`poc/sky3d/`](../poc/sky3d/) reste la preuve de la loi ;
> ce dossier en est le port TypeScript, ligne pour ligne.

## Ce qui est posé

- **TypeScript strict + Vite + pnpm, sans framework d'UI** (décision D1)
  : le produit est un canvas et des feuilles DOM. TypeScript 6.0, la
  dernière ligne que `typescript-eslint` accepte.
- **Un seul langage, un bundle tenu** (décision D2 : même dépôt,
  dossier `client/`). Budget : moins de 350 Ko gz au chargement
  (`budget.json`, `scripts/check-budget.mjs`), posé en CI comme dernier
  pas. three.js et le client Supabase sont des morceaux à part, mesurés
  comme tels ; le traceur de code QR ne se charge qu'à la forge de la
  Braise.
- **Les polices en tranches WOFF2** (`src/fonts.css`, généré, et
  `src/fonts/` — dix fichiers) : Playfair Display et Space Mono ne
  voyagent plus entières. `tool/subset-fonts.mjs` les coupe depuis les
  TTF de `assets/fonts/` : une tranche `latin` par face, préchargée par
  la page — en démo, 131 528 octets pour trois tranches, contre 315 237
  pour les trois TTF compressés sur la prévisualisation (153 040 contre
  362 278 quand la grasse de Space Mono est demandée) ; `latin-ext` et
  `cyrillic` ne viennent que si un texte en demande un signe
  (`unicode-range`). Même dessin qu'avec les
  TTF, prouvé au pixel (1 536 dessins comparés) ; un test tient la
  parité union des tranches = police entière (`slices.test.ts`). La
  tranche `latin` est attendue (`font-display: block`) : le mot de
  l'écran de marque ne se dessine jamais dans une police de repli ; les
  autres tranches se remplacent (`swap`). Un signe qu'aucune tranche ne
  porte est habillé d'une police de l'appareil (`app/naked.ts`) — sinon
  Chrome demande les autres tranches avant de renoncer ; une garde
  (`naked.test.ts`) tient la liste à la lettre. Les
  deux licences OFL sont à côté des TTF (`assets/fonts/OFL-*.txt`) ;
  Playfair Display y garde son nom réservé.
- **La page comme une application** (PWA sans service worker — décision
  du 30/12 : pas de version périmée possible) : un manifeste complet
  (`lang`, `dir`, quatre captures d'installation ; lu par Chrome
  lui-même, 0 erreur), iOS tenu pour une application (icône tactile
  180 px, barre d'état noire, le nom sur l'écran d'accueil), un favicon
  de 48 px sous 3 Ko, des icônes rendues par `../tool/gen_icons.py`
  (les maskables comprises), une carte de partage sans adresse — elle
  disait celle du mini-site — qui dit ce qu'elle montre.
- **Le ciel V4** (`sky/`) : les lois (`laws.ts`, prouvées contre la sonde
  Dart — les valeurs dans `dart-parity.fixture.ts`), les mondes, le
  gouffre, la nébuleuse, le bloom, le voyage (`rig.ts`), les gestes
  (`input.ts`), la cible d'un tap (`pick.ts` — la pile du Dart : l'étoile
  scellée, les portes des anneaux, les éclats, puis les lumières), la
  plaque céleste. Hash stable (FNV-1a) : une étoile a la
  même orbite sur tout appareil.
- **L'éther derrière un seul contrat** (`ether/repository.ts`) :
  l'éther de production (`supabase.ts` — session anonyme ouverte une
  seule fois à la fois, `fetch_map_sector`, `consume-media`,
  `launch_echo`, `rebound_echo`, `leave_trace`, `report_echo`,
  `fetch_receptions`, `burn_reception`, `forge_passage`,
  `claim_passage`) et l'éther de démo (`demo-service.ts`, `demo.ts` —
  même sémantique que le backend : latence, lecture atomique, élagage,
  trace à un tir, signaux simulés, invités fantômes). La page ouvre l'un
  ou l'autre (`service.ts`) selon sa configuration ; le HUD dit
  **LIAISON** sur le premier, **DÉMO** sur le second.
- **La synchro du ciel** (`ether/sync.ts`) : marge 0,95, budget 180, TTL
  5 min, ciel retenu pendant le geste. Une particularité assumée (dérive
  3 du plan) : ses propres étoiles scellées ne quittent jamais le ciel.
- **La boucle entière** (`app/`, `audio/`, `guards/`, `stats/`,
  `voice/`) : Seuil, Aube et pacte, HUD et ses deux lignes, portes et
  pli, nœud d'origine et Impact, plaque céleste, CARTE DU CIEL (le
  toucher voyage, le tap sur un corps aussi), Miroir, tenue, lecture par
  l'éther, destin, trace, signal, réception, Symphonie, gardes
  (anonymat, soin, signalement), registre du voyageur, la voix
  (français canonique, anglais du premier parcours).
- **LE PREMIER CIEL** (`state/tutorial.ts`, `voice/tutorial.ts`, le voile
  `#tutorial`) : entre le pacte et le ciel, trois voiles enseignent la
  main et l'écran — voyager, lire un écho, les trois endroits — une fois
  par corps (la clé `kenos.tutorial`, dans `BODY_KEYS`). Un toucher par
  voile, la porte compte un pointeur une seule fois, Entrée au clavier,
  PASSER ; la barre d'installation attend la fin (`kenos-entered` est
  dit à la levée) ; « REVOIR LE TUTORIEL » vit dans LA CARTE. Les voiles
  du premier voyage sont cinq (`app/veil.ts`) : la page est `inert`
  dessous, la porte de chacun prend le focus — et le toucher qui lève
  le dernier finit sur lui : son clic ne tombe jamais dessous (la garde
  du clic fantôme).
- **Les vestiges au doigt et dans le ciel** (`app/ghost-click.ts`,
  `app/cursor.ts`, `sky/billboards.ts`) : le tap du ciel se résout au
  relâchement du doigt, et le `click` que le navigateur fabrique ensuite
  tombait sur la feuille ouverte sous le doigt — sa propre porte : elle
  se refermait dans le geste. Quand un geste du ciel ouvre quelque chose,
  la garde prend ce clic-là, une seule fois (48 px, 700 ms). Le réticule
  de la souris ne s'allume que sous un pointeur `mouse` — un doigt ou un
  stylet l'éteignent, et jamais il ne reste peint sur une feuille. Et
  l'éclat de culture se lit d'un regard : un losange gravé (un filet,
  une face voilée, un cœur de lumière) dans une aura de la même coupe,
  avec un éclat lent propre à chaque éclat — les formes 12 et 13 de
  `sky/shapes.ts` —, jamais la lueur ronde d'une étoile ; les trois états
  gardent leur loi (lumière pure et anneau creux, braise plus grande,
  fantôme visible) ; immobile sous « réduire les animations » ; le même
  losange sur LA CARTE. Les portes discrètes des feuilles mesurent 45 px
  sous un doigt.
- **Les Ondes, un mode** (`audio/symphony-conduct.ts`) : ouvrir les Ondes
  prend le ciel — l'en-tête se replie, Impact, CARTE, Recalibrer et le
  nœud d'origine s'effacent, « ← LA CARTE » rend la main (le mot de la
  prod) ; le ciel invite (« TOUCHE L'ESPACE ») et la conduite de la main
  dit l'étape — touche, tiens, glisse, rejoins une onde. Une étoile sous
  le doigt ne prend plus la note.
- **LA CARTE sur un écran court** : la feuille garde la chambre que laisse
  la barre du shell, son carré cède avant elle (jamais sous 200 px —
  267 à 360×687, 213 avec la barre), les sept corps se plient en 4 + 3
  sur un téléphone (rangées de 44 px), et son pied — REFERMER, REVOIR
  LE TUTORIEL — reste épinglé au bas de la feuille quand elle défile.
- **La culture sur l'éther** (`culture/`) : les constellations — semis
  dans le vide ou **en salon**, la porte intacte, la ligne à l'aveugle,
  la chanson et son pad, la lecture refermée, le reliquaire ; **les
  salons** — l'ancre ember sur le ciel, visible de son holder seul, le
  seuil de l'invité sur `#/c/<clé>` et ses sept états, le lien montré une
  fois (`salon-share.ts`, une barrière que seul « J'AI PARTAGÉ » ferme) ;
  les vestiges et leur bibliothèque ; la synchro des anneaux et sa loi
  S10 (seule une réponse entière de l'éther dit qu'un anneau est mort,
  et un anneau tenu derrière une porte est caché, jamais mort).
- **LA BRAISE** (`braise/`) : la forge et son lien `#/pass/<clé>`, le
  bulletin scellé (jusqu'à huit ancres, HKDF — épinglé au vecteur
  RFC 5869), le code QR dessiné paresseusement, la réclamation en six
  états, l'extinction derrière la barrière rose, la fusion S12 du
  registre. **Une seule route vers l'extinction**, comme dans le Dart
  (`impact_screen.dart`) : la forge, refusée par l'éther pour un corps
  qui a déjà transmis. Les portes de salon que le bulletin porte sont
  les mêmes que celles du ciel — un seul magasin (`state/salon-anchors.ts`).
- **L'Observatoire** (`observatory/`) : le seuil du gardien (courriel et
  mot de passe, second client, session en mémoire seulement), le registre
  et ses mesures, le spectre 7 / 30 / 90 jours, **VOIR DANS LE CIEL**,
  **RETRANCHER** et sa confirmation, l'archive CSV de quinze colonnes,
  le semeur d'éclats ; un Observatoire de démo cohérent avec ses étagères.
- **La Symphonie sur le réseau** (`audio/waves-ether.ts`,
  `audio/symphony.ts`) : une onde tenue, une phrase, une onde rejointe —
  `emit_frequency` et `fetch_nearby_frequencies`, interrogés toutes les
  demi-secondes ; la chorale de fantômes n'existe qu'en démo.
- **La coquille du shell** (`app/shell.ts`, `app/portrait.ts`) : l'écran
  de marque et la barre d'installation du Flutter, portés sans une ligne
  inline (la CSP l'interdit) — mêmes mots, mêmes délais ; « L'ÉTHER S'EST
  RAFRAÎCHI. » recharge en gardant la route ; sous 480 px de haut en
  paysage, le voile « KENOS SE VIT DEBOUT. » et un ciel qui ne dessine
  rien.
- **Les média et les portes** (`ether/media.ts`, `ether/seal.ts`,
  `ether/excerpt.ts`) : l'image est redimensionnée et recompressée en
  JPEG (0,78, 1600 px), le son enregistré par le `MediaRecorder` du
  navigateur et reconnu par ses magic bytes (webm, sinon mp4) ; un
  fragment est scellé sous la clé de l'écho (AES-256-GCM) et déposé dans
  l'éther **en octets scellés**, comme le fait le Dart — jamais en
  texte. Le plafond (1 Mio, 512 Kio) pèse l'objet tel qu'il est stocké.
  La porte culturelle est la référence d'une chanson ou d'une vidéo,
  scellée puis en base64. À la lecture d'une chanson, « ÉCOUTER UN
  FRAGMENT » demande à l'Edge `door-preview` la voix empruntée — jamais
  sans demande, tuée à la combustion.
- **Les clés locales dans le format Flutter** (`state/keystore.ts`,
  `stats/keys.ts`) : le client lit et écrit le `flutter_secure_storage`
  web nativement — un voyageur qui traverse garde tout (décision D5). La
  session anonyme reste sous la même clé que la bibliothèque Supabase.
  Les clés d'un corps sont nommées une fois (`BODY_KEYS`) et s'effacent
  ensemble — la mémoire d'artefacts et les signaux comptés avec (dérive
  6).
- **La CSP** (`vercel.json`) : `script-src 'self'` sans `unsafe-inline`,
  `object-src 'none'`, `frame-ancestors 'none'`,
  `Referrer-Policy: no-referrer`. Elle admet l'hôte des aperçus musicaux
  (`p.scdn.co`) et les deux rives du rivage (`ipwho.is`, `get.geojs.io`)
  — deux décisions du plan (dérive 15). En production, la porte de
  déploiement remplace le joker `*.supabase.co` par l'hôte exact de
  l'éther.
- **Le DOM est une surface nouvelle** : tout contenu utilisateur passe
  par `textContent`, jamais `innerHTML` — le lint `no-unsanitized`
  l'interdit (`eslint.config.js`). La porte culturelle est toujours
  reconstruite d'une référence strictement analysée (`ether/excerpt.ts`),
  jamais d'une URL reçue.
- **La CI** (`.github/workflows/client.yml`) : audit des dépendances
  (`pnpm audit --audit-level=high`), lint, typecheck, test,
  build, budget — sur les PR qui touchent `client/`, et sur `main`.

## Lancer

```sh
cd client
pnpm install --frozen-lockfile
pnpm dev          # Vite en local — l'éther de démo sans configuration
pnpm check        # lint · typecheck · test · build · budget — la CI, en local (hors `pnpm audit --audit-level=high`)
pnpm preview      # sert dist/ — la page construite, comme en prod
pnpm fonts:build  # recoupe les polices en tranches (src/fonts.css et src/fonts/)
pnpm fonts:check  # les tranches et la feuille sont bien celles que l'outil écrirait
```

Depuis la racine du dépôt : `make client-install`, `make client-dev`,
`make client-check`.

**L'éther de production** : deux variables d'environnement, dans un
`.env.local` jamais commité (ou dans l'environnement de Vercel) —
`VITE_SUPABASE_URL` et `VITE_SUPABASE_PUBLISHABLE_KEY`. Une clé
publiable est publique par conception ; rien d'autre n'atteint le
client. Sans les deux, la page tourne sur l'éther de démo — c'est
pourquoi la porte de production (`scripts/deploy_v4.sh`) vérifie que le
bundle construit porte l'hôte de l'éther avant de poser quoi que ce
soit.

**Le harnais** : `window.__sky3d` (lecture seule et quelques gestes)
n'existe que sous le serveur de développement ou avec `?debug=1`. Sur
une page construite : `http://127.0.0.1:4310/?debug=1`. Le premier
parcours passe par le Seuil (`#enter`), l'Aube (`#aube-enter`) puis le
guide des anneaux (`#guide-enter`) — qui couvre le ciel tant qu'il est
ouvert.

## Le dossier

```
client/
  index.html            la page : tête (polices, iOS, manifeste), canvas, feuilles, HUD, coquille
  src/
    main.ts             l'amorçage : un cycle, l'éther, les synchros, les routes, les feuilles
    styles.css          les couleurs, les piles de polices, les feuilles
    fonts.css           les @font-face des tranches — généré par tool/subset-fonts.mjs, jamais à la main
    fonts/              les dix tranches WOFF2 et coverage.json (ce que chacune porte et déclare)
    law/                le tampon de loi du ciel
    sky/                le ciel : lois, mondes, gouffre, nébuleuse, rendu, voyage, gestes,
                        la cible d'un tap (pick.ts), plaque
    ether/              l'éther : contrat, production, démo, scellement, synchro, auteur, média
    app/                la main : HUD, rituel de lecture, souffle, curseur, clavier, haptique,
                        les signes nus (naked.ts), routeur #/…, partage, rivage, CARTE,
                        coquille, voile portrait, les voiles du premier voyage (veil.ts),
                        la garde du clic fantôme des gestes du ciel (ghost-click.ts)
    culture/            les constellations, les salons, les vestiges et leurs feuilles
    braise/             LA BRAISE : lien, bulletin, scellement, portes, réclamation, forge, mots
    observatory/        l'Observatoire : seuil, registre, spectre, CSV, semeur
    audio/              le drone, les cloches, les instruments, la Symphonie et son réseau,
                        la conduite de la main dans les Ondes (symphony-conduct.ts)
    guards/             anonymat, soin, signalement, le dialogue
    stats/              le registre du voyageur et la liste de ses clés
    state/              le magasin de clés au format Flutter, les scellés, la mémoire d'artefacts,
                        les ancres, le premier ciel vu (tutorial.ts)
    voice/              la voix (français canonique, anglais du premier parcours),
                        les mots du premier ciel (tutorial.ts)
  public/               manifeste PWA, icônes, favicon, captures d'installation, vignette de partage
  tool/subset-fonts.mjs coupe les polices en tranches (fontkit + subset-font)
  scripts/check-budget.mjs
  budget.json           le plafond
  vite.config.ts        base relative, morceaux, cible ES2022
  vitest.config.ts      les tests de la loi, dans node
  eslint.config.js      typescript-eslint + no-unsanitized
  vercel.json           la prévisualisation, ses en-têtes et sa CSP
```

## Ce qui reste

- **La bascule** (phase 5) : `KENOS_BASCULE=1 make deploy-web` — le mot
  d'Hugo, les migrations de l'éther posées d'abord. La porte les
  vérifie, fume un aperçu, promeut cet aperçu, puis lit l'adresse de
  production ; `make deploy-rollback` revient au déploiement précédent ;
  le Flutter reste déployable à l'identique (`make deploy-web-legacy`).
- **S18** (la durée de vie du registre du serveur) : Roadmap+, sur un mot.
- **Son et haptique sur un vrai téléphone** : non vérifiés en session
  sans appareil relié — à entendre sur un S25.
- **La garde des traces** (V3.88) n'a jamais été posée en production :
  hors du portage, signalée.

La parité croisée avec le Flutter est prouvée sur une stack locale
(30/12) : un écho lancé du V4 se lit dans le build web du produit, et
l'inverse ; un écho image et deux échos son nés dans le V4 y sont lus ;
une onde du Flutter est entendue par le V4, une image du Flutter y est
lue ; un profil qui a servi le Flutter est lu entier par le V4 sur la
même origine — voir `docs/PORT_WEB_V4.md` §7.

## Règles du dossier

- Code, nommage et commentaires en anglais ; commits en anglais
  (Conventional Commits) — le contrat du dépôt. Ce README en français.
- Aucun secret ici : les clés publiables de Supabase entrent par
  l'environnement — au besoin un `.env.local` que git ignore — jamais
  dans un fichier suivi.
- Pas de framework d'UI, pas de script tiers (plan §5.2).
- Pas de `any`, pas de `as unknown as`, pas de `@ts-ignore`, pas de
  `eslint-disable` : ce que le checker refuse se corrige à la source.
- Écriture de fichiers par les outils dédiés (Write/Edit) — jamais par
  le shell ; ce que mimosa refuse n'est pas reformulé.
