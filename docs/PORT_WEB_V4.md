# PORT_WEB_V4 — le client three.js qui remplace l'app Flutter

> Posé le 2026-12-29, sur la décision d'Hugo : le ciel prouvé dans
> `poc/sky3d/` devient le produit — **un client web qui remplace l'app
> Flutter, en reprenant l'ensemble des fonctionnalités, et en les
> optimisant, améliorant, sécurisant**. L'app Flutter reste en prod
> jusqu'à la bascule (phase 5). Ce document est le plan ; il se corrige
> au fil des phases, une ligne par décision prise.
>
> Sources : trois inventaires lecture seule du 29/12 (ciel et voyage ;
> écho, portes, constellations, garde ; contrats et déploiement), le
> POC et son README. Rien ici n'a été exécuté contre l'éther réel : les
> constats marqués « à vérifier » le sont à l'exécution en phase 1.

## 0. Les décisions posées

Par défaut, réversibles tant que la phase 1 n'est pas commencée.

| # | Décision | Pourquoi |
|---|---|---|
| D1 | **TypeScript + Vite + pnpm**, three.js pour le ciel, `@supabase/supabase-js`, WebCrypto. Pas de framework d'UI : le produit est un canvas et des feuilles DOM. | Un seul langage, un bundle tenu, un seul runtime. Le POC tourne déjà ainsi (JS). |
| D2 | **Même dépôt, dossier `client/`.** `web/` est le shell Flutter, il part à la retraite avec lui. | Une histoire, des gates communs, la parité se prouve face à face. |
| D3 | **Les liens en circulation continuent de marcher** : `/#/…` (hash), mêmes formes (`/c/<32 hex>`, `/pass/<clé>.<ballot>`, `/ciel/<x>/<y>`). | Un lien de salon ou de Braise vit des jours. |
| D4 | **Le backend Supabase ne bouge pas** pendant le port (RPC, Edge, RLS, SQL). Les correctifs SQL sortent en vagues séparées, avec leurs pgTAP. | Le client Flutter lit le même backend jusqu'à la bascule : aucune migration ne doit le casser. |
| D5 | **Les clés locales sont lues dans leur format actuel** (localStorage, chiffrement du plugin Flutter), puis réécrites au format du client. | Sans cela chaque voyageur perd ses échos scellés, ses cicatrices, son reliquaire et son pacte. |
| D6 | **Un hachage stable pour les orbites** (FNV-1a 32 bits sur l'id), à la place de `String.hashCode`. | Voir dérive 1 : le hash Dart change d'un appareil à l'autre. |
| D7 | **Les garde-fous lisent le client neuf** : `smoke_prod`, `check-schema-drift`, `Makefile` suivent. | Ils dérivent aujourd'hui leurs listes du Dart. |
| D8 | **La Symphonie se joue à sa place dans le ciel** (Symphonie V4 du POC, 29/12) : HRTF, l'oreille sous l'œil, quatre timbres, tenue, phrase, jonction, accord de l'éther, pupitre. La chorale de fantômes du POC est un leurre de démo, jamais une feature : elle part quand le réseau arrive. | Posé par Hugo le 29/12 (« passer un niveau »). Sur le réseau, la moitié dépend du backend : §9. |

## 1. Ce qui existe — l'inventaire en une page

**Le produit distribué est la PWA** (`kenos-lemon.vercel.app`, Vercel
CLI seul, `git.deploymentEnabled: false`). Les stores et le natif sont
Roadmap+ : Android signé en debug, iOS sans TestFlight, macOS sans
réseau. **Le port vise le web.**

**Routes** (`lib/app/router.dart`), redirection globale sur
`onboardedProvider` vivant : `/` → `/space` ou `/onboarding` ;
`/onboarding?vers=` ; `/space` ; `/mirror` ; `/cadavre` ; `/c/:token` et
`/pass/:payload` (exemptés du seuil : ils portent le leur) ;
`/ciel/:x/:y` ; `/impact` ; `/observatoire` (sans lien : appui long sur
le nœud d'origine) ; `/observatoire/eclats` ; `/frequencies`.

**24 RPC + 8 gardiens, 5 Edge.** Côté client :
`fetch_map_sector`, `launch_echo`, `rebound_echo`, `leave_trace`,
`report_echo`, `fetch_receptions`, `burn_reception`, `seed_constellation`,
`contribute_line`, `peek_previous_line`, `fetch_constellations`,
`fetch_invited_constellation`, `read_constellation`, `has_contributed`,
`reseed_salon_key`, `report_constellation`, `emit_frequency`,
`fetch_nearby_frequencies`, `forge_passage`, `claim_passage`,
`fetch_vestiges`, `consume_constellation`, `dissolve_body`,
`fetch_past_moons` (anon). Gardiens (`app_metadata.role`) : `admin_*`.
Edge : `consume-media` (la lecture passe par elle, jamais par
`consume_echo` en direct : elle joint le média et le supprime),
`door-preview`, `trace-guard` (Llama Guard, fail-open),
`sweep-media`, `vestige-sow`.

**Jamais de vue, jamais de table** : tout par RPC `SECURITY DEFINER`.
La vue `echoes_map` n'existe plus (retirée par `0004_sector_culling`).

**Le scellement (Ether Seal)** — AES-256-GCM, clé éphémère de 32 octets
par écho (par ligne, par phénix), nonce de 12 octets, tag de 16 ;
`payload = nonce ‖ chiffre ‖ tag`, base64 standard ; clé = base64 des
32 octets bruts ; pas d'AAD. Médias et portes : même clé, nonce autre.
Anciens échos `p_key = ''` : clair. **La Braise** : HKDF-SHA256 (sortie
32, info `kenos-braise-v1`, sans sel) puis le même format ; fragment en
base64url sans `=`. WebCrypto donne le même format, le tag en suffixe.

**L'état local — 12 clés** (`flutter_secure_storage`, sur le web :
localStorage chiffré par une clé AES rangée… dans le même localStorage) :
`kenos.onboarded`, `kenos.uid`, `kenos.sealed_echoes` (cap 50, sans
texte), `kenos.receptions` (démo), `kenos.user_stats` (9 champs),
`kenos.read_scars` (cap 80, 30 j), `kenos.aube_pact` (`pact-1`),
`kenos.salon_anchors` (token de salon en clair, 7 j),
`kenos.artifact_memory`, et trois voiles : `kenos.corpse_guide`,
`kenos.eye_guide`, `kenos.freq_guide`. Le shell lit
`kenos.install.dismissed.v2`, `kenos.install.entered.v1`.

**La voix** : anglais seulement sur le web quand la plateforme est
`en*`, et pendant le premier parcours ; 115 appels `KenosVoice.pick` en
9 fichiers. Jamais traduit : le contenu des utilisateurs, la feuille de réception
(forcée en français), le HUD, le ciel, les territoires, les salons.

**Les assets** : 4 polices (Playfair Display, italique, Space Mono),
`drone_loop.wav`, 4 cloches, `vestiges.json` (12 éclats), un shader de
dissolution. Timbres : `kSkyLawStamp = 'V3.94'`,
`kAubePactVersion = 'pact-1'`.

**Les tests d'aujourd'hui** : pgTAP 325 invariants (13 fichiers) ;
Dart 78 fichiers, ~544 déclarations ; CI analyze + test, build web,
migrations + pgTAP ; smoke nocturne 05:30 UTC.

## 2. Architecture cible

```
client/
  index.html                 le shell : écran de marque, barre d'installation,
                             murmure de rafraîchissement (service worker)
  src/
    main.ts                  bootstrap : session, seuil, routeur
    sky/                     le ciel V4, porté du POC en TS
      laws.ts  tokens.ts  billboards.ts  bodies.ts  blackhole.ts
      nebula.ts  post.ts  rig.ts  input.ts  tilt.ts
    app/                     routeur hash, seuil, Aube et pacte, HUD, portes
    ether/                   Echo, scellement (WebCrypto), dépôts Supabase
    state/                   les 12 clés : lecture de l'ancien format, écriture du neuf
    voice/                   une table pick(fr, en) — et rien d'autre
    guards/                  PII, soin, porte (URL canonique), anonymat
    sheets/                  révélation, destin, trace, réception, vestige,
                             constellation, salon, Braise, Observatoire
    audio/                   drone, cloches, ondes — synthétisés (zéro WAV)
  tests/                     vitest (lois, gardes, scellement) + Playwright (parcours)
```

- **Un seul cycle** : une boucle `requestAnimationFrame` porte le ciel,
  l'œil et le rituel (le Flutter faisait tourner un ticker à 12 ms par
  étoile).
