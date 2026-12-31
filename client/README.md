# client/ — le client web V4 de KENOS

> Phase 0 du plan [`docs/PORT_WEB_V4.md`](../docs/PORT_WEB_V4.md) :
> l'échafaudage. Le ciel (three.js), les feuilles, les dépôts et la
> couche statistiques arrivent phase par phase ; la preuve de leur loi
> vit déjà dans la maquette [`poc/sky3d/`](../poc/sky3d/), que ce
> dossier remplace à la bascule. L'app Flutter (`web/`, `lib/`) reste en
> prod jusqu'alors.

## Ce qui est posé

- **TypeScript strict + Vite + pnpm, sans framework d'UI** (décision D1)
  : le produit est un canvas et des feuilles DOM. TypeScript 6.0, la
  dernière ligne que `typescript-eslint` accepte.
- **Un seul langage, un bundle tenu** (décision D2 : même dépôt,
  dossier `client/`).
- **Le budget** : moins de 350 Ko gz au chargement (`budget.json`,
  `scripts/check-budget.mjs`), posé en CI comme dernier pas. three.js
  est un morceau à part, mesuré comme tel.
- **La CSP stricte** (`vercel.json`) d'un déploiement de
  *prévisualisation* : `self` et l'origine Supabase, rien d'autre ;
  `script-src` sans `unsafe-inline` ; `object-src 'none'` ;
  `frame-ancestors 'none'` ; `Referrer-Policy: no-referrer`. À corriger
  en phase 1 dès que le rivage a son mot (dérive 15 du plan : au plus
  `ipwho.is` et `get.geojs.io` dans `connect-src`, ou pas de rivage).
- **Le DOM est une surface nouvelle** : tout contenu utilisateur passe
  par `textContent`, jamais `innerHTML` — le lint
  `no-unsanitized` l'interdit (`eslint.config.js`).
- **La CI** (`.github/workflows/client.yml`) : lint, typecheck, test,
  build, budget — sur les PR qui touchent `client/`, et sur `main`.

## Lancer

```sh
cd client
pnpm install --frozen-lockfile
pnpm dev          # Vite en local
pnpm check        # lint · typecheck · test · build · budget — la CI, en local
```

## Le dossier

```
client/
  index.html            la page — une racine #app, un module
  src/
    main.ts             l'entrée : la page se nomme, pour l'instant
    law/                la loi du produit, en TypeScript (stamp.ts)
  scripts/
    check-budget.mjs    le budget du chargement, sur ce que Vite a bâti
  budget.json           le plafond
  vite.config.ts        base relative, morceaux, cible ES2022
  vitest.config.ts      les tests de la loi, dans node
  eslint.config.js      typescript-eslint + no-unsanitized
  vercel.json           la prévisualisation et sa CSP
```

## Pas encore

Le ciel, le Seuil, l'Aube, le HUD, les portes, le Miroir, la lecture,
les constellations, les dépôts réels, la session anonyme, le manifest
PWA, les clés locales lues dans leur format Flutter (D5) : phases 1 à 5
du plan.

## Règles du dossier

- Code, nommage et commentaires en anglais ; commits en anglais
  (Conventional Commits) — le contrat du dépôt. Ce README en français.
- Aucun secret ici : les clés publiables de Supabase entrent par
  l'environnement de Vercel, jamais dans un fichier.
- Pas de framework d'UI, pas de script tiers (plan §5.2).
