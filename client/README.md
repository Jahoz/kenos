# client/ — le client web V4 de KENOS

> Le client three.js qui remplace l'app Flutter
> ([`docs/PORT_WEB_V4.md`](../docs/PORT_WEB_V4.md)). Phase 0 (la
> frontière et l'échafaudage), phase 1 (le ciel et la boucle, sur
> l'éther réel) et phase 2 (les médias et les portes) sont posées ; la
> bascule n'arrive qu'en phase 5 — l'app
> Flutter (`web/`, `lib/`) reste en prod jusqu'alors. La maquette
> [`poc/sky3d/`](../poc/sky3d/) reste la preuve de la loi ; ce dossier
> en est le port TypeScript, ligne pour ligne.

## Ce qui est posé

- **TypeScript strict + Vite + pnpm, sans framework d'UI** (décision D1)
  : le produit est un canvas et des feuilles DOM. TypeScript 6.0, la
  dernière ligne que `typescript-eslint` accepte.
- **Un seul langage, un bundle tenu** (décision D2 : même dépôt,
  dossier `client/`). Budget : moins de 350 Ko gz au chargement
  (`budget.json`, `scripts/check-budget.mjs`), posé en CI comme dernier
  pas. three.js est un morceau à part, mesuré comme tel.
- **Le ciel V4** (`sky/`) : les lois (`laws.ts`, prouvées contre la sonde
  Dart — 336 valeurs dans `dart-parity.fixture.ts`), les mondes, le
  gouffre, la nébuleuse, le bloom, le voyage (`rig.ts`), les gestes
  (`input.ts`). Hash stable (FNV-1a) : une étoile a la même orbite sur
  tout appareil.
- **L'éther derrière un seul contrat** (`ether/repository.ts`) :
  l'éther de production (`supabase.ts` — session anonyme,
  `fetch_map_sector`, `consume-media`, `launch_echo`, `rebound_echo`,
  `leave_trace`, `report_echo`, `fetch_receptions`, `burn_reception`) et
  l'éther de démo (`demo-service.ts`, `demo.ts` — même sémantique que le
  backend : latence, lecture atomique, élagage, trace à un tir, signaux
  simulés). La page ouvre l'un ou l'autre (`service.ts`) selon sa
  configuration ; le HUD dit **LIAISON** sur le premier, **DÉMO** sur le
  second.
- **La synchro du ciel** (`ether/sync.ts`) : marge 0,95, budget 180, TTL
  5 min, ciel retenu pendant le geste, battement de quietude de 350 ms.
  Une particularité assumée (dérive 3 du plan) : ses propres étoiles
  scellées ne quittent jamais le ciel.
- **La boucle entière** (`app/`, `culture/`, `audio/`, `guards/`,
  `stats/`) : Seuil, Aube et pacte, HUD et ses deux lignes, portes et
  pli, nœud d'origine et Impact, plaque céleste, CARTE, Miroir, tenue,
  lecture par l'éther, destin, trace, signal, réception, anneaux du
  cadavre exquis, Symphonie, gardes (anonymat, soin), registre du
  voyageur.
- **Les média et les portes** (`ether/media.ts`, `ether/seal.ts`,
  `ether/excerpt.ts`) : l'image est redimensionnée et recompressée en
  JPEG (0,78, 1600 px), le son enregistré par le `MediaRecorder` du
  navigateur et reconnu par ses magic bytes (webm, sinon mp4) ; un
  fragment est scellé sous la clé de l'écho (AES-256-GCM) et déposé
  dans l'éther **en octets scellés**, comme le fait le Dart — jamais en
  texte. Le plafond (1 Mio, 512 Kio) pèse l'objet tel qu'il est stocké :
  un fragment trop lourd est refusé avant le lancement, pas dissous
  après la lecture. La porte culturelle est la référence d'une chanson
  ou d'une vidéo, scellée puis en base64. À la lecture d'une chanson,
  « ÉCOUTER UN FRAGMENT » demande à l'Edge `door-preview` la voix
  empruntée (un aperçu de trente secondes) — jamais sans demande, tu à
  la combustion, et nulle quand l'éther n'en a pas : seule une adresse
  `https://` est une voix.
- **Les clés locales dans le format Flutter** (`state/keystore.ts`) :
  le client lit et écrit le `flutter_secure_storage` web nativement — un
  voyageur qui traverse garde tout (décision D5). La session anonyme
  reste sous la même clé que la bibliothèque Supabase.
- **La voix** (`voice/voice.ts`, `kenos_voice.dart`) : français
  canonique ; l'anglais habille le premier parcours seul — le Seuil, le
  pacte, le Miroir, la révélation, le soin du lecteur — et seulement sur
  une plateforme qui le parle. Chaque factory qui parle prend un `speak`
  optionnel (`createSpeaker(readPlatformLanguages())` dans `main.ts`),
  français par défaut ; le contenu de l'utilisateur n'est jamais traduit.
- **L'horloge du ciel est le mur** (`sky/clock.ts`) : comme le ticker
  d'orbite du Dart lit `DateTime.now()` à chaque tick, le ciel est où il
  est, qui que soit qui regarde — une page revenue d'un arrière-plan ne
  rajeunit pas les échos. La réduction du mouvement calme les effets,
  jamais l'horloge.