- **Le DOM porte les feuilles**, le canvas porte le ciel : lecteurs
  d'écran, focus, clavier (ESPACE tient une étoile) — le Flutter canvas
  n'avait de sémantique que sur les portes.
- **Une table de voix unique** remplace 115 appels dispersés ; ce qui
  n'y est pas est français, par loi.
- **Le son est synthétisé** comme dans le POC : `drone_loop.wav` et les
  cloches ne partent plus dans le bundle.

## 3. Liste de parité

Statut : `—` à faire. Chaque ligne se ferme par un test nommé ou une
capture datée.

| Domaine | Source (Dart) | Ce que le port reprend | Statut |
|---|---|---|---|
| Seuil | `onboarding_screen.dart` | les trois règles (FR/EN), « POUR LIRE UN ÉCHO… », ENTRER / ENTER, `returnTo` | — |
| Aube et pacte | `awakening_sas.dart`, `user_stats_store.dart` | conditions d'ouverture, Braise, lignes ScrambleText, pacte des 5 paragraphes, `recordVisit`, `recordPact` | — |
| Œil et voyage | `travel_camera.dart`, `map_screen.dart` | zoom 0,9 – 8, plancher `aspect/1,6`, marge 0,7, murs, inertie 0,94/16 ms, pincement ancré, molette 1,0015, pli des portes, 4 doigts = télémétrie | — |
| Ciel : lois | `heavens.dart`, `kenos_system.dart`, `parallax_math.dart`, `void_territories.dart`, `deep_field.dart` | déjà prouvées (102 valeurs, 0 dérive) ; **le hash devient stable (D6)** | porté, à re-prouver |
| Ciel : rendu | `system_painter.dart`, `background_painters.dart`, `scar_field_painter.dart`, `accretion_painter.dart` | le ciel V4 du POC : mondes, gouffre, nébuleuse, bloom ; cicatrices et chutes en pixels | — |
| Étoiles et tenue | `mindful_hold_star.dart` | 3000 ms, battement 600 ms, drone 1 → 1,5, relâche à 42 px (28 sans boîte), ESPACE, champ de réception, « TROP LOIN. RAPPROCHE-TOI. » une fois | — |
| Lecture | `reveal_sheet.dart` | clarté 3 500 ms, compte armé à 700 ms, fenêtre 10 s, image voilée, extrait, « PARTI DE… », « DÉRIVÉ PENDANT… », « DESTRUCTION IMMINENTE », soin passif, signalement, porte culturelle | — |
| Destin et trace | `reveal_sheet.dart` | glissé > 90 px ou 650 px/s, phénix (momentum + 1, 20 s, 10 min), trace 140, gardes PII et soin, verdicts 1,7 / 1,4 / 1,6 s | — |
| Réception | `reception_controller.dart`, `reception_sheet.dart` | poll 30 s, feuille entièrement en français, distance parcourue (km·s, UA), brûler, « PLUS TARD » | — |
| Miroir | `mirror_screen.dart`, `seal_echo.dart`, `echo_excerpt.dart` | 280, trois intentions, image (78, 1600 px, 1 Mio), son (AAC, 20 s, 512 Kio), porte (parse souple, une seule pièce), rivage, garde PII, garde douce, cadence 20 s | — |
| Constellations | `constellation_sheets.dart`, `constellation_repository.dart`, `corpse_screen.dart` | semis, lien de salon montré une fois, contribution (140, peek, refus `KENOS_*`), chanson (pad, 1 – 8 notes), lecture refermée, garder (7), signaler | — |
| Salons | `salon_claim_screen.dart`, `salon_anchor_store.dart` | 6 états, ancre ember, TTL 7 j, retrait de clé | — |
| Vestiges | `vestige.dart`, `vestige_library_sheet.dart`, `artifact_memory.dart` | rotation quotidienne (~2/3), panneau, « LE GARDER DANS MON CIEL », bibliothèque (appui long sur CARTE) | — |
| Symphonie | `frequencies_screen.dart`, `wave_controller.dart`, `spatial_wave_audio.dart` | la Symphonie V4 du POC : HRTF, l'oreille sous l'œil, quatre timbres, tenue, phrase, jonction, accord de l'éther, pupitre ; budget 10 voix, rayon 0,35, ≤ 24 ondes ; sur le réseau, `emit_frequency` et `fetch_nearby_frequencies` — le poll de 2 s et la limite à 3 ondes / 5 s sont levés en §9 | spécifiée et vérifiée dans le POC ; le réseau et la vague backend : phase 3, §9 |
| Impact et Braise | `impact_screen.dart`, `braise_*.dart` | 4 compteurs, friction 20 s, forge (ballot ≤ 8 ancres), lien `/#/pass/…`, QR ≤ 2 900, claim, extinction, « RESTER ENCORE » | — |
| Observatoire | `observatory_screen.dart`, `guardian_gate_sheet.dart`, `vestige_module_screen.dart` | seuil du gardien (second client), registre 90 j, signalements, CSV, semeur d'éclats | — |
| HUD et portes | `map_screen.dart`, `hud.dart` | ligne une et deux, SON / ONDES / IMPACT / CARTE (+ bibliothèque) / RECALIBRER, galet ÉCRIRE, deux portes, nœud d'origine (appui long), souffles, murmures de territoire et de molette | — |
| CARTE DU CIEL | `sky_map_sheet.dart` | hublot, schéma, 7 corps, légende, toucher = voyage | — |
| Voile portrait, thème | `portrait_guard.dart`, `dark_theme.dart` | « KENOS SE VIT DEBOUT. » sous 480 px de haut en paysage ; couleurs, polices, tracking | — |
| Réduire les animations | `motion_preferences.dart` | tout ce qui s'arrête, ralentit, reste (inventaire ciel §4) ; le ciel gelé (prouvé) | — |
| Coquille du shell | `web/index.html`, `shell_word_web.dart` | écran de marque, barre d'installation, « L'ÉTHER S'EST RAFRAÎCHI. », événements `kenos-accord-waiting` / `kenos-entered` | — |

## 4. Dérives à trancher — le port ne les copie pas

« Fidèle » ne veut pas dire « bug pour bug ». Chaque ligne : le
comportement réel, l'intention documentée, la recommandation. Les
marquées **H** attendent le mot d'Hugo ; les autres suivent la
recommandation sauf refus.

| # | Dérive | Recommandation |
|---|---|---|
| 1 | **Les orbites dépendent de l'appareil.** `KenosSystem` dérive orientation, excentricité, phase de `echo.id.hashCode` — que le dépôt lui-même dit « process-seeded, must never shape the sky ». Planètes, lunes et vestiges seuls sont déterministes. Et le compagnon de lune naît auprès d'une lune (`createdAt >> 3`) et en orbite une autre (`id.hashCode >> 7`). | Hash stable FNV-1a (D6), une seule loi de lune. Coût : à la bascule, chaque étoile change de place une fois. **H** |
| 2 | **Comètes et lignage invisibles en réel.** `fetch_map_sector` renvoie `momentum` et `parent_id` ; `Echo.fromJson` ne les lit jamais. Les queues de comète n'existent qu'en démo. | Le port les lit. **H** (changera le ciel réel : des comètes apparaîtront) |
| 3 | **Les échos scellés disparaissent de la carte** au bout de ~5 min et d'un geste (`refreshViewport` retire tout `isMine` absent de l'éther, qui n'y renvoie jamais les siens). À vérifier à l'exécution. | Le port garde les siens visibles — l'Aube dit « Tes N échos dérivent encore ». |
| 4 | **Le rivage (`origin`) n'atteint jamais le lecteur** sur la voie scellée (`bundle.origin` lu sur la branche héritage seulement). | Le port le lit. |
| 5 | **`KENOS_DAILY_QUOTA`, `KENOS_REBOUND_DENIED`, `KENOS_STILL_OPEN`, `KENOS_FORBIDDEN`** tombent dans « L'ÉTHER EST INJOIGNABLE. » | Une voix par code, table unique. |
| 6 | **La mémoire d'artefacts survit à « ÉTEINDRE CE CORPS »** (`eraseAll` oublie `kenos.artifact_memory`), alors que CLAUDE.md promet que tout s'efface. | **H** : oubli, ou intention assumée (les artefacts sont publics, pas des confidences) ? |
| 7 | **Trois domaines de coordonnées** : serveur `[-0,6, 1,6]`, naissance `[-0,55, 1,55]`, dépôt Supabase re-serre à `[0, 1]` ; `rebound_echo` et `emit_frequency` refusent au-delà. « PARTAGER CE LIEU » est cassé pour Polaris, souvent pour Vénus et les errants (`SkyLink.parse` rejette hors du carré). Les anneaux semés hors du carré sont invisibles. | Client : accepte `[-0,6, 1,6]`, liens compris. Le SQL (rebound, ondes, boîte des anneaux) : vague backend séparée (D4). |
| 8 | **Cicatrices mal projetées sur écran non carré** (`size.width/height` contre une caméra à échelle uniforme). | Échelle uniforme. |
| 9 | **La CARTE DU CIEL dessine les errants à 0,55** alors qu'ils volent à 0,98. | Corrigé. |
| 10 | **Capteurs sur le web** : sans Generic Sensor API, le repli sinusoïdal ne s'arme pas — ciel sans oscillation possible sur Safari / Firefox (à vérifier). | Oscillation maison par défaut (le POC), capteur en bonus. |
| 11 | **`media_kind` n'est plus renvoyé** par la carte ; `Echo.fromJson` lit une colonne absente. | Hors du modèle. |
| 12 | **Le CSV du registre omet** `vestiges_published`, `braises_passed` ; `salons_open` parsé, jamais affiché. | Corrigé. |
| 13 | **Voix anglaise partielle** : HUD, souffles, territoires, guide des anneaux, plaques, CARTE, vestiges, réception, « DESTRUCTION IMMINENTE », « SIGNAL BROUILLÉ… » restent en français, même en anglais. | Tout ce qui est voisé passe par la table ; la liste « jamais traduit » reste (loi AGENTS.md). **H** pour la liste exacte. |