- **La CSP stricte** (`vercel.json`) : `self` et l'origine Supabase,
  rien d'autre ; `script-src` sans `unsafe-inline` ; `object-src 'none'`
  ; `frame-ancestors 'none'` ; `Referrer-Policy: no-referrer`. Deux
  lignes attendent le mot d'Hugo : `media-src https://p.scdn.co` (sans
  elle l'aperçu Spotify dit « LA VOIX S'EST DISSOUTE. » au lieu de
  sonner) et `connect-src https://ipwho.is https://get.geojs.io` (le
  rivage, dérive 15 — porté dans `app/origin.ts`, en échec ouverte, mais
  silencieux tant que la CSP est stricte).
- **Le DOM est une surface nouvelle** : tout contenu utilisateur passe
  par `textContent`, jamais `innerHTML` — le lint `no-unsanitized`
  l'interdit (`eslint.config.js`). La porte culturelle est toujours
  reconstruite d'une référence strictement analysée (`ether/excerpt.ts`),
  jamais d'une URL reçue.
- **La CI** (`.github/workflows/client.yml`) : lint, typecheck, test,
  build, budget — sur les PR qui touchent `client/`, et sur `main`.

## Lancer

```sh
cd client
pnpm install --frozen-lockfile
pnpm dev          # Vite en local — l'éther de démo sans configuration
pnpm check        # lint · typecheck · test · build · budget — la CI, en local
pnpm preview      # sert dist/ — la page construite, comme en prod
```

**L'éther de production** : deux variables d'environnement, dans un
`.env.local` jamais commité (ou dans l'environnement de Vercel) —
`VITE_SUPABASE_URL` et `VITE_SUPABASE_PUBLISHABLE_KEY`. Une clé
publiable est publique par conception ; rien d'autre n'atteint le
client. Sans les deux, la page tourne sur l'éther de démo.

**Le harnais** : `window.__sky3d` (lecture seule et quelques gestes)
n'existe que sous le serveur de développement ou avec `?debug=1`. Sur
une page construite : `http://127.0.0.1:4310/?debug=1`. Le premier
parcours passe par le Seuil (`#enter`), l'Aube (`#aube-enter`) puis le
guide des anneaux (`#guide-enter`) — qui couvre le ciel tant qu'il est
ouvert.

## Le dossier

```
client/
  index.html            la page : le canvas, les feuilles, le HUD
  src/
    main.ts             l'amorçage : un cycle, l'éther, la synchro
    law/                le tampon de loi du ciel
    sky/                le ciel : lois, mondes, gouffre, nébuleuse, rendu, voyage, gestes
    ether/              l'éther : contrat, production, démo, scellement, synchro, auteur
    app/                la main : HUD, rituel de lecture, souffle, curseur, clavier, haptique
    culture/            les anneaux du cadavre exquis et leurs feuilles
    audio/              le drone, les cloches, les instruments, la Symphonie
    guards/             anonymat, soin, signalement, le dialogue
    stats/              le registre du voyageur
    state/              le magasin de clés au format Flutter
    voice/              la voix (français canonique, anglais du premier parcours)
  public/               manifest PWA, icônes, vignette de partage
  scripts/check-budget.mjs
  budget.json           le plafond
  vite.config.ts        base relative, morceaux, cible ES2022
  vitest.config.ts      les tests de la loi, dans node
  eslint.config.js      typescript-eslint + no-unsanitized
  vercel.json           la prévisualisation et sa CSP
```

## Pas encore

Phases 3 à 5 du plan : les constellations sur l'éther réel (la
production montre ses vestiges mais aucun anneau — les cinq de la démo
ne sont pas présentés comme des poèmes d'étrangers), les salons, la
Braise, l'Observatoire, la porte de parité, la bascule. De la phase 2
même, restent ouverts : les deux lignes de CSP (l'aperçu Spotify et le
rivage, ci-dessus), le fragment lancé du Flutter et lu par le V4 (même
route `consume-media` que le texte — à jouer en phase 4), et l'éther de
production (joué sur une stack locale seulement). De la phase 1 :
`returnTo` (la relecture du Seuil à chaque navigation — elle attend le
routeur `/#/…` de la phase 3), et les écarts de casse entre le français
du client et celui du Dart.

La parité croisée avec le Flutter est prouvée sur une stack locale
(30/12) : un écho lancé du V4 se lit dans le build web du produit, et
l'inverse ; en phase 2, un écho image et deux échos son nés dans le V4
y sont lus — voir `docs/PORT_WEB_V4.md` §7.

## Règles du dossier

- Code, nommage et commentaires en anglais ; commits en anglais
  (Conventional Commits) — le contrat du dépôt. Ce README en français.
- Aucun secret ici : les clés publiables de Supabase entrent par
  l'environnement, jamais dans un fichier.
- Pas de framework d'UI, pas de script tiers (plan §5.2).
- Pas de `any`, pas de `as unknown as`, pas de `@ts-ignore`, pas de
  `eslint-disable` : ce que le checker refuse se corrige à la source.
- Écriture de fichiers par les outils dédiés (Write/Edit) — jamais par
  le shell ; ce que mimosa refuse n'est pas reformulé.