Hors du client, notés pour les vagues backend : le pli
« lecteurs actifs » perdu de `kenos_purge` ; `vestige-sow` appelle
l'IA avant la porte SQL ; `kenos-artifact` ne vit que dans un snippet ;
`sweep-media` sans cron.

## 5. Sécurité — durcir en portant

Les invariants à porter tels quels : lecture unique atomique (`FOR
UPDATE SKIP LOCKED`, jamais ses propres échos) ; `encrypted_text` et
`key_seal` ne fuient pas avant consommation ; la clé transite une fois ;
un scellé qui ne s'ouvre pas est un écho mort, jamais une erreur ; URL
de porte toujours reconstruite ; ROSE réservé à la destruction ; PII et
soin avertissent, ne bloquent jamais ; soin 100 % local ; contenu
jamais traduit.

Ce que le port ajoute :

1. **Une frontière à réécrire d'abord.** Cinq fichiers de règles du
   dépôt disent « Flutter/Dart only » (`.clinerules`,
   `.cursorrules`, `.windsurfrules`, `.repomix/instructions.md`,
   `.github/copilot-instructions.md`). Ils sont **générés** : la source
   de vérité est la carte `FORBIDDEN` de
   `portfolio-os/scripts/sync-repomix-configs.sh` (ligne `["kenos"]`) et
   la fiche `portfolio-os/vault/fiches/kenos.md`. On corrige là, on
   relance le sync pour `kenos`, on commite les fichiers régénérés.
   Tant qu'ils disent cela, toute session d'agent refuse le chantier.
2. **CSP stricte** (`vercel.json`) : `self`, l'origine Supabase, rien
   d'autre ; `script-src` sans `unsafe-inline` (Vite hash ses modules) ;
   `object-src 'none'` ; `base-uri 'self'` ; `frame-ancestors 'none'` ;
   `Referrer-Policy: no-referrer`. Aucun script tiers. Sentry : optionnel,
   `sendDefaultPii: false`, miettes DOM filtrées (le texte d'une
   révélation ne part jamais en télémétrie).
3. **Le DOM est une surface nouvelle.** Tout contenu utilisateur —
   révélation, trace, ligne de poème, vestige, murmure — passe par
   `textContent`, jamais `innerHTML` ; un test statique le garantit
   (grep + lint `no-unsanitized`).
4. **Portes culturelles** : analyse stricte, reconstruction canonique,
   liste d'hôtes allowlistée, `window.open(…, 'noopener,noreferrer')`.
5. **Clés** : jamais sur disque ; la clé d'un écho vit le temps du
   scellement ; les jetons de session suivent `supabase-js` ; les
   clés locales restent sans texte (loi actuelle) — et le document ne
   dit plus « sécurisé » à leur sujet (localStorage chiffré n'est pas
   un trousseau : niveau équivalent, pas supérieur).
6. **La chaîne** : lockfile, `pnpm audit` et mimosa profond en CI avant
   chaque MEP ; budget de bundle (voir §6) ; smoke prod lit le bundle
   neuf.
7. **Mimosa** : son hook de commit signale un scan incomplet
   (`library_source`, `callgraph` partiels) — un audit profond du
   dossier `client/` se lance avant chaque MEP, et on ne dit jamais
   « le projet est sûr ».

## 6. Optimisations — ce que le port gagne

- **Bundle** : `main.dart.js` et le runtime Flutter (plusieurs Mo)
   contre un bundle escompté < 350 Ko gz au chargement (three
   ~170 Ko gz, le reste en morceaux par route). Budget posé en CI.
- **Rendu** : un appel de dessin par nuage (billboards instanciés),
   37 appels au total ; 60 fps avec bloom sur le Mac à 1× et 2× ;
   bloom qui se retire seul sous 48 fps ; ratio de pixels plafonné à 2 ;
   nébuleuse à demi-résolution. Le POC le prouve ; le téléphone reste à
   mesurer (vrai appareil, pas l'émulation).
- **Une boucle** au lieu d'un ticker par étoile ; pas de widget
   pipeline ; zéro WAV (son synthétisé).
- **Accessibilité** : feuilles en DOM (lecteurs d'écran), focus géré,
   ESPACE, radiogroup des intentions, `prefers-reduced-motion` regardé
   en direct.
- **Voix** : une table, deux langues, zéro oubli (la dérive 13 ferme).
- **Correctifs emportés** : les dérives 3, 4, 5, 7 – 12 du §4.

## 7. Phasage — objectifs, portes, stop conditions

Chaque phase : objectif, périmètre, DoD, stop condition. WIP : une
phase à la fois ; rien en prod avant la phase 5.

**Phase 0 — La frontière et l'échafaudage.** Réécrire les six fichiers
de règles (« Flutter/Dart pour le backend et l'app legacy ; TypeScript
dans `client/` pour le client web V4 »), créer `client/` (Vite, TS
strict, pnpm, lockfile), CI (lint, typecheck, test, build), CSP dans
`vercel.json` d'un déploiement de *prévisualisation*. DoD : `pnpm build`
vert, budget tenu, mimosa profond sur `client/` rendu. Stop : un mot
d'Hugo sur D1/D2.

**Phase 1 — Le ciel et la boucle, sur l'éther réel.** Le ciel V4 en TS
avec le hash stable ; Seuil, Aube et pacte, HUD, portes, CARTE, voyage ;
Miroir texte, lancement, tenue, lecture, destin, trace, signal, Impact.
Session anonyme, `launch_echo`, `fetch_map_sector`, `consume-media`,
`rebound_echo`, `leave_trace`, `fetch_receptions`, `burn_reception`.
**Parité croisée** : un écho lancé depuis le V4 est lu par le Flutter
de prod, et l'inverse, sur une stack Supabase locale montée depuis les
migrations. DoD : la liste §3 fermée pour ces lignes, tests nommés,
captures datées. Stop : la parité croisée rouge deux fois de suite.

**Phase 2 — Médias, portes, gardes.** Image (canvas de
redimensionnement), son (`MediaRecorder`, webm/opus reconnu par magic
bytes), scellement des média, porte culturelle, garde PII, garde douce,
signalement, aperçu Spotify, rivage. DoD : un écho image et un écho
son lancés du V4 se lisent dans le Flutter.

**Phase 3 — La culture.** Constellations, salons, vestiges et
bibliothèque, Symphonie V4 sur le réseau (spatialisée ; jonction, tenue
et phrase selon §9), Braise (forge, claim, extinction, QR),
Observatoire. DoD : idem, ligne par ligne.

**Phase 4 — La porte de parité.** La liste §3 fermée en entier ; le
smoke prod, `check-schema-drift` et le `Makefile` lisent le client
neuf ; lecture de l'ancien format local prouvée sur un profil Chrome
qui a servi le Flutter ; budget de bundle ; audit mimosa profond ;
son et haptique sur un vrai téléphone (Android, S25). Stop : trois
défauts bloquants ou plus → retour à la phase qui les porte.

**Phase 5 — La bascule.** `make deploy-web` construit le V4 et pose
sur Vercel ; le Flutter reste déployable à l'identique pendant sept
jours (les deux clients lisent le même backend) ; à sept jours sans
régression : l'arbre Flutter part en `archive/flutter-client-v3.94`
et quitte `main`. **Chaque geste de cette phase attend le oui d'Hugo**
(déploiement, puis suppression).

## 8. Ce qui attend un mot d'Hugo

1. **Pousser la branche `poc/sky3d`** (dépôt public) et ouvrir la PR du
   ciel V4 — rien n'est poussé à ce jour.
2. **D1 / D2** — TypeScript + Vite sans framework, dossier `client/`.
3. **Les dérives 1, 2, 6, 13** (§4) : hash stable, comètes en réel,
   mémoire d'artefacts à l'extinction, liste « jamais traduit ».
4. **Le déploiement de prévisualisation** de la phase 0.
5. **La Symphonie sur le réseau** (§9) : poll ou temps réel ; et le go
   à la vague backend qui porte jonction, tenue et phrase — sans elle,
   le port livre la Symphonie V4 **sans** ces trois gestes entre
   voyageurs (ils restent jouables en solo, la chorale en moins).

## 9. Roadmap+ — la Symphonie sur le réseau

Ce que le POC joue en solo, avec sa chorale de fantômes, demande trois
choses au backend (`supabase/migrations/0005_frequencies.sql`, lu le
29/12) pour devenir vrai entre voyageurs. Rien n'est exécuté : D4 tiens,
c'est une vague séparée, avec ses pgTAP.

**Ce qui existe.** `kenos_frequencies` (auteur, `x` et `y` dans
`[0, 1]`, note 0 – 19, teinte 0 – 3) ; `emit_frequency` — authentifié,
**3 ondes au plus par 5 s** par émetteur (`KENOS_RATE_LIMIT`) ;
`fetch_nearby_frequencies` (rayon 0,35, 50 au plus, **jamais les siennes**) ;
purge au-delà de 60 s ; aucun Realtime — le Flutter interroge toutes
les 2 s. Un autre voyageur n'apprend jamais qui a joué.

**Ce qu'il manque.**

| Geste du POC | Ce que le réseau doit porter | Pourquoi |
|---|---|---|
| Tenir la note | `hold_ms` sur l'onde (0 – 9000), écrite au relâchement | L'autre entend une note tenue, pas une pluie de coups. |
| Glisser une phrase | `path` (jsonb : points et notes, 24 au plus) sur la même onde | 24 appels `.rpc` prendraient `KENOS_RATE_LIMIT` au troisième. |
| Rejoindre une onde | `parent_id` (uuid, nul par défaut), contrôlé par le serveur : l'onde rejointe existe, a moins de 14 s, et est à moins de 0,045 | Le fil de lumière entre deux ondes — et jamais un nom. |
| L'accord de l'éther | rien : il se calcule chez chacun, sur les ondes reçues | Trois ondes de deux mains en 5,2 s. |
| Vite | une décision : **poll** (2 s → 0,5 s, aucune surface nouvelle) ou **Realtime** (`postgres_changes` sur les inserts, il faut alors une politique SELECT — la table est RPC-only) | Une onde rejointe à 14 s, un accord à 5,2 s : à 2 s de poll, l'autre a souvent fini de sonner. |

**Dépendance.** La dérive 7 (trois domaines de coordonnées) : le POC
joue sur `[−0,2, 1,2]`, la table refuse hors de `[0, 1]`. Tant que la
vague SQL n'élargit pas la contrainte, le client resserre la Symphonie
au carré du dépôt — au nord (`y < 0`) et au sud (`y > 1`), le ciel est
alors muet.

**Gardes à garder en portant.** La limite par émetteur devient **une
onde par appel**, la phrase comprise ; un `path` est validé point par
point (bornes, 24 points, notes 0 – 19) ; `parent_id` n'expose jamais
`author_id` ; le client ne fait confiance ni au rayon ni à l'âge
d'une onde — le serveur les vérifie.
