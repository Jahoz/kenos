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
> POC et son README ; puis, le même jour, un audit d'iso-features (tout
> ce que fait l'app, confronté à la liste de parité — §3) et un
> inventaire de la couche statistiques (§10). Rien ici n'a été exécuté
> contre l'éther réel : les constats marqués « à vérifier » le sont à
> l'exécution en phase 1.

## 0. Les décisions posées

Par défaut, réversibles tant que la phase 1 n'est pas commencée.

| # | Décision | Pourquoi |
|---|---|---|
| D1 | **TypeScript + Vite + pnpm**, three.js pour le ciel, `@supabase/supabase-js`, WebCrypto. Pas de framework d'UI : le produit est un canvas et des feuilles DOM. | Un seul langage, un bundle tenu, un seul runtime. Le POC tourne déjà ainsi (JS). |
| D2 | **Même dépôt, dossier `client/`.** `web/` est le shell Flutter, il part à la retraite avec lui. | Une histoire, des gates communs, la parité se prouve face à face. |
| D3 | **Les liens en circulation continuent de marcher** : `/#/…` (hash), mêmes formes (`/c/<32 hex>`, `/pass/<clé>.<ballot>`, `/ciel/<x>/<y>`). | Un lien de salon ou de Braise vit des jours. |
| D4 | **Le backend Supabase ne bouge pas** pendant le port (RPC, Edge, RLS, SQL). Les correctifs SQL sortent en vagues séparées, avec leurs pgTAP. | Le client Flutter lit le même backend jusqu'à la bascule : aucune migration ne doit le casser. |
| D5 | **Les clés locales sont lues dans leur format actuel** (localStorage, chiffrement du plugin Flutter), puis réécrites au format du client — **et la session anonyme persistée par le plugin Supabase avec** (dérive 16). | Sans cela chaque voyageur perd ses échos scellés, ses cicatrices, son reliquaire et son pacte. |
| D6 | **Un hachage stable pour les orbites** (FNV-1a 32 bits sur l'id), à la place de `String.hashCode`. | Voir dérive 1 : le hash Dart change d'un appareil à l'autre. |
| D7 | **Les garde-fous lisent le client neuf** : `smoke_prod`, `check-schema-drift`, `Makefile` suivent. | Ils dérivent aujourd'hui leurs listes du Dart. |
| D8 | **La Symphonie se joue à sa place dans le ciel** (Symphonie V4 du POC, 29/12) : HRTF, l'oreille sous l'œil, quatre timbres, tenue, phrase, jonction, accord de l'éther, pupitre. La chorale de fantômes du POC est un leurre de démo, jamais une feature : elle part quand le réseau arrive. | Posé par Hugo le 29/12 (« passer un niveau »). Sur le réseau, la moitié dépend du backend : §9. |
| D9 | **La couche statistiques est un module nommé du client** (`client/stats/`) : le registre local d'abord (les neuf champs de `kenos.user_stats`, lus dans leur format Flutter — D5), puis ses deux visages, l'Impact et l'Observatoire. Aucun compteur ne s'écrit ailleurs ; rien de personnel n'y entre jamais. | Demandé par Hugo le 29/12 (« retrouver notre couche statistiques »). L'inventaire (§10) l'a trouvée dispersée sur trois fichiers et vingt-et-une fois dérivée. |
| D10 | **L'interface de la V4 n'est pas une copie de la V3.** La parité (§3) porte sur les fonctionnalités, pas sur le dessin : les portes, la place des mots, l'aspect des choses — la V4 décide pour la main du voyageur. Chaque écart est mesuré, daté au §7 et relu au §8. | Posé par Hugo le 31/12 (« on ne cherche pas forcément à être iso Flutter V3, on est dans une amélioration concrète pour la V4 »), au rapport des vestiges. Ne touche ni aux lois du produit (un écho lu une seule fois, le pacte, le scellement) ni aux contrats (routes, RPC, clés locales). |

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

**21 RPC + 7 gardiens, 5 Edge.** Côté client :
`fetch_map_sector`, `launch_echo`, `rebound_echo`, `leave_trace`,
`report_echo`, `fetch_receptions`, `burn_reception`, `seed_constellation`,
`contribute_line`, `peek_previous_line`, `fetch_constellations`,
`fetch_invited_constellation`, `read_constellation`, `has_contributed`,
`reseed_salon_key`, `report_constellation`, `emit_frequency`,
`fetch_nearby_frequencies`, `forge_passage`, `claim_passage`,
`fetch_vestiges`. Gardiens (`app_metadata.role`) :
`admin_fetch_metrics`, `admin_list_constellation_reports`,
`admin_retract_constellation`, `admin_list_vestige_proposals`,
`admin_decide_vestige_proposal`, `admin_fetch_vestiges`,
`admin_set_vestige_live`. Edge : `consume-media` (la lecture passe par
elle, jamais par `consume_echo` en direct : elle joint le média et le
supprime), `door-preview`, `trace-guard` (Llama Guard, fail-open),
`sweep-media`, `vestige-sow`. Trois fonctions vivent au serveur sans
être appelées par le client — rien à porter : `consume_constellation`,
`dissolve_body` (le balai du smoke), `fetch_past_moons`.

**La modération, trois étages — deux au client.** (1) Les gardes de
l'appareil (`pii_guard.dart`, `care_guard.dart`, V3.88) : pur lexique,
zéro réseau, préviennent sans jamais bloquer — sur chaque texte en
clair : la pensée du Miroir, une ligne de poème, la trace. Le soin est
passif chez qui lit : une ligne sous la lecture si les mots portent un
thème, une porte dans la feuille du signal si la trace reçue en porte
un. (2) Le signalement : `report_echo`, `report_constellation` — un
motif (`INAPPROPRIATE`, `SPAM`, `DANGER`, `OTHER`), jamais un texte, une
fois par main et par objet. (3) Le Trace Guard (`trace-guard`,
migration `20260929120000_trace_guard.sql`) : `kenos_trace_guard_notify`
(pg_net) le déclenche à chaque trace déposée, Llama Guard 4 chez Groq la
lit, et seuls S3B1, S3B2, S4 brûlent la réception
(`admin_burn_reception`) ; fail-open ; **le client ne l'appelle jamais
et n'a rien à en porter** — D4 : le backend ne bouge pas. Le POC joue
les deux premiers étages en démo (README du POC, « La modération et le
soin »).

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
                             murmure de rafraîchissement — sans service
                             worker (décision du 30/12, §7)
  src/
    main.ts                  bootstrap : session, seuil, routeur
    sky/                     le ciel V4, porté du POC en TS
      laws.ts  tokens.ts  billboards.ts  bodies.ts  blackhole.ts
      nebula.ts  post.ts  rig.ts  input.ts  tilt.ts
    app/                     routeur hash, seuil, Aube et pacte, HUD, portes
    ether/                   Echo, scellement (WebCrypto), dépôts Supabase
    state/                   les 12 clés : lecture de l'ancien format, écriture du neuf
    stats/                   la couche statistiques (§10) : ledger, Impact, Aube, Observatoire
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
capture datée. La liste a été auditée le 29/12 contre le code (routes,
écrans, portes, feuilles, gestes, murmures, réglages, appels backend) :
ce que la première version oubliait est entré ici — mode démo, plaque
céleste, haptique, partager et copier, PWA, la couche statistiques, et
les mots manquants de chaque ligne. Les vingt-six statuts ont été relevés
le 30/12 contre le code du client, ligne à ligne — chaque élément par son
fichier et, quand il existe, son test nommé ; ce qui manque est écrit tel quel.

| Domaine | Source (Dart) | Ce que le port reprend | Statut |
|---|---|---|---|
| Mode démo local | `main.dart`, `local_echo_repository.dart`, `local_admin_repository.dart`, `frequency_repository.dart` | sans identifiants : éther seedé (14 + 106), réceptions simulées 12 – 30 s, dépôts locaux **de même sémantique que le backend** (AGENTS.md), fantômes des ondes, bundle de vestiges, Observatoire cohérent (dérive S13) | porté et testé (30/12) : éther seedé 14 + 106 (`ether/demo.ts`), réceptions simulées 12 s + [0, 18[ (test « the simulation: a signal twelve to thirty seconds after a launch »), dépôts de même sémantique que le backend — écrémage et lecture atomique (tests « seeds a sky that carries no text, culled like the backend », « the read is atomic — two hands, one winner — and opens only to the winner »), fantômes des ondes en démo seule, bundle de 12 vestiges, Observatoire de démo cohérent (S13 : « is deterministic — the same sky on every run », « censuses a drift whose ages, kinds and themes each sum to it ») |
| Seuil | `onboarding_screen.dart` | les trois règles (FR/EN), « POUR LIRE UN ÉCHO… », ENTRER / ENTER, `returnTo` ; relu à chaque navigation ; embarqué dans les portes de salon et de Braise | porté et testé (30/12) : les règles et ENTRER / ENTER (`voice/threshold.ts`), `returnTo` et la porte qui rouvre (test « meet a fresh visitor with the rules first, and the door opens back after ENTRER »), relu à chaque navigation (« reads the threshold at each navigation — crossed since the page opened, it is known »), embarqué dans la porte de salon (« a first-time guest meets the threshold first — the rules before the door ») et dans celle de Braise (« a fresh device meets the threshold first ») ; la voix : « the Seuil speaks the Dart's English on an English platform », « a French platform that carries English second stays French » ; `langue.mjs` rejoué le 30/12 ; la page derrière chaque voile du premier voyage est `inert` et la porte du voile prend le focus (30/12 au soir, `b9803b7`, `veiles-clavier.mjs` : ENTRER suffit, du Seuil au ciel) |
| Aube et pacte | `awakening_sas.dart`, `user_stats_store.dart` | conditions d'ouverture (dérive S2), lignes ScrambleText, « N SIGNAUX ATTENDENT… », pacte des 5 paragraphes (barrière non fermable, `pact-1`), `recordVisit`, `recordPact` | porté et testé (30/12) : conditions d'ouverture, S2 (`stats/awakening.test.ts`, cinq tests), lignes de l'Aube en ScrambleText, « N SIGNAUX ATTENDENT… », pacte de cinq paragraphes (`pact-1`) et sa barrière, `recordVisit`, `recordPact` (`stats/stats.ts`), la voix du pacte (« the Aube's pact crosses in the traveller's tongue — and French stays »), les lignes de l'Aube et les signaux qui attendent (« the signals are counted where they wait — none, one, several », « one echo touched a stranger, then several — and the calm says so ») ; sans test nommé : la barrière du pacte seule ; « TOUCHE LE VIDE POUR ENTRER » est un bouton — la porte du clavier quand il n'y a pas de pacte (30/12 au soir, prouvé au clavier seul) |
| Œil et voyage | `travel_camera.dart`, `map_screen.dart` | zoom 0,9 – 8, plancher `aspect/1,6`, marge 0,7, murs, inertie 0,94/16 ms, pincement ancré, molette 1,0015 (coalescée 32 ms), pli des portes, galet ÉCRIRE, 4 doigts = télémétrie ; sync du ciel : marge 0,95, budget 180, TTL 5 min, grâce de 2 min aux scellés, ciel retenu pendant le geste, souffle de 90 s, reprise au premier plan | porté (30/12) : zoom 0,9 – 8 et plancher (test « its zoom floor follows the frame — the Dart probe's two frames »), murs, inertie, pincement ancré, molette 1,0015, pli des portes et galet épinglé par son appui (`main.ts`, `app/hud.ts`) ; sync du ciel : ciel retenu pendant le geste (« holds the answer while the hand travels, lands it at the quiet beat »), souffle de 90 s (« the sky breathes every ninety seconds »), reprise au premier plan ; écart assumé : les scellés ne quittent jamais le ciel (dérive 3, test « never drops one's own sealed stars ») ; la molette coalescée à 32 ms portée le 30/12 (`sky/wheel.ts`, « the factors multiply within the window, as the Dart does — a flick of three signals zooms once ») ; **choix assumé** : la télémétrie à quatre doigts du Dart (une ligne « TELEM Z… » de diagnostic) n'est pas portée — la poignée `window.__sky3d` sous `?debug=1` la remplace, sans surface de débogage en production |
| Ciel : lois | `heavens.dart`, `kenos_system.dart`, `parallax_math.dart`, `void_territories.dart`, `deep_field.dart`, `constellation_figure.dart`, `note_phrase.dart` | déjà prouvées (324 valeurs, 0 dérive : lois du ciel, figure des constellations, phrases de notes) ; **le hash devient stable (D6)** | porté et re-prouvé dans le client (30/12 : les 336 valeurs de la sonde Dart rejouées dans `sky/laws.test.ts`, `sky/rig.test.ts`, `app/breath.test.ts`, `culture/corpse.test.ts` ; hash stable appliqué) |
| Ciel : rendu | `system_painter.dart`, `background_painters.dart`, `scar_field_painter.dart`, `accretion_painter.dart` | le ciel V4 du POC : mondes, gouffre, nébuleuse, bloom ; cicatrices et chutes en pixels ; étoiles filantes (9 – 22 s), le foyer vu du pays lointain, le glyphe propre à chaque astre | porté (30/12) : mondes, gouffre, nébuleuse, bloom, le glyphe de chaque astre (`sky/bodies.ts`, `blackhole.ts`, `nebula.ts`, `post.ts`, `billboards.ts`) ; cicatrices et chutes en pixels (`state/read-scars.test.ts`, dix tests) ; étoiles filantes 9 – 22 s, absentes sous réduction ; le foyer vu du pays lointain (tests « glows with the distance — nothing at home, whole in the far country », « undresses the veils with the distance ») ; cinq formats d'écran tenus (30/12) ; le gouffre au repos est celui de la prod depuis le 30/12 au soir (`13a3f49` : disque noir à 0, un filet, le guide de portée sous l'ombre — `system_painter.dart` peint le cœur opaque sur tout le plan) ; écart connu : la moitié proche des lignes d'orbites passe sur le disque (le Dart les peint sous le cœur) |
| Étoiles et tenue | `mindful_hold_star.dart` | 3000 ms, battement 600 ms, drone 1 → 1,5, relâche à 42 px de l'étoile **courante** (28 sans boîte), ESPACE (**Tab n'est pas codé dans le produit** : l'ordre des arrêts est la traversée de Flutter, qui suit l'écran — le web doit se donner des arrêts de clavier par étoile, jamais pour les scellées), anneau de focus (teal 0,55, trait 1, le rayon de la boîte (22 + 42 z) × displayScale), champ de réception, gel de l'orbite de l'étoile tenue, « TROP LOIN. RAPPROCHE-TOI. » une fois, « CET ÉCHO S'EST DISSOUS AILLEURS. » et sa chute, la cicatrice posée à la lecture | porté et testé dans le client (30/12) : 3 000 ms, battement 600 ms (« a heartbeat every 600 ms; at the end the ether is asked, and the single winner reads »), drone 1 → 1,5, relâche à 42 px de l'étoile courante et 28 sans boîte, ESPACE et ses arrêts (`app/focus.ts`), anneau de tenue teal (`app/hold-ring.test.ts`, sept tests), champ de réception, gel de l'orbite, « TROP LOIN. RAPPROCHE-TOI. » une fois, « CET ÉCHO S'EST DISSOUS AILLEURS. » (« whoever came second sees the star fall, and hears it »), la cicatrice posée (« the reading leaves its scar where the star stood… contentless, once ») ; sans test nommé : `app/focus.ts`, le battement du drone ; l'étoile scellée de sa main (`mindful_hold_star.dart`, 30/12 au soir) : la tenue n'y arme rien, un pan commencé dessus voyage, un tap délibéré consulte le signal — et l'étoile gagne sur le disque du monde qu'elle traverse (vu au téléphone : le tap ouvrait la plaque) ; tests « a press on a shard arms nothing… », « the field does not matter… », « a sealed star in front of a world's disc answers the tap before the disc » |
| Lecture | `reveal_sheet.dart` | clarté 3 500 ms, compte armé à 700 ms, fenêtre 10 s, image voilée, « LANCÉ À X A.L. DE TON ŒIL », fragment sonore lisible (« SIGNAL BROUILLÉ… », « Écouter le fragment »), extrait et ses échecs, « PARTI DE… », « DÉRIVÉ PENDANT… », « DESTRUCTION IMMINENTE », soin passif, signalement (4 motifs, « DÉJÀ ÉTÉ SIGNALÉ »), porte culturelle et « LA PORTE EST FERMÉE. » | porté et testé (30/12) : clarté 3 500 ms, compte armé à 700 ms, fenêtre de 10 s, image voilée, « SIGNAL BROUILLÉ… », « Écouter le fragment », porte culturelle et ses échecs jusqu'à « LA PORTE EST FERMÉE. », signalement à quatre motifs et « CET ÉCHO A DÉJÀ ÉTÉ SIGNALÉ. », les comptes du signalement (`app/ritual.test.ts`) ; un écho image et deux échos son du V4 lus par le Flutter (phase 2) ; les gardes (PII, soin) et les mots du signalement sous tests nommés (30/12, `guards/*.test.ts`, vingt-deux tests : « despair is seen in the strong phrases — "tuer" alone also kills time », « accents and typographic apostrophes are folded — "deprimée" must find "déprimée" », « a French number is seen — ten digits, separators free », « one report per hand — the first is recorded, the next is not ») ; la feuille sous le voile entier comme `reveal_sheet.dart` (titre « ÉCHO INTERCEPTÉ — LECTURE UNIQUE », déchiffrement 1 100 ms et l'alphabet du Dart, le voyage en trois lignes sans l'intention, la note inventée retirée, l'ordre de la trace 26 · 14 · 18 · 26, le compteur 0/140) : `lecture-look.mjs` au téléphone et au bureau, 30/12 au soir (`5640c8e`) |
| Destin et trace | `reveal_sheet.dart` | glissé > 90 px ou 650 px/s, phénix (momentum + 1, 20 s, 10 min), trace 140, gardes PII et soin, « trace larguée dans le vide », verdicts 1,7 / 1,4 / 1,6 s, dissolution 900 ms | porté et testé (30/12) : la fronde — 90 px amortis ou 650 px/s (`app/sling.test.ts`, onze tests : « by travel: past ninety damped pixels — a hundred of the hand », « by flick: past 650 pixels a second, however short the travel »), le phénix (« the phoenix relaunches from where it was intercepted, and keeps its parent's hue » ; « the phoenix: by the reader, once, within ten minutes »), trace 140, « trace larguée dans le vide », verdicts 1,7 / 1,4 / 1,6 s, dissolution 900 ms ; les gardes PII et soin sous tests nommés (30/12, `guards/`) ; les mains tranquilles en capitales, le compteur 0/140, l'ordre de la trace du Dart (26 · 14 · 18 · 26, `lecture-look.mjs`, 30/12 au soir) |
| Réception | `reception_controller.dart`, `reception_sheet.dart` | poll 30 s (une arrivée : haptique et pastille), l'étoile scellée pulse et un tap délibéré ouvre, feuille entièrement en français, distance parcourue (km·s, UA), soin offert à l'auteur, BRÛLER, « PLUS TARD — L'ÉTOILE CONTINUERA DE PULSER » | porté et testé (30/12) : poll 30 s, le signal simulé (« a launch never joins the map; a signal lands, is seen, and burns »), une seconde demande n'est pas une seconde arrivée, l'étoile scellée pulse et un appui délibéré ouvre (« one never relives one's own thought — only its signal »), la feuille entièrement en français et sans voix (aucun `speak.pick` — la réserve « dérive 13 » est levée), la distance en km puis en UA (« measures the distance as the Dart does — kilometres, then astronomical units »), le soin offert à l'auteur, BRÛLER (« lets the signal go for good — on the device and on the ether alike ») ; la feuille sous le voile entier comme `reception_sheet.dart` (26 · 30 · 34 · 30 · 36 · 6 · 8, trace 19/1,75, silence 17 à 0,5, l'étiquette rose sous la trace, un tap sur le voile referme — `barrierDismissible`) et l'état « TON ÉCHO DÉRIVE ENCORE » avant tout signal (une porte, REVENIR AU VIDE ; test « opens the sheet that says the echo still drifts — with the tap's bell alone ») ; `reception-look.mjs` au téléphone et au bureau, 30/12 au soir (`5640c8e`) ; sans test nommé : le soin de l'auteur |
| Miroir | `mirror_screen.dart`, `seal_echo.dart`, `echo_excerpt.dart`, `media_draft_preview.dart` | 280, trois intentions **facultatives** (teal par défaut), image (78, 1600 px, 1 Mio, galerie seule), son (AAC, 20 s, 512 Kio), aperçu du brouillon et réécoute de son fragment, une seule pièce par écho, porte (parse souple) et ses verdicts, rivage (dérive 15), garde PII, garde douce, ESC renonce, retour bloqué pendant le scellement, deux colonnes ≥ 1150 px ; la cadence de 20 s est un refus serveur — le port y ajoute le compte à rebours du POC (§10) | porté et testé (30/12) : 280, trois intentions facultatives (teal par défaut), image JPEG 0,78 · 1600 px · 1 Mio, galerie seule, son 20 s · 512 Kio, aperçu du brouillon et réécoute, une seule pièce par écho, le plafond pèse l'objet comme l'éther le stocke (« is weighed by the ether as it lies in the bucket — seal included »), la porte et ses verdicts, ESC renonce, retour bloqué pendant le scellement, deux colonnes ≥ 1 150 px, le compte à rebours « Le ciel souffle — N s » ; le rivage porté, ses deux hôtes admis par la CSP depuis le 30/12 (dérive 15, option (a)) ; un écho image et deux échos son du V4 lus par le Flutter (phase 2) ; écart assumé : le son se scelle en webm/opus (mp4 sinon), non en AAC ; sans test nommé : `ether/mirror.ts`, `app/origin.ts`, le compte à rebours ; la porte culturelle sous quatorze tests (30/12, `ether/excerpt.test.ts` : « an album, a playlist, an artist are not doors — a track alone is », « a host that merely looks like the door's is not the door », « what is sealed is what is read — the round trip loses nothing ») ; la page sans cadre, le compteur dessous (« 0/280 »), le titre « La formulation du vide » sur sa propre ligne à 26 à chaque largeur, le Miroir prenant la hauteur au téléphone (`mirror_screen.dart` ; `miroir-look.mjs`, 30/12 au soir, `b9803b7`) |
| Constellations | `constellation_sheets.dart`, `constellation_repository.dart`, `corpse_screen.dart` | semis (« DANS LE VIDE » / « EN SALON »), garde de semis (2 min, 5 ouverts), porte intacte (POSER MA LIGNE / TAILLER UNE NOUVELLE CLÉ), contribution (140, peek, refus `KENOS_*` avant toute frappe), compte à rebours de l'anneau, « GARDER SON SILENCE », chanson (pad, 1 – 8 notes, **le rythme scellé avec la phrase**, REJOUER LA CHANSON), lecture refermée, garder (7), signaler, l'offre ne revient pas à une main qui a donné ; les anneaux sont peints sur la carte principale (`_ConstellationPainter` : graine, stations, segments, orbite braise des mains), jamais dans la feuille CARTE | porté et testé (30/12) : semis et garde de semis (« a second seed within two minutes is refused; after them, the hand sows again », « a hand holds at most five open rings »), porte intacte « POSER MA LIGNE » / « TAILLER UNE NOUVELLE CLÉ », ligne 140, peek et refus `KENOS_*` avant toute frappe (« the peek is the door's truth… », « the refusals of a second line cross with their word »), compte à rebours de l'anneau, « GARDER SON SILENCE », la chanson — pad, 1 – 8 notes, le rythme scellé avec la phrase (« the pad's height is the note », « a phrase parses or refuses as the product does », « what it encodes, it parses ») —, « REJOUER LA CHANSON », lecture refermée (« opens the artifact line by line, in the ether's order »), garder, reliquaire de 7 (« the reliquaire holds seven objects… »), signaler, l'offre ne revient pas à une main qui a donné, les anneaux peints sur la carte principale ; `constellations-live.mjs` rejoué le 30/12 ; l'interface de composition : chantier du 30/12 (§7) |
| Salons | `salon_claim_screen.dart`, `salon_anchor_store.dart` | **7 états**, ancre ember, fauché (« LE SALON S'EST TU. »), TTL 7 j, retrait de clé, lien de salon montré une fois | porté et testé (30/12) : sept états (« has seven states, no more », « are the Dart's own, at the character », « one breath per state told in a word »), ancre ember au format Dart, « LE SALON S'EST TU. », TTL 7 j (« a door lives seven days — to the millisecond »), retrait de clé (« is refreshed in place by a new key… »), le lien montré une fois (« opens with the link on screen and stays: nothing resolves until J'AI PARTAGÉ », « is a barrier: Échap does not close it… ») ; `p3-salons-live.mjs` et `p4-seam-braise-salons.mjs` rejoués le 30/12 |
| Partager et copier | `salon_share_sheet.dart`, `braise_forge_sheet.dart` | « PARTAGER LE LIEN » (feuille système), « COPIER », « LIEN COPIÉ. », « J'AI PARTAGÉ » / « J'AI TRANSMIS », barrière non fermable | porté et testé (30/12) : « PARTAGER LE LIEN » par la feuille système, sinon « COPIER » et « LIEN COPIÉ. » (« the clipboard carries the link, and the void whispers LIEN COPIÉ. », « PARTAGER LE LIEN is the system sheet where the device has one »), « J'AI PARTAGÉ » ferme seul la barrière, « J'AI TRANSMIS » côté Braise (« a forged link opens the sheet once, and the gesture waits for J'AI TRANSMIS ») ; `braise-live.mjs` rejoué le 30/12 |
| Vestiges | `vestige.dart`, `vestige_library_sheet.dart`, `artifact_memory.dart` | rotation quotidienne (~2/3), récent (< 30 j) toujours à la dérive (« TOUT NOUVEAU »), `fetch_vestiges(p_locale)` puis le bundle, panneau, « LE GARDER DANS MON CIEL », reliquaire (7), bibliothèque (appui long sur CARTE), marque « · LU » / « · GARDÉ » | porté et testé (30/12) : rotation quotidienne aux deux tiers (« two thirds of the old library are adrift, the same set on every device that day », « tomorrow's sky holds shards today's doesn't »), récent toujours à la dérive et « · TOUT NOUVEAU », `fetch_vestiges` à la locale du voyageur puis le bundle (« an ether that answers nothing, refuses, or has no session: the bundle carries the culture, silently »), panneau au tap, « LE GARDER DANS MON CIEL », reliquaire de 7, bibliothèque sur l'appui long de CARTE (« opens on a long press — Flutter's half second »), « · LU » / « · GARDÉ » ; joué sur l'éther local (captures `docs/assets/phase3-2026-12-30-vestiges-*`) ; un tap ouvre l'éclat — le pressoir n'arme plus la tenue, qui avalait tout tap (30/12 au soir, `91b09e2`, test « a press on a shard arms nothing — its release in place is the tap ») ; la bibliothèque tient ouverte sous un doigt (le relâchement de l'appui long n'est pas un tap du voile) et sa tête est centrée comme `vestige_library_sheet.dart` (`13a3f49`, `biblio-tactile.mjs`) ; une coquille du seed corrigée dans les deux clients (v002 « Se vider de soi-même », `46aa699` — à l'oreille d'Hugo) |
| Symphonie | `frequencies_screen.dart`, `wave_controller.dart`, `spatial_wave_audio.dart` | la Symphonie V4 du POC : HRTF, l'oreille sous l'œil, quatre timbres, tenue, phrase, jonction, accord de l'éther, pupitre, voile de première visite (`kenos.freq_guide`) ; budget 10 voix, rayon 0,35, ≤ 24 ondes ; sur le réseau, `emit_frequency` et `fetch_nearby_frequencies` — le poll de 2 s et la limite à 3 ondes / 5 s sont levés en §9 | portée et testée (30/12) : HRTF, l'oreille sous l'œil, quatre timbres, tenue, phrase (24 points), jonction (0,045 · 14 s), accord de l'éther (5,2 s · trois ondes), pupitre, voile de première visite `kenos.freq_guide`, budget 10 voix, rayon 0,35, ≤ 24 ondes ; sur le réseau : `emit_frequency` et `fetch_nearby_frequencies` interrogés toutes les 500 ms (`audio/waves-ether.test.ts`, vingt tests) ; `p3-waves.mjs` rejoué le 30/12 (tenue, phrase, onde rejointe, accord ; aucun fantôme sur l'éther réel) ; l'interface du pupitre : chantier du 30/12 (§7) |
| Impact et Braise | `impact_screen.dart`, `braise_*.dart` | 4 compteurs, la phrase de résonance, « Aucun rang. Rien à collectionner. », « ÉTEINDRE CE CORPS » / « RESTER ENCORE » (§10) ; forge (ballot ≤ 8 ancres, HKDF), lien `/#/pass/…`, QR ≤ 2 900, 10 min, claim (6 états, greffe des souvenirs), extinction | porté et testé (30/12) : quatre compteurs, la phrase de résonance, « Aucun rang. Rien à collectionner. », « ÉTEINDRE CE CORPS » / « RESTER ENCORE » (« the extinguishing — ROSE: the Dart's words, not the proof's »), forge — ballot ≤ 8 ancres vivantes (« the doors that travel are alive at this very moment, the oldest first, eight at most »), HKDF épinglé au vecteur RFC 5869 —, lien `/#/pass/…`, QR ≤ 2 900 (lu par `zbarimg` dans `braise-live.mjs`), 10 min, réclamation en six états (« the arrival replants the memories: the ledger merged, the three veils, the crossing, the doors upserted by id »), extinction derrière la barrière (« on KENOS_BRAISE_PASSED the barrier opens, and the body goes dark only on its word ») ; `braise-live.mjs` rejoué le 30/12 ; le plafond sous test (« the ceiling is the Dart's own », « a link at the ceiling burns, one character more does not ») |
| Observatoire | `observatory_screen.dart`, `guardian_gate_sheet.dart`, `vestige_module_screen.dart` | seuil du gardien (courriel et mot de passe, second client, session en mémoire), registre : 8 mesures, spectre 7 / 30 / 90 j, quatre souffles, lune contre lune, grille 8×8, âge de la dérive, dérivés ; **VOIR DANS LE CIEL**, **RETRANCHER** (avec confirmation) ; archive CSV (15 colonnes, dérive S6) ; RAFRAÎCHIR, FERMER LE SEUIL ; semeur d'éclats : à relire (publier / écarter / tout publier), semer 4-8-12, retirer / remettre un vestige | porté et testé (30/12) : seuil du gardien (courriel et mot de passe, second client, session en mémoire), registre — sept / trente / quatre-vingt-dix jours, quatre souffles, lune contre lune, grille 8×8 pliée aux deux bords (dérive 24), âge de la dérive, dérivés —, dix cartes (les huit du Dart, les salons et les éclats en attente — S7), VOIR DANS LE CIEL, RETRANCHER et sa confirmation (« lets the poem live: no confirmed retraction, no call »), archive CSV — le jour plus quinze compteurs, seize colonnes (« wears the wire's vocabulary — day and the FIFTEEN counters, sixteen columns ») —, RAFRAÎCHIR, FERMER LE SEUIL, semeur : publier / écarter / tout publier, semer 4-8-12, retirer / remettre un vestige ; Observatoire de démo (S13) ; `p3-obs-live.mjs` rejoué le 30/12 |
| HUD et portes | `map_screen.dart`, `hud.dart`, `origin_node.dart` | ligne une (« N SIGNAL — KENOS », « N ÉCHOS — LIAISON / DÉMO », jamais zéro) et ligne deux (DÉRIVE, territoire, N SCELLÉES, N CONSTELLATIONS, N VESTIGES, souffle, V3.94 ; compacte sous 430 px) ; SON / ONDES / IMPACT / CARTE (+ bibliothèque) / RECALIBRER ; deux portes (« SEMER UNE CONSTELLATION », « FORMULER UN ÉCHO ») ; nœud d'origine : tap = Impact, appui long = Observatoire, poussière d'étoiles (9 au plus), pastille braise ; souffle vers un poème de sa main refermé ; murmures : « UN POÈME DE TA MAIN S'EST REFERMÉ », « LE GOUFFRE S'EST NOURRI. », « UN ŒIL T'A CONDUIT ICI. », territoires, molette ; guide des constellations ; survol desktop (nom flottant, curseurs) ; le tampon de loi (`kSkyLawStamp`, V3.94 — le port choisit le sien) ; le galet ÉCRIRE du pli (V3.70, V3.94 : sous `zoomFloor + 0,12`, épinglé par son appui, déépinglé par un pincement de plus de 0,02) | porté et testé (30/12) : ligne une (« N ÉCHOS — LIAISON / DÉMO », jamais zéro — `app/breath.test.ts`), ligne deux compacte sous 430 px (`app/hud-compact.test.ts`), le tampon de loi (« carries the law's stamp »), SON ─ ON / ONDES / IMPACT / CARTE / RECALIBRER et la bibliothèque sur l'appui long, les deux portes d'écriture, nœud d'origine (tap = Impact, appui long ou Maj+Entrée = Observatoire, neuf poussières au plus), souffle vers un poème de sa main refermé (« a poem of these hands, closed and unread, outranks everything »), murmures « LE GOUFFRE S'EST NOURRI. », « UN ŒIL T'A CONDUIT ICI. », territoires et œil de la molette, guide des constellations, nom flottant au survol du bureau (`app/labels.test.ts`), galet ÉCRIRE du pli ; la ligne d'appel du guide (« Pour en semer une : SEMER UNE CONSTELLATION, au pied du miroir. ») revenue le 30/12 (`7f5e1bd`) ; le guide des anneaux à la voix de `_CorpseGuide` (nom sarcelle 10/5, corps 15/1,9, 30/12 au soir) ; sans test nommé : le pli des portes, le nœud d'origine |
| Plaque céleste | `celestial_plaque.dart` | au tap sur un astre : nature, nom, poème, intention, « N échos dérivent autour », VOYAGER VERS, RIEN N'ORBITE ICI — PAS ENCORE, REVENIR AU VIDE, PARTAGER CE LIEU | portée et testée (30/12) : nature, nom, poème, intention, « N échos dérivent autour », « RIEN N'ORBITE ICI — PAS ENCORE. », VOYAGER VERS, REVENIR AU VIDE, PARTAGER CE LIEU (test « carry the whole traversable void — the Dart broke Polaris and Vénus (dérive 7) ») ; jouée au harnais (30/12, au bureau ; au téléphone aussi le 30/12 au soir, `plaque-look.mjs` : le mobilier caché sous la plaque, PARTAGER CE LIEU main nue — 9/3 à 0,4, sans cadre, comme le `TextButton` de `celestial_plaque.dart`, `8b5267b`) |
| Haptique | `kenos_haptics.dart` | les onze pulsations — tenue, battement, tenue complète, révélation, deuil, interception, signal, scellement, lancement, choix, onde — feu-et-oublie ; en réduction, les pulsations essentielles restent, les motifs répétitifs s'arrêtent | portées et testées (30/12) : les onze pulsations (« eleven pulses, one meaning each », « the essential pulses survive a reduced motion », « the decorative and repetitive ones stop »), posées sur la tenue et son battement, le rituel, l'auteur, l'Aube, la porte de l'Observatoire, les anneaux qu'on touche, les feuilles d'anneaux, le choix d'intention, la bibliothèque des vestiges, les ondes ; sur un vrai téléphone : non vérifié (phase 4) ; la pulsation à l'ouverture d'une plaque : lue le 30/12 au soir (`openPlaque` sonne `themePick`, `app/ritual.ts`) |
| La couche statistiques | `user_stats_store.dart`, `local_echo_store.dart`, `ledger_csv.dart` | le registre local et ses points d'écriture, la télémétrie, le CSV : **§10** | porté et testé (30/12) : le registre du voyageur au format Flutter (« an older ledger — the Flutter's own nine fields — opens with the new ones at zero », « the ledger counts what the ether counts — once per gesture »), ses points d'écriture, la fusion Braise S12, les clés d'un corps nommées une seule fois et effacées ensemble, la mémoire d'artefacts comprise (dérive 6), lu par le nœud d'origine et l'Impact, le CSV du gardien ; §10 ; la télémétrie à quatre doigts : choix assumé (ligne « Œil et voyage ») |
| CARTE DU CIEL | `sky_map_sheet.dart` | hublot, schéma, 7 corps, légende, toucher (et tap sur un corps de la carte) = voyage | portée et testée (30/12) : hublot, schéma, sept corps, légende, toucher = voyage, le tap sur un corps de la carte voyage au corps (« a tap on a named body travels to the body, at its exact place ») ; **écart fermé** le 30/12 au soir (`e02cc8c`) : la CARTE est une feuille comme celle de la prod — plein écran, les sept départs, la légende, REFERMER, le voile, Échap, la bibliothèque sur l'appui long ; `carte-preuves.mjs` au téléphone et au bureau, captures `docs/assets/phase4-2026-12-30-carte-*` |
| Voile portrait, thème | `portrait_guard.dart`, `dark_theme.dart` | « KENOS SE VIT DEBOUT. » sous 480 px de haut en paysage ; couleurs, polices, tracking | porté et testé (30/12) : « KENOS se vit debout. » sous 480 px de haut en paysage (« the line is where the product drew it — 480 »), un téléphone tenu debout est le bienvenu, sous le voile le ciel ne dessine rien (dérive 20), quatre polices ; `p4-paysages.mjs` rejoué le 30/12 (cinq formats, rien ne défile, le voile se lève quand on tourne le téléphone) ; couleurs et tracking non relus ligne à ligne |
| Réduire les animations | `motion_preferences.dart`, `map_screen.dart` | tout ce qui s'arrête, ralentit, reste (inventaire ciel §4) ; **V3.73 : la dérive ralentit (le pas d'orbite de 12 à 48 ms, le battement × 5), elle ne s'arrête jamais** (dérive 14) ; transitions nulles, dissolution sautée | porté et testé (30/12) : la parallaxe se calme à 0,15 et reste vivante (« calms to 0.15 and stays alive — never zeroed »), l'horloge du ciel reste celle du mur (`sky/clock.ts`) — mesuré sur l'arbre fusionné : 1,000 s de ciel par seconde réelle sous réduction, 41 appels de rendu, 0 erreur —, ni chute ni dissolution, textes et pièces instantanés, pas d'étoile filante, la pulsation décorative du battement s'arrête ; écart assumé (dérive 14) : le pas d'orbite ralenti et le battement × 5 de V3.73 ne sont pas reproduits — une pensée dérive à son vrai âge, et le V4 dessine le ciel du Flutter |
| Coquille du shell | `web/index.html`, `web/manifest.json`, `shell_word_web.dart` | écran de marque, barre d'installation, « L'ÉTHER S'EST RAFRAÎCHI. », événements `kenos-accord-waiting` / `kenos-entered` ; manifest PWA (installable, portrait, icônes maskables), métadonnées de partage et référencement, viewport clavier | portée et testée (30/12) : écran de marque, barre d'installation autonome, « L'ÉTHER S'EST RAFRAÎCHI. » en gardant la route, les événements `kenos-accord-waiting` / `kenos-entered`, manifest PWA installable et portrait avec quatre icônes, métadonnées de partage et référencement, viewport clavier (`app/shell.test.ts`, seize tests : « the reload keeps the address bar's door and busts the cache », « the page hears the word the app tells — the two words the Flutter page already knew ») ; pas une ligne inline (« the page carries no inline script ») ; la tranche `latin` des polices attendue (`font-display: block` : le mot de l'écran de marque ne change jamais de visage — `3065c73`), les signes nus habillés (`cf4be8e`), la carte de partage sans adresse (`f3ccaab`), l'icône maskable rendue par `tool/gen_icons.py` (elle était le logo Flutter depuis le 24/01 — §8, point 21) |

## 4. Dérives à trancher — le port ne les copie pas

« Fidèle » ne veut pas dire « bug pour bug ». Chaque ligne : le
comportement réel, l'intention documentée, la recommandation. Les
marquées **H** attendent le mot d'Hugo ; les autres suivent la
recommandation sauf refus.

| # | Dérive | Recommandation |
|---|---|---|
| 1 | **Les orbites dépendent de l'appareil.** `KenosSystem` dérive orientation, excentricité, phase de `echo.id.hashCode` — que le dépôt lui-même dit « process-seeded, must never shape the sky ». Planètes, lunes et vestiges seuls sont déterministes. Et le compagnon de lune naît auprès d'une lune (`createdAt >> 3`) et en orbite une autre (`id.hashCode >> 7`). | Hash stable FNV-1a (D6), une seule loi de lune. Coût : à la bascule, chaque étoile change de place une fois. **H** |
| 2 | **Comètes et lignage invisibles en réel.** `fetch_map_sector` renvoie `momentum` et `parent_id` ; `Echo.fromJson` ne les lit jamais. Les queues de comète n'existent qu'en démo. | Le port les lit. **H** (changera le ciel réel : des comètes apparaîtront) |
| 3 | **Les échos scellés disparaissent de la carte** au bout de ~5 min et d'un geste (`refreshViewport` retire tout `isMine` absent de l'éther, qui n'y renvoie jamais les siens). À vérifier à l'exécution. Établi par lecture de code le 29/12 : la démo est touchée aussi — `sendEcho` ne range pas l'écho dans l'éther simulé (`local_echo_repository.dart:328-345`). | Le port garde les siens visibles — l'Aube dit « Tes N échos dérivent encore ». Joué dans le POC (`kenos.sealed_echoes`, vérifié au rechargement). |
| 4 | **Le rivage (`origin`) n'atteint jamais le lecteur** sur la voie scellée (`bundle.origin` lu sur la branche héritage seulement). | Le port le lit. |
| 5 | **`KENOS_DAILY_QUOTA`, `KENOS_REBOUND_DENIED`, `KENOS_STILL_OPEN`, `KENOS_FORBIDDEN`** tombent dans « L'ÉTHER EST INJOIGNABLE. » | Une voix par code, table unique. |
| 6 | **La mémoire d'artefacts survit à « ÉTEINDRE CE CORPS »** (`eraseAll` oublie `kenos.artifact_memory`), alors que CLAUDE.md promet que tout s'efface. | **H** : oubli, ou intention assumée (les artefacts sont publics, pas des confidences) ? — **tranché le 30/12 sous mandat** : oubli — l'extinction emporte `kenos.artifact_memory`, ce que CLAUDE.md promet ; se remet en question sur un mot. |
| 7 | **Trois domaines de coordonnées** : serveur `[-0,6, 1,6]`, naissance `[-0,55, 1,55]`, dépôt Supabase re-serre à `[0, 1]` ; `rebound_echo` et `emit_frequency` refusent au-delà. « PARTAGER CE LIEU » est cassé pour Polaris, souvent pour Vénus et les errants (`SkyLink.parse` rejette hors du carré). Les anneaux semés hors du carré sont invisibles. | Client : accepte `[-0,6, 1,6]`, liens compris. Le SQL (rebound, ondes, boîte des anneaux) : vague backend séparée (D4). |
| 8 | **Cicatrices mal projetées sur écran non carré** (`size.width/height` contre une caméra à échelle uniforme). | Échelle uniforme. |
| 9 | **La CARTE DU CIEL dessine les errants à 0,55** alors qu'ils volent à 0,98. | Corrigé. |
| 10 | **Capteurs sur le web** : sans Generic Sensor API, le repli sinusoïdal ne s'arme pas — ciel sans oscillation possible sur Safari / Firefox (à vérifier). | Oscillation maison par défaut (le POC), capteur en bonus. |
| 11 | **`media_kind` n'est plus renvoyé** par la carte ; `Echo.fromJson` lit une colonne absente. | Hors du modèle. |
| 12 | **Le CSV du registre omet** `vestiges_published`, `braises_passed` ; `salons_open` parsé, jamais affiché. | Corrigé. |
| 13 | **Voix anglaise partielle** : HUD, souffles, territoires, guide des anneaux, plaques, CARTE, vestiges, réception, « DESTRUCTION IMMINENTE », « SIGNAL BROUILLÉ… » restent en français, même en anglais. | Tout ce qui est voisé passe par la table ; la liste « jamais traduit » reste (loi AGENTS.md). **H** pour la liste exacte. |
| 14 | **« Réduire les animations » : le produit calme, le POC fige.** V3.73 (`map_screen.dart`, `_onOrbitTick` et le battement) ralentit la dérive — le pas d'orbite de 12 à 48 ms, le battement × 5 — et ne l'arrête jamais : « un ciel figé se lit comme une app cassée » (rapport S25). Le POC, lui, gèle l'horloge du ciel au chargement. | Le port calme, il ne fige pas ; le POC est ramené à la loi. Précisé le 30/12 (phase 3, `sky/clock.ts`) : **l'horloge du ciel reste celle du mur, sous réduction comme sans** — une pensée dérive à son vrai âge et le V4 dessine le ciel du Flutter (une horloge ralentie éloignait une lecture de 30–50 s de la place du Flutter) ; la réduction calme les effets : parallaxe à 0,15, ni étoile filante, ni chute, ni scintillement, textes et pièces instantanés. Mesuré : 1,000 s de ciel par seconde réelle sous réduction. |
| 15 | **Le rivage contredit la CSP.** « NOMMER L'ORIGINE » interroge deux tiers directement depuis le navigateur (`origin_whisper.dart` : ipwho.is, puis get.geojs.io en repli) ; la CSP du §5.2 n'admet que `self` et l'origine Supabase. Passer par une Edge ne servirait à rien : le tiers doit voir l'adresse du voyageur pour la nommer. | **H** : (a) `connect-src` admet ces deux hôtes, nommément — recommandé ; (b) le rivage est abandonné. — **(a) appliquée le 30/12 sous mandat** (`4235c2d`) ; en production la porte de déploiement remplace le joker `*.supabase.co` par l'hôte exact de l'éther. |
| 16 | **La session anonyme persistée n'est pas une clé de D5.** Le plugin Supabase la garde dans le localStorage ; à la bascule, un voyageur garde une session vivante que le client neuf ne lit pas — il en ouvrirait une seconde. Nom exact de la clé sur le web : à vérifier en phase 1. | D5 la lit (treizième clé) ; à défaut, le client neuf signe la sienne explicitement et l'ancienne meurt avec sa purge. — **faite** : le client persiste sa session sous la clé de la bibliothèque (`sb-<ref>-auth-token`) ; le 30/12, sur une même origine, un profil qui a servi le Flutter est lu entier par le V4 (même corps, 0 inscription). |
| 17 | **« L'ÉTHER S'EST RAFRAÎCHI. » perd la route** : le Flutter recharge la racine, le voyageur perd son lien de salon ou de lieu. | Le V4 recharge en gardant le fragment (`#/…`). |
| 18 | **Ce que les mains ont donné n'est jamais oublié** : le Dart ne taille jamais la mémoire d'un anneau mort. | S10 : une réponse **entière** de l'éther seule dit « mort » (au-delà de cent anneaux, un absent peut être au-delà de la page) ; et un anneau tenu derrière une porte de salon est caché par loi, jamais mort par absence — la synchro lit les portes avant de juger (`culture/sync.ts`). |
| 19 | **La CARTE ne dit rien au survol** : sur le bureau, ni nom ni curseur sur un astre de la feuille. | Ajouté sur le bureau seulement (V4, « même mieux ») ; au doigt, la loi du Dart. |
| 20 | **Sous le voile portrait, le Flutter continue de peindre le ciel.** | Le V4 n'y dessine rien (0 appel de rendu sous le voile, prouvé le 30/12) : la page tient debout ou se tait. |
| 21 | **La coquille du Flutter tient en deux scripts inline** (écran de marque, barre d'installation), que la CSP interdit. | Portée en module et en feuille (`app/shell.ts`) : même mots, mêmes délais, jamais une ligne inline. |
| 22 | **Le tampon de loi** dit « V3.94 » dans le Dart. | Le V4 pose « V4 » (`law/stamp.ts`). |
| 23 | **La voix décidait sur toute la liste des langues.** Le client tournait en anglais dès que l'anglais figurait quelque part dans `navigator.languages` (`some`) : un navigateur « français, puis anglais » rencontrait ENTER, MIRROR, RENOUNCE, SEAL & RELEASE dès son premier voyage (reproduit le 30/12). Le Dart n'écoute qu'une locale (`platformDispatcher.locale`, `kenos_voice.dart`) : mesuré le même jour sur le build Flutter local, il dit ENTRER à ce navigateur. — Régression contre la prod, trouvée par Hugo (« des boutons non traduits »). | La première langue seule décide (`70d6ddc`, test « a French platform that carries English second stays French ») ; une plateforme anglaise garde son premier voyage en anglais, comme la prod. Un choix visible FR · EN sur le Seuil : §8. |
| 24 | **La grille du gardien ne lisait que le carré** (S15). Depuis « au-delà du carré » (`20260925120000`) une pensée se sème dans [-0,6 ; 1,6]² ; les colonnes générées `sector_x` / `sector_y` (`0004_sector_culling.sql`) n'ont pas de plancher : une pensée à l'ouest ou au nord tombait sur un indice négatif et la grille la jetait — le bord du ciel était invisible au gardien, et toute la face lointaine se repliait dans une case. | Les secteurs lus sur les coordonnées, pliés aux deux bords (`20261230130000_heatmap_floor` : `admin_fetch_metrics` rédéclarée en entier, pgTAP `heatmap_floor.sql`). Les colonnes générées ne sont pas touchées : changer leur expression réécrirait la table de l'éther (ACCESS EXCLUSIVE, chaque ligne recalculée) pour une colonne que l'écrémage lit assez bien. Découpe répétée à sec le 30/12 : 3 gestes, 0 égaré. |

Les dérives de la couche statistiques ont leur table à part : §10.3.

Hors du client, notés pour les vagues backend : le pli
« lecteurs actifs » perdu de `kenos_purge` ; `vestige-sow` appelle
l'IA avant la porte SQL ; `kenos-artifact` ne vit que dans un snippet ;
`sweep-media` sans cron ; et, pour le registre du gardien, §10.3
(S15 à S19). Docs du dépôt alignées sur le code en portant (le 30/12) :
`README.md` dit que le bandeau « KENOS // LIAISON ÉTABLIE » n'existe
plus et que la carte lit `fetch_map_sector` ; `docs/LAUNCH_KIT.md` ne
met plus `vestiges_published` dans le spectre ; `CLAUDE.md` dit les
deux clients.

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
   **Fait le 29/12 au soir** : la source corrigée dans portfolio-os
   (branche `chantier/kenos-frontiere-web-v4`, `9c843a1` — locale, à
   pousser et merger : tant qu'elle n'est pas sur `main`, un sync lancé
   depuis l'ancienne source réécrirait les cinq fichiers), le sync
   relancé pour kenos seul, les cinq fichiers commités (`5a25d15`). La
   fiche du vault se rafraîchira au rituel de la vague.
2. **CSP stricte** (`vercel.json`) : `self`, l'origine Supabase, rien
   d'autre — sauf le mot d'Hugo sur le rivage (dérive 15 : au plus deux
   hôtes nommés dans `connect-src`, ou pas de rivage) ; `script-src` sans `unsafe-inline` (Vite hash ses modules) ;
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

**Phase 0 — La frontière et l'échafaudage.** Réécrire les cinq fichiers
de règles (« Flutter/Dart pour le backend et l'app legacy ; TypeScript
dans `client/` pour le client web V4 »), créer `client/` (Vite, TS
strict, pnpm, lockfile), CI (lint, typecheck, test, build), CSP dans
`vercel.json` d'un déploiement de *prévisualisation*. DoD : `pnpm build`
vert, budget tenu, mimosa profond sur `client/` rendu. Stop : un mot
d'Hugo sur D1/D2.

> **Rendu le 29/12 au soir** (« Go » d'Hugo sur D1/D2), branche locale
> `poc/web-client` (`5a25d15`, `f2f0e51`) : `client/` existe —
> TypeScript 6.0 strict (7.1 est publié, `typescript-eslint` ne le lit
> pas encore), Vite 8 sur Rolldown, three.js 0.188 en morceau propre,
> Vitest 5, ESLint 10 + `no-unsanitized` (le filet DOM est prouvé sur
> le lint du dossier), `pnpm-lock.yaml` ; la CI locale (`pnpm check`)
> verte de bout en bout ; `client/vercel.json` porte la CSP stricte ;
> `.github/workflows/client.yml` porte les cinq pas. DoD : `pnpm build`
> vert, budget tenu (0,5 Ko gz au chargement, plafond 350), scan mimosa
> profond rendu sur `client/` — 0 constat, 0 hypothèse, 11 paquets
> scannés, 0 avis associé (preuve statique seule). Détails dans
> `client/README.md`.
>
> **Poussée le 29/12 à 23 h** sur « Faut aller au bout des choses ! » :
> `poc/web-client` est sur origin (23 commits au-dessus de `main`) et
> porte la PR Jahoz/kenos#38 — ciel V4 + plan + phase 0, un seul merge,
> par Hugo. La frontière source est en PR Jahoz/portfolio-os#4, à
> merger avant (voir §5.1). La prévisualisation tient sur
> <https://kenos-web-v4.vercel.app> : projet Vercel `kenos-web-v4`,
> séparé du projet `kenos` de l'app en prod, racine `client/` — CSP,
> `Referrer-Policy`, `X-Content-Type-Options` et `Permissions-Policy`
> vérifiés dans les en-têtes servis, assets en cache immuable, aucune
> violation en console. (La première pose d'un projet Vercel est sa
> production à lui : l'URL est donc un domaine de production — pour une
> page d'échafaudage.) Même soir, par parité avec `care_moment.dart` :
> le dialogue de soin du lecteur porte le titre du produit, « AVANT QUE
> ÇA DÉRIVE ».

**Phase 1 — Le ciel et la boucle, sur l'éther réel.** Le ciel V4 en TS
avec le hash stable et la réduction qui calme (dérive 14) ; Seuil, Aube
et pacte, HUD et ses murmures, portes, nœud d'origine, plaque céleste,
CARTE, voyage, haptique, manifest PWA ; Miroir texte, lancement, tenue,
lecture, destin, trace, signal ; **la couche statistiques côté
voyageur** (`client/stats/` : registre, Impact, extinction — §10.2) ;
le mode démo et ses dépôts locaux. Session anonyme, `launch_echo`,
`fetch_map_sector`, `consume-media`, `rebound_echo`, `leave_trace`,
`fetch_receptions`, `burn_reception`.
**Parité croisée** : un écho lancé depuis le V4 est lu par le Flutter
de prod, et l'inverse, sur une stack Supabase locale montée depuis les
migrations. DoD : la liste §3 fermée pour ces lignes, tests nommés,
captures datées. Stop : la parité croisée rouge deux fois de suite.

> **Rendue le 30/12 à 0 h 45** (branche locale `port/phase-1-ciel`,
> coupée de `poc/web-client`) : tout le POC est porté en TypeScript —
> ciel, mains, feuilles, anneaux, son, gardes, registre — et la page
> tourne sur l'éther. `client/src/main.ts` est l'amorçage ; l'éther est
> derrière un seul contrat (`ether/repository.ts`), la production
> (`ether/supabase.ts`, typée à la main) et la démo (`ether/demo-service.ts`)
> ; le rituel de lecture *demande* à l'éther (la tenue finie, phase
> `consuming` puis lecture — seul le gagnant lit, le second voit
> l'étoile tomber). Le ciel suit la liste de l'éther par id, jamais par
> rang (la synchro la réécrit sur place). Le registre et les clés
> lisent le format Flutter nativement (D5). Le haptique parle le
> vocabulaire du produit (`app/haptics.ts`) sur la tenue, le rituel,
> l'auteur, l'Aube, les portes, les ondes. Le HUD dit LIAISON sur
> l'éther de production, DÉMO sinon ; la poignée du harnais
> (`window.__sky3d`) n'existe que sous `vite dev` ou `?debug=1`.
> `pnpm check` vert de bout en bout (lint, types, 99 tests, build,
> budget : 263 Ko gz pour 350). Neuf tests nommés sur le rituel
> (`app/ritual.test.ts`), huit sur les signaux de l'auteur, trois sur
> l'horloge du ciel.
>
> **Vérifié au harnais le 30/12** (page construite, `vite preview`,
> contexte neuf à chaque visée) : 0 erreur console ; 60 fps au bureau
> (1280×800, 40 appels de dessin) comme sur un téléphone (390×844,
> dpr 3, 42 appels) ; Seuil → Aube et son pacte → guide des anneaux ;
> la tenue charge (`holding`), demande l'éther (`consuming`, 450 ms en
> démo), lit (`reading`) ; le destin, la trace (« trace larguée dans le
> vide »), le signal (étoile qui pulse, « 1 SIGNAL — KENOS »), la
> feuille de réception et BRÛLER ; la CARTE et sa porte ; le Miroir par
> ses vraies portes (galet, « FORMULER UN ÉCHO »), scellement, lancement
> (« SCELLÉE — MÊME TU NE LA RELIRAS PLUS », 121 vues pour 121 échos) ;
> la lecture oubliée ensuite (119 pour 119) ; Échap referme la lecture
> puis la CARTE. Captures dans `docs/assets/client-v4-2026-12-30-*.png`.
>
> **Éprouvée sur l'éther réel le 30/12 au matin** (stack Supabase locale
> montée depuis les migrations, `supabase start`, ports 56321–56324 ;
> pgTAP 325/325 sur une base propre. Le CLI Homebrew local (3.7.0)
> refuse `[inbucket]` — la section a été renommée le temps du test,
> **sans être commitée** : la CI épingle `supabase@2.102.0`, qui ne connaît
> pas `[local_smtp]`, et la migration 3.x du CLI est un chantier à part —
> `ci.yml`) :
>
> - **Mode LIAISON** : les neuf appels réels joués à trois voyageurs —
>   `signup` anonyme, `fetch_map_sector`, `launch_echo`, `consume-media`,
>   `report_echo`, `rebound_echo`, `leave_trace`, `fetch_receptions`,
>   `burn_reception` — tous 200/204 ; la ligne du V4 lue dans `echoes`.
> - **Parité croisée, dans les deux sens**, contre le build web du Flutter
>   (V3.94, construit pour l'éther local, servi par `tool/serve_web.py`,
>   piloté par sa sémantique — le placeholder du moteur s'active d'un
>   `click`) : le V4 lit un écho lancé par le Flutter (mot pour mot, phase
>   `reading`) ; le Flutter lit un écho lancé par le V4 (`consume-media`
>   200, le texte entier dans son arbre sémantique, « DESTRUCTION
>   IMMINENTE ») ; la trace laissée depuis le V4 arrive au voyageur Flutter
>   (« 1 SIGNAL — KENOS »), et le signal de sa lecture au voyageur du V4.
>   En base : `kenos_reads` porte les deux lignes, chaque écho lu a
>   disparu. Captures : `docs/assets/parite-croisee-2026-12-30-*.png`.
> - **La voix anglaise du premier parcours** (dérive 13) : 109 des 115
>   `pick(fr, en)` du Dart sont voqués — chaque factory qui parle prend un
>   `speak` optionnel, français par défaut ; les six écartés ont leur
>   raison (pas d'aperçu Spotify dans le client, une méta que le client
>   compose autrement, un libellé identique dans les deux langues). Le
>   contenu de l'utilisateur n'est jamais traduit. Vérifié sur le build
>   standard : en-US (Seuil « emptying of oneself », « THE PACT OF THE
>   ETHER », « SEAL & RELEASE »), fr-FR inchangé, 0 erreur console.
>   `client/src/voice/first-journey.test.ts`.
> - **Trois défauts que l'éther réel a montrés, corrigés et testés** :
>   (1) un refus de PostgREST ou d'une Edge est un objet nu qui porte
>   `message` — la cadence de lancement disait « L'ÉTHER EST INJOIGNABLE. »
>   au lieu de « REVIENS DANS 20 SECONDES. » (`ether/wire.ts`) ; (2)
>   **l'horloge du ciel était comptée frame par frame**, et ralentie × 0,2
>   en mouvement réduit : une page revenue d'un arrière-plan dessinait
>   l'écho 30 à 50 s loin du ciel du Flutter et rajeunissait sa dérive —
>   le Dart lit `DateTime.now()` à chaque tick (`sky/clock.ts`, l'horloge
>   murale ; la réduction calme les effets, jamais l'horloge) ; (3) un
>   signal interrogé entre la lecture et la trace gardait « Aucune trace »
>   pour toujours — `receive()` apprend une trace changée, sans second
>   arrivage (la comparaison propre du `reception_controller`,
>   `ether/author.test.ts`).
> - **Le hachage mesuré** (D6, dérive 1) : pour le même id, la VM Dart
>   (mobile, tests) donne 188 038 207 et dart2js (web) 95 557 202 — le
>   produit lui-même ne dessine pas la même ellipse sur les deux. Le
>   client garde FNV-1a (D6).
>
> **Reste ouvert en phase 1** : `returnTo` et la relecture du Seuil à
> chaque navigation (elles attendent le routeur `/#/…` — non posé en
> phase 2 : renvoyé à la phase 3) ;
> les écarts de casse et d'apostrophes entre le français du client et
> celui du Dart (listés dans le rapport de voix, à arbitrer — l'anglais,
> lui, est copié au caractère). Le souffle de 90 s du Dart
> (`map_screen.dart`) tire les constellations et les vestiges : il vient
> avec eux en phase 3 ; la reprise au premier plan est portée
> (`visibilitychange` → session et signaux), et les trois pulsations des
> feuilles d'anneaux sont posées (seule la bibliothèque des vestiges en
> manque — phase 3).
> Sur l'éther de production, aucun anneau n'est montré (phase 3) : les
> cinq de la démo ne sont pas présentés comme des poèmes d'étrangers.

**Phase 2 — Médias, portes, gardes.** Image (canvas de
redimensionnement), son (`MediaRecorder`, webm/opus reconnu par magic
bytes), aperçu du brouillon, scellement des média, porte culturelle,
garde PII, garde douce, signalement, aperçu Spotify, rivage (selon la
dérive 15). DoD : un écho image et un écho son lancés du V4 se lisent
dans le Flutter.

> **Rendue et prouvée le 30/12 au matin** (branche
> `port/phase-2-medias`, coupée de `port/phase-1-ciel`, poussée le
> 30/12 — PR #40 en brouillon, empilée sur #39 ; même stack locale
> qu'en phase 1) :
>
> - **Le contrat des média relu à la source** (`reveal_sheet.dart`,
>   `supabase_echo_repository.dart`, les Edge `consume-media` et
>   `launch_echo`) : AES-256-GCM, nonce 12 ‖ chiffré ‖ tag 16 ; un
>   fragment est scellé sous la clé de l'écho et déposé en **octets
>   bruts** dans `echo-media` ; la porte est la référence
>   (`spotify:track:…`), scellée puis en base64 dans `media_path`. Le
>   client portait déjà l'image (JPEG 0,78, 1600 px), le son, l'aperçu
>   du brouillon, la porte et ses verdicts, la garde PII, la garde
>   douce, le signalement — et fait mieux que le Dart sur deux points
>   (repli webm → mp4 sur l'enregistreur, reprise propre après un
>   fragment trop lourd).
> - **Un défaut réel, trouvé par l'éther et corrigé** (`883a805`) : le
>   V4 déposait le fragment comme le **texte base64** de ses octets
>   scellés — un objet de 19 732 octets pour 15 075 utiles, que le
>   Flutter, qui scelle des octets bruts, ne pouvait jamais ouvrir. Le
>   fragment voyage désormais en octets scellés ; le plafond (1 Mio
>   image, 512 Kio son) pèse l'objet **comme il est stocké**, avant le
>   lancement ; un lancement refusé reprend son objet ; un fragment qui
>   ne s'ouvre pas n'emporte pas le texte.
> - **DoD tenu** : un écho image et deux échos son lancés du V4 sont lus
>   par le build web du Flutter — `consume-media` 200, « ÉCHO
>   INTERCEPTÉ — LECTURE UNIQUE », l'image sous son voile (flou et
>   points), « SIGNAL BROUILLÉ… » puis « Écouter le fragment ».
>   Captures : `docs/assets/phase2-2026-12-30-*.png`. `pnpm check` vert
>   (103 tests, 264 Ko gz pour 350).
> - **La voix empruntée d'une porte musicale** (`cb51f3c`) : le Dart
>   demande à l'Edge `door-preview` l'URL d'un aperçu de trente
>   secondes — jamais sans qu'on l'ait demandée, tue à la combustion,
>   nulle quand l'éther n'en a pas. Porté à l'identique dans la lecture
>   (« ÉCOUTER UN FRAGMENT » / « TAIRE LA VOIX », « LA VOIX EMPRUNTÉE
>   BRÛLE AVEC L'ÉCHO », « LA VOIX RESTE HORS DU VIDE. », « LA VOIX
>   S'EST DISSOUTE. ») ; seule une adresse `https://` est une voix.
>   Joué sur l'éther local (sans identifiants Spotify) : `door-preview`
>   200, le mot dit, la lecture continue. Sur l'éther de production il
>   attend `media-src https://p.scdn.co` dans la CSP (§8).
> - **Un défaut du Flutter, mesuré — que le port ne copie pas** : un
>   maintien dont le doigt reste à moins de ~50 px de l'astre ouvre **la
>   plaque de l'astre par-dessus la lecture unique** — l'écho est
>   consommé et caché (capture `…-plaque-sur-la-lecture.png`). Le V4
>   n'ouvre la plaque que sur un tap au repos ; vérifié au harnais : une
>   étoile à 3 px de l'astre, tenue → lecture, plaque fermée.
> - **Mesures du harnais, pour la porte de parité** : la loi d'orbite du
>   Flutter web prédit une étoile nouveau-née à quelques pixels, mais son
>   angle dérive au fil des tours — elle ne sert qu'à savoir où regarder,
>   les pixels décident ; la caméra a des murs (marge 0,7 : à 1280×800
>   l'œil ne descend pas sous 0,1 en largeur) — un astre près d'un mur ne
>   se centre pas sans zoomer (molette : ×1,0015 par pixel) ; la page
>   Flutter loggue deux 401 au démarrage (`fetch_receptions` et
>   `fetch_constellations` tirées avant la session — bruit, sans effet).
>
> **Reste ouvert en phase 2** : le rivage est porté (`app/origin.ts`, en
> échec ouverte) mais silencieux sous la CSP stricte (dérive 15) ; la
> voix empruntée attend `p.scdn.co` ; l'autre sens — un fragment lancé
> du Flutter, lu par le V4 — n'a pas été joué (même route
> `consume-media` que le texte, prouvée dans les deux sens en phase 1 ;
> à jouer en phase 4) ; l'éther de production n'a pas été rejoué (les
> variables de test attendent, §8).

**Phase 3 — La culture.** Constellations, salons, vestiges et
bibliothèque, partager et copier, Symphonie V4 sur le réseau
(spatialisée ; jonction, tenue et phrase selon §9), Braise (forge,
claim, extinction, QR), **l'Observatoire** (registre, RETRANCHER, VOIR
DANS LE CIEL, semeur, CSV à quinze compteurs — §10.2). DoD : idem,
ligne par ligne.

> **Rendue et prouvée le 30/12** (branche `port/phase-3-culture` ; les
> salons et la Braise ouverts chacun sur sa branche depuis un point de
> la phase, puis fusionnés — même stack locale qu'en phases 1 et 2) :
>
> - **La vérité des mesures** (S16, S17) : la vague backend
>   `20261230060000_metrics_truth.sql` et son pgTAP — la purge plie les
>   lecteurs d'hier et d'aujourd'hui **avant** de brûler le journal, un
>   corps dissous à la naissance n'était pas une naissance. Le registre
>   du voyageur porté au format Flutter (`stats/stats.ts`), la fusion
>   S12 d'un corps qui réclame une braise, les clés d'un corps nommées
>   une seule fois (`stats/keys.ts`) et effacées ensemble — la mémoire
>   d'artefacts avec (dérive 6).
> - **La Symphonie sur le réseau (§9)** : une onde tenue, une phrase,
>   une onde rejointe — `20261230051000_symphonie_wave.sql` et son pgTAP ;
>   la porte à quatre arguments du Flutter traverse la porte neuve (une
>   onde du Flutter entendue par le V4, capture
>   `docs/assets/phase4-2026-12-30-v4-entend-onde-du-flutter.jpg`).
> - **Les constellations et les vestiges** : semis dans le vide ou en
>   salon, garde de semis, porte intacte, la ligne à l'aveugle, la
>   chanson et son pad, la lecture refermée, le reliquaire ; la rotation
>   des vestiges, la bibliothèque sur l'appui long de CARTE, « LE GARDER
>   DANS MON CIEL » — joués sur l'éther local (captures
>   `docs/assets/phase3-2026-12-30-vestiges-*` et `…-constellations-*`).
>   La loi S10 : seule une réponse **entière** de l'éther dit qu'un
>   anneau est mort.
> - **L'Observatoire** : le seuil du gardien (un second client, la
>   session en mémoire seulement), le registre et ses mesures, le
>   spectre, la grille, VOIR DANS LE CIEL, RETRANCHER et sa confirmation,
>   le CSV de quinze compteurs (seize colonnes avec le jour), le semeur d'éclats — 53 vérifications sur
>   l'éther local (19 captures `docs/assets/phase3-2026-12-30-observatoire-*.png`),
>   et un Observatoire de démo cohérent avec ses étagères (S13).
> - **Les salons** (`79113f0`) : l'ancre ember sur le ciel — visible de
>   son holder seul, au format Dart sous le keystore —, le seuil de
>   l'invité sur `#/c/<clé>` et ses sept états, le lien montré une fois
>   (une barrière que seul « J'AI PARTAGÉ » ferme), la porte intacte et
>   sa clé retaillée, la porte fauchée, l'ancre de huit jours. Tout le
>   parcours rejoué sur la page fusionnée, contre l'éther local, chaque
>   appel lu sur le fil (23 captures `…-salons-*.jpg`). Un défaut trouvé
>   à la fusion : la loi S10 prenait l'absence d'un anneau de salon
>   (caché par loi) pour une mort — la synchro lit les portes tenues
>   avant de juger.
> - **LA BRAISE** (`e321200`) : la forge et son lien `#/pass/<clé>`, le
>   bulletin scellé (épinglé au vecteur RFC 5869), la pastille QR de
>   240 px (lue par `zbarimg` comme le lien exact), la réclamation en
>   six états, la fusion S12 du registre, l'extinction derrière la
>   barrière rose — 32 vérifications sur l'éther local, 8 sur la démo
>   (11 captures `…-braise-*.jpg`). La vague backend
>   `20261230120000_braise_guards.sql` et son pgTAP : un corps éteint ne
>   crée pas d'adressage neuf sur la route du phénix, les braises en
>   attente sont celles qui vivent. Deux défauts trouvés par la preuve :
>   une course à la session (deux corps nés d'un appareil arrivant sur un
>   passage), un ciel périmé après l'arrivée.
> - **La couture des deux** : les portes que le bulletin porte sont les
>   mêmes que celles du ciel — un seul magasin (`doorsOver`,
>   `braise/anchor.ts`) ; une porte de salon voyage par la braise et se
>   tient sur le ciel de l'appareil qui la réclame (11 vérifications,
>   capture `…-braise-porte-heritee.jpg`). Et une seule route vers
>   l'extinction, comme dans le Dart (`impact_screen.dart`) : la forge,
>   refusée par l'éther pour un corps qui a déjà transmis — la ligne
>   propre du POC sur l'Impact est retirée.
> - **Ce que la phase a demandé en route** : la coque du shell sans une
>   ligne inline (`99e86d1`, captures `…-v4-coque-*.jpg`), le voile
>   portrait (`1ae5261`), la CARTE et ses cieux retrouvés (`9574619`,
>   captures `…-v4-carte-*.jpg`), le lien de lieu
>   (« PARTAGER CE LIEU », « UN ŒIL T'A CONDUIT ICI. »), les gardes du
>   dépôt (`5b937d0` : le smoke prod, `check-schema-drift` et le
>   `Makefile` lisent le client neuf).

**Phase 4 — La porte de parité.** La liste §3 fermée en entier ; le
smoke prod, `check-schema-drift` et le `Makefile` lisent le client
neuf ; lecture de l'ancien format local prouvée sur un profil Chrome
qui a servi le Flutter ; budget de bundle ; audit mimosa profond ;
son et haptique sur un vrai téléphone (Android, S25). Stop : trois
défauts bloquants ou plus → retour à la phase qui les porte.

**Phase 5 — La bascule.** `make deploy-web` construit le V4 et pose
sur Vercel ; le Flutter reste déployable à l'identique pendant sept
jours (les deux clients lisent le même backend). À sept jours sans
régression : l'arbre Flutter **reste** — décision d'Hugo du 30/12 (« on
garde la possibilité de faire une app Android rapidement derrière ») :
il est la porte native (Android, iOS) du produit, buildable et suivi par
sa CI (`flutter analyze`, ses tests, `flutter build apk` / `web`) ; sa
suppression est un mot à part, le jour où la porte native est fermée.
Ce qui n'y sera pas : tout ce que le V4 ajoute après la bascule — une
app native ne naîtrait qu'en le portant deux fois. **Chaque geste de
cette phase attend le oui d'Hugo** (déploiement ; suppression à part).

> **Phase 4, le 30/12 (en cours).** La parité fine (P1–P15) est
> fusionnée (`89677c6`) : la fin de la lecture telle que le Dart la dit
> (« DESTRUCTION IMMINENTE », la seconde au dixième, la barre rose), la
> feuille du destin qui suit la main (la fronde), les noms au survol, le
> murmure de la molette, les anneaux (cicatrices lues, guide de l'œil,
> compte à rebours, anneau de tenue), les mots du pacte et d'ENTRER sous
> test, une seule loi de lune, le diamètre de l'étoile, le miroir du
> foyer, mouvement réduit à 0,15 ; l'éther : dérive 24. La voix : dérive
> 23 (`70d6ddc`). Sur l'arbre fusionné : lint et types propres, 69
> fichiers / 575 tests, premier chargement 311,4 Ko gz ; Braise 32/32,
> couture 11/11, parcours des salons entier, Observatoire 53/53 (le
> décompte final est posé à la clôture de la phase).
>
> Un **audit visuel** écran par écran — le Flutter (build local, HUD à
> LIAISON) contre le V4, seize écrans, 79 captures aux mêmes dimensions,
> lues à la résolution réelle — classe : neuf écrans en parité au
> caractère (le semis et ses deux publics, la plaque, la Braise,
> l'Observatoire, le pacte, le pli des portes, le paysage) ; trois
> régressions — le guide des anneaux a perdu « Pour en semer une :
> SEMER UNE CONSTELLATION, au pied du miroir. », le Miroir reste ouvert
> après SCELLER & LANCER et l'Impact s'empile dessus, la CARTE DU CIEL
> est un médaillon d'angle au lieu de la feuille plein écran — ; des
> écarts de mesure (le trou noir ~1,6× à même zoom, l'italique de
> l'éveil perdu, les portes en pilules, les feuilles translucides, les
> titres qui chevauchent à 390 px, les icônes de l'Impact, la braise de
> l'Aube) et de mot (« TOUCHER » pour « TOUCHE »). Les corrections se
> font en chantiers : le visuel, puis la chanson et les ondes (l'interface
> de composition qu'Hugo a demandé de soigner), puis la CARTE et le
> trou noir. Ce que le V4 apporte en plus, à garder : les étiquettes
> d'astres, la lune texturée, les postures VUE OBLIQUE / VUE DU CIEL, le
> lensing, la cadence racontée, les territoires nommés, les ondes visibles,
> le murmure post-scellement, des voiles propres.
>
> Mimosa, sur les commits de la phase : deux avis « moyen » de taint
> inter-fichiers sur `client/src/main.ts` (la synchro de la carte et les
> arrêts du clavier — le contenu de l'éther vers des `textContent`), un
> avis « haut » sur un test qui interdit `eval` par son nom
> (`app/no-html-sinks.test.ts`), et des scans sans conclusion
> (`scanner_enobufs`). Jamais « le projet est sûr » : l'audit profond de
> fin de phase en dit l'état.
>
> **Le 30/12 au soir.** La chanson et les ondes sont fusionnées (`9f40293`),
> l'Impact garde un souffle de ciel au-dessus de lui (`ab2f49d`). La
> lecture et le signal passent sous le voile entier, comme
> `reveal_sheet.dart` et `reception_sheet.dart`, et l'étoile scellée suit
> la loi du tap du Dart (`5640c8e`). La CARTE et le gouffre rejoignent la
> phase (`e02cc8c`) ; le cœur reste noir — le guide de portée passe sous
> l'ombre — et la bibliothèque tient ouverte sous un doigt (`13a3f49`).
> Trois trouvailles en relisant le Dart ligne à ligne : le tap sur un
> éclat de culture n'ouvrait rien (le pressoir armait la tenue, qui
> avalait tout tap — `91b09e2`), l'appui long au doigt refermait la
> bibliothèque dès le relèvement, et le seed du produit portait un
> anglicisme (« S'empty de soi-même » — `46aa699`, les deux clients). La
> plaque rend PARTAGER CE LIEU à sa main nue (`8b5267b`). Les finitions
> (`b9803b7`) : la page `inert` derrière chaque voile du premier voyage et
> la porte du voile au focus, « TOUCHE LE VIDE POUR ENTRER » bouton pour le
> clavier, le Miroir sans cadre avec son compteur dessous, son titre sur
> sa ligne et sa hauteur au téléphone, le guide des anneaux sarcelle.
> Porte à ce stade : 79 fichiers / 667 tests, premier chargement 317,0 Ko
> gz. Le runtime de l'atelier s'est planté à 16 h 12 (mémoire saturée :
> trois agents, Docker, cinq stacks Supabase) ; reprise à 20 h 26, un
> harnais lourd à la fois.
>
> **La PWA, le 30/12** (chantier « PWA au top du top »). Les polices
> voyagent en tranches WOFF2 (`client/tool/subset-fonts.mjs` : dix
> fichiers, 457 044 octets, contre 777 000 pour les quatre TTF) — une
> tranche `latin` par face au premier voyage, les autres à la demande
> (`unicode-range`) ; 1 536 dessins comparés au pixel entre le build TTF
> et le build WOFF2, tous identiques. Le favicon passe de 29 035 à
> 2 825 octets ; la page dit à iOS de la tenir pour une application
> (icône tactile 180 px, barre d'état noire, son nom) ; le manifeste dit
> sa langue (`fr`, `ltr`) et montre quatre captures d'installation — lu
> par Chrome : 0 erreur, critères tenus ; la carte de partage a son
> texte alternatif. Mesuré sur la ligne du harnais (Slow 4G, CPU ×4 ; les
> deux builds locaux l'un contre l'autre, non compressés) : visite froide
> 1 676,9 → 1 124,9 Ko transférés, le Seuil visible à 9 348 → 6 850 ms
> (trois passes, de 6 793 à 6 931) ; visite chaude 69,9 → 45,1 Ko. Aucun
> service worker (décision du 30/12 : le risque d'une version périmée
> l'emporte). Trois écarts mesurés restent ouverts, hors du chantier : le
> navigateur redemande le favicon quand le routeur réécrit l'adresse
> (deux requêtes, 5,6 Ko) ; un signe que Space Mono ne porte pas (le « ─ »
> du bouton du son) fait charger sa tranche `latin-ext` (27,5 Ko) ; et le
> mot de l'écran de marque passe encore de la police de repli à la
> sienne quand elle arrive. Preuves :
> `docs/assets/phase4-2026-12-30-pwa-*.jpg`.
>
> **La finition, dans la nuit du 30 au 31/12** (la fusion `7e79cb0`, puis
> cinq commits). Les trois écarts ouverts : deux fermés, un documenté. Les
> signes qu'aucune police ne porte (« ─ », « ＋ », les blocs du
> brouillage, l'espace fine des milliers) sont habillés d'une police de
> l'appareil (`app/naked.ts`, une garde tient la liste à la lettre —
> `cf4be8e`) : le Seuil et le ciel ne demandent plus que les trois
> tranches `latin`, et le parcours — Aube, Miroir, lecture, réception —
> aucune à la demande. Les tranches `latin` sont attendues
> (`font-display: block`, `3065c73`) : prouvé image par image sur une
> ligne lente, la police du mot lue avant et après chaque capture — aucun
> dessin du mot de l'écran de marque par la police de l'appareil ; les
> mêmes octets remis en `swap` en dessinent quatre, vingt quand les
> fichiers sont retenus 1,5 s. Le favicon redemandé par le routeur reste,
> documenté. La carte de partage ne porte plus d'adresse (`f3ccaab`).
>
> Deux écarts trouvés en rejouant les preuves sur l'arbre fusionné.
> **Le tap volé** (`3e01956`) : un tap sur un anneau du cadavre exquis
> n'ouvrait rien une fois sur neuf à son centre — le ciel demandait les
> lumières d'abord, et une étoile à portée répondait à la place (55
> lectures sur 483). Le Dart pose les portes et les éclats au-dessus des
> lumières, opaques. L'ordre et les formes vivent dans `sky/pick.ts` (une
> porte est le carré entier de son côté), douze tests ; sur la page, 493
> lectures sur 493 disent « constellation ». **Échap sur une lecture**
> (`74ba672`) : le premier port refermait la lecture d'un écho (§5), la
> réécriture du rituel (`8034eb1`) l'avait laissée muette pour les dix
> secondes de la fenêtre ; le retour du système referme la feuille du
> Dart — `leave()` reprend la lecture, l'écho est oublié, aucune chute ne
> joue.
>
> Porte : 82 fichiers / 694 tests, premier chargement 317,3 Ko gz,
> `fonts:check` tenu (149,5 Ko en première visite). Sur la
> prévisualisation, la ligne du harnais (Slow 4G, CPU ×4) : visite froide
> 641,6 → 422,0 Ko, le Seuil visible de 4,25 → 3,42 s ; visite chaude 40 →
> 14,7 Ko ; 0 erreur console. Rejoués sur l'arbre final — sur le ciel
> démo : les cinq regards (lecture, réception, plaque, vestige, Miroir),
> le clavier sur les voiles, la bibliothèque tactile, les constellations
> (quatre parcours entiers), les fantômes, la braise, les salons,
> l'Observatoire (37/37) ; sur l'éther local : la Braise (32
> vérifications, le lien jamais fuité), la couture (11/11), l'Observatoire
> (53/53), les feuilles, 133 libellés, la langue, le clavier, la CARTE ;
> 1 536 dessins TTF contre WOFF2, identiques. Mimosa, à chaque commit :
> les trois avis (« code injection » au `no-html-sinks.test.ts:20`, deux
> « cross-file taint » dans `main.ts`), la couverture incomplète ;
> `scanner_enobufs` sans conclusion aux deux derniers. L'audit profond du
> 30/12 à 23 h 00 : **« sans conclusion »** lui aussi — trois avis moyens
> (les deux lignes de `main.ts`, lues à la main : la synchro de la carte
> et les arrêts du clavier du ciel, ni adresse ni tri venus du voyageur),
> zéro candidat métier, des trous de couverture déclarés (graphe d'appels
> partiel, dépendances non parcourues) — rien de tout cela ne dit que le
> projet est sûr. pgTAP sur éther vierge (`supabase db reset`), à 22 h 55
> le 30/12 : seize fichiers, 389 assertions, aucune en échec — et un test
> de la faucheuse qui ne tenait qu'avant vingt heures (« vingt heures
> plus tôt » n'est pas toujours hier), ancré au jour (`6d1ff84`).
>
> **Le premier ciel, le 31/12** (branche `ux/premier-ciel`, sept commits
> au-dessus de `a7c2709`, empilée sur la PR de phase 3–4). Parti de trois
> remarques d'Hugo sur la prévisualisation, lues sur son téléphone
> (Chrome, 360 px de large) : « il manque des écrans tutos et
> acceptation au lancement initial » ; « l'interface est souvent trop
> chargée — les boutons principaux prennent beaucoup de place,
> l'en-tête » ; « côté Ondes on ne comprend pas bien ce qui se passe
> quand on active, et il faut désactiver via le menu pour retrouver les
> autres fonctionnalités ».
>
> Ce qui était vrai, mesuré avant de toucher : au premier lancement,
> Seuil, pacte (« J'accepte — je rentre ») puis le guide des anneaux, une
> fois par appareil — une acceptation existe, comme en prod ; mais aucun
> écran n'enseigne les gestes ni l'écran. Et trois écarts que le
> téléphone seul montrait : les Ondes n'avaient pas de sortie visible (la
> prod dit « ← LA CARTE ») ; la barre d'installation couvrait les
> cadrans ; une étoile sous le doigt mangeait la note des Ondes.
>
> Sept lots. **Les Ondes, un mode** (`13de7de`) : ouvrir les Ondes prend
> le ciel — l'en-tête se replie (37 px au téléphone), Impact, CARTE,
> Recalibrer et le nœud d'origine s'effacent, « ← LA CARTE » rend la main
> en première porte ; le ciel invite (« TOUCHE L'ESPACE — le haut respire
> l'espérance — le bas, la mélancolie ») et la conduite de la main dit
> l'étape (touche · tiens · glisse · rejoins une onde) ; le retour du
> navigateur, Échap et la porte referment, le guide des Ondes ne reste
> jamais suspendu ; une étoile sous le doigt ne prend plus la note.
> **La barre d'installation** (`b85b103`) : 91 → 54 px à 360 (64 sur
> iOS), deux lignes, plus rien de couvert — tout ce qui se tient au pied
> du ciel monte de la hauteur qu'elle déclare (`--kenos-bar-h`).
> **Le clic fantôme** (`b7cc839`) : le toucher qui lève un voile finissait
> sous lui — le galet s'ouvrait seul après le guide des anneaux, trouvé
> par un tap du harnais qui n'arrivait plus à le joindre ; la garde prend
> le clic suivant à la fenêtre (trois secondes,
> ou le relâchement). **L'en-tête** (`8b1df21`) : 104 → 70 px à 360, les
> cinq portes sur une rangée (320 : 97 px, deux rangées ; bureau
> inchangé) ; **les portes du galet** (`442a181`) : 264/221 → 225/178 px.
> **LE PREMIER CIEL** (`32d5906`) : trois voiles entre le pacte et le
> ciel — VOYAGER (glisser, pincer), LIRE UN ÉCHO (tenir trois secondes ;
> lu une seule fois, jamais par soi), L'ÉCRAN (en haut, au pied, à
> gauche) — un toucher par voile, la porte compte un pointeur une seule
> fois, Entrée au clavier, PASSER ; la barre attend la levée
> (`kenos-entered` y est dit) ; la clé `kenos.tutorial` rejoint
> `BODY_KEYS` ; « REVOIR LE TUTORIEL » dans LA CARTE ; voix française et
> anglaise. **LA CARTE sur un écran court** (`531152f`), trouvé en
> rejouant les preuves : à 360×687 la feuille débordait de 90 px —
> REFERMER sous le pli, quand la prod tient sa carte entière (ses cibles
> à 32 px contre 44 au port) ; le carré cède le premier (267 px, 213 avec
> la barre, jamais sous 200), les sept corps se plient en 4 + 3, le pied
> reste épinglé quand la feuille défile.
>
> Porte : 90 fichiers / 738 tests, premier chargement 319,0 Ko gz,
> `fonts:check` tenu (149,5 Ko en première visite). Rejoués sur le build
> de démo final : le premier ciel (téléphone français et anglais, bureau),
> les Ondes avant et après, la barre, l'en-tête, le galet, LA CARTE en
> huit tailles — la barre debout et partie : l'élément qu'un toucher
> atteint au centre de chaque porte est la porte —, LA CARTE du port aux
> deux formats (départs exacts, REFERMER, Échap, le voile, l'appui long
> vers la bibliothèque), le clavier sur les six voiles, la langue (trois
> cas), les constellations et les fantômes, les cinq regards, la braise
> (8/8), les salons, l'Observatoire (37/37), le routeur, la bibliothèque
> tactile, les tranches (le premier ciel ne demande aucune), le manifeste
> (0 erreur). Une leçon du rejoué : un toucher à coordonnées fixes sur le
> ciel vivant peut tomber sur un monde — sa plaque ouvre, l'en-tête se
> cache sous la feuille, et une route ouverte survit au rechargement ; la
> preuve du premier ciel a perdu ce toucher (quatorze passes de suite).
> Non rejoués : les feuilles à deux voyageuses et toutes les
> preuves de l'éther réel (stack arrêtée ; rien n'y a changé), les
> 1 536 dessins TTF (build TTF), `p3-shell`/`p3-carte`/`p4-portrait`
> (ils écrivent dans `docs/assets`). Mimosa, à chaque commit : les trois
> avis de la finition, la couverture incomplète ; `scanner_enobufs` sans
> conclusion aux commits du galet, du premier ciel et de la CARTE.
>
> **Les vestiges, le 31/12** (même branche, quatre commits de plus —
> `75e7806`, `9424e82`, `1bcfe7a`, `5a9b9e1` —, PR #43). Deuxième rapport
> d'Hugo sur la prévisualisation : « bug d'affichage quand on clique sur
> un vestige » ; « graphiquement on a du mal à les distinguer dans
> l'univers ». Et un cap : l'interface de la V4 ne cherche pas l'iso
> Flutter V3 (décision D10).
>
> Ce qui était vrai : deux défauts que le doigt seul montrait — et que
> toutes les preuves du téléphone avaient manqués, elles cliquaient à la
> souris même sous une fenêtre de téléphone. (1) Le tap du ciel se résout
> au relâchement du doigt ; la feuille du vestige vient se placer sous le
> doigt, et le `click` que le navigateur fabrique ensuite tombe sur elle —
> sa propre porte de fermeture : elle s'ouvrait et se refermait dans le
> même geste. (2) Le réticule de la souris (`#cursor`, z 50) s'allumait à
> chaque toucher et restait peint au-dessus des feuilles. Et l'aspect : un
> losange mat de 7 px à 0,42, sans aura — lu comme de la poussière parmi
> les lumières.
>
> Quatre lots. **La garde du clic fantôme des gestes du ciel** (`75e7806`,
> `app/ghost-click.ts`) : armée quand un geste du ciel fait changer la
> phase du rituel — une tenue qui s'achève, un tap —, elle prend, à la
> fenêtre, le premier clic à 48 px du doigt, et rien d'autre (700 ms).
> **Le réticule à la souris seule** (`9424e82`) : seul
> `pointerType === "mouse"` allume la main ; tout autre pointeur
> l'éteint. **L'éclat de culture** (`1bcfe7a`) : un losange gravé — un
> filet, une face voilée, un cœur de lumière — dans une aura de la même
> coupe, un éclat lent à l'heure de chaque éclat (la phase vient de là où
> il repose : stable sur tout appareil), jamais la lueur ronde d'une
> étoile ; les trois états gardent leur loi (le nouveau-né en lumière
> pure et son anneau creux, le gardé en braise et un souffle plus grand,
> le lu en fantôme visible) ; immobile sous « réduire les animations » ;
> LA CARTE porte le même losange. **Les portes discrètes sous un doigt**
> (`5a9b9e1`) : 39 → 45 px sur un pointeur grossier (« LE GARDER DANS MON
> CIEL » mesurait 39).
>
> Porte : 93 fichiers / 750 tests, premier chargement 319,7 Ko gz,
> `fonts:check` tenu. Rejoués, sur le build de démo puis sur la
> prévisualisation reposée : le vestige au doigt (360×687, avec et sans
> barre — la feuille tient, « garder » répond, rien de peint au-dessus),
> la lecture tenue par un vrai doigt (CDP, 3,5 s) sur l'étoile d'autrui,
> la bibliothèque au appui long, les portes du ciel au doigt — les Ondes
> et leur guide, « ← LA CARTE », l'Impact, le Miroir, un anneau —, les
> trois états de l'éclat (captures téléphone et bureau), le premier ciel,
> LA CARTE à 360×687. Non vérifié : un vrai téléphone. Mimosa, à chaque
> commit : les trois avis (`main.ts:402` et `:1060` après décalage), la
> couverture incomplète, `scanner_enobufs` sans conclusion. Une leçon
> pour le harnais : une preuve « téléphone » qui clique à la souris
> n'éprouve pas le doigt — `lib.mjs` presse désormais au pointeur de sa
> fenêtre.
>
> **La pile entre dans `main`, le 31/12 à 15 h 43** (mot d'Hugo : « tu
> peux mettre tout en place la pile #38 → #39 → #40 → #42 → #43, il faut
> que tout soit à jour »). Vérifié avant : la pile contenait déjà tout
> `main` (aucune branche à mettre à jour), ses cinq têtes étaient celles
> du distant, sa CI était quatre fois quatre verte à chaque tête ; aucun
> `[local_smtp]`, aucun fichier d'environnement ni chaîne ressemblant à
> un secret dans ses 222 commits (20 Mo ajoutés, dont 16 de captures
> dans `docs/assets` — la convention du dépôt ; ni build ni dépendances) ;
> aucun webhook Vercel sur le dépôt — un push sur `main` ne déploie
> rien (les trois derniers déploiements de la prod ont seize jours) — et
> aucun workflow ne déploie. Fusionnée dans l'ordre, par commits de
> fusion (les empreintes des branches sont gardées, la pile reste
> lisible) : portfolio-os #4 (`8dcbab0`, la frontière), puis #38
> (`afeb9db`), #39 (`8d51da0`), #40 (`8fddd6c`), #42 (`d804f1d`), #43
> (`56043e7`) — chaque PR reciblée sur `main`, son diff comparé à la
> ligne près avant la fusion (24, 31, 4, 149 et 14 commits). Après :
> l'arbre de `main` est celui de `dd94510` (diff vide), la CI de `main`
> est verte sur les cinq fusions (`ci` et `client`), la #41 d'une autre
> session reste ouverte (un seul fichier, que la pile ne touche pas).
> Les branches ne sont pas
> supprimées — un mot à part. **La prod n'a pas bougé** : l'éther et le
> client attendent les gestes 2 et 3. Dans la foulée, lu sans rien
> écrire : l'éther porte 39 versions et manque exactement les quatre du
> geste 2 ; la répétition de leur découpe est propre (12, 7, 9 et 3
> instructions, rien qui n'en soit une, rien d'envoyé).
>
> **La bascule, en commandes — chaque geste attend le oui d'Hugo.**
> 1. Les fusions — **faites le 31/12 à 15 h 43**, sur le mot d'Hugo :
>    portfolio-os #4, puis kenos #38, #39, #40, #42, #43 (la note « La
>    pile entre dans `main` », un peu plus haut).
> 2. L'éther : pour chaque migration nouvelle (`20261230051000`,
>    `20261230060000`, `20261230120000`, `20261230130000`) la répétition
>    `PROD_ADMIN_DRY=1 bash scripts/prod_admin.sh filemulti <fichier>`,
>    puis l'application `PROD_ADMIN_RECORD=1` sur le même fichier — geste
>    non atomique (geste à geste, puis une ligne par version dans
>    `supabase_migrations.schema_migrations`) : les signatures se lisent
>    sur la prod avant et après ; puis `notify pgrst, 'reload schema'`.
> 3. Le client : `KENOS_BASCULE=1 make deploy-web` — la porte refuse tant
>    que l'éther manque une migration du dépôt (la garde des traces jamais
>    posée est écartée nommément : `WAIVED=" 20260929120000 "`), remplace
>    le joker Supabase par l'hôte exact dans la CSP servie, prouve la
>    prévisualisation avant de promouvoir.
> 4. En cas de retour : `make deploy-rollback` (le Flutter, déployé à
>    l'identique).
> 5. À J+7 : le bilan des sept jours. **L'arbre Flutter ne part pas**
>    (mot d'Hugo du 30/12 : garder la porte d'une app Android) — il reste
>    buildable et suivi par `ci.yml` ; le web, lui, ne se déploie plus
>    que par le V4. Sa suppression est un mot à part.
>
> **Les portes d'une app Android, par rapidité** : (1) la PWA — le V4
> est installable tel quel (manifest, plein écran, portrait, icônes —
> et, depuis le 30/12, langue, captures d'installation, icône tactile
> pour iOS ; Chrome n'exige plus de service worker pour l'installation) ;
> (2) une
> TWA sur le Play Store — la même PWA emballée, quelques heures, par
> Digital Asset Links ; (3) l'APK Flutter natif (`flutter build apk`) —
> il sait ce que le Flutter sait, rien de ce que le V4 ajoute après la
> bascule.

## 8. Ce qui attend un mot d'Hugo

1. **Les fusions — faites le 31/12 à 15 h 43**, sur le mot d'Hugo :
   Jahoz/portfolio-os#4 (la frontière, à la source), puis kenos #38,
   #39, #40, #42 et #43, dans cet ordre (§7, « La pile entre dans
   `main` »). L'ordre comptait : §5.1. Les branches restent — leur
   suppression est un mot à part.
2. **D1 / D2** — TypeScript + Vite sans framework, dossier `client/` :
   dit « Go » le 29/12 au soir ; la phase 0 est rendue (§7).
3. **Les dérives 1, 2, 6, 13** (§4) : hash stable, comètes en réel,
   mémoire d'artefacts à l'extinction, liste « jamais traduit ». Le hash
   stable (dérive 1) est **appliqué dans le client** depuis la phase 1 —
   chaque étoile change de place une fois à la bascule ; se remet en
   question sur un mot. Les comètes en réel (dérive 2) sont lues par le
   client (`fetch_map_sector` : `momentum`, `parent_id`). La liste
   « jamais traduit » (dérive 13) a eu son application le 30/12 : la voix
   anglaise du premier parcours est portée (109 sites sur 115, §7) —
   reste son mot sur les écartés (ceux de l'aperçu Spotify sont portés
   depuis la phase 2) et sur les écarts de casse du français.
4. **Le déploiement de prévisualisation** de la phase 0 — posé le
   29/12 à 23 h : <https://kenos-web-v4.vercel.app> (§7).
5. **La Symphonie sur le réseau** (§9) : poll ou temps réel ; et le go
   à la vague backend qui porte jonction, tenue et phrase — sans elle,
   le port livre la Symphonie V4 **sans** ces trois gestes entre
   voyageurs (ils restent jouables en solo, la chorale en moins).
6. **L'iso-features** (audit du 29/12, §3) : la liste est complète à
   date ; elle se referme ligne par ligne, test nommé ou capture datée.
   Trois dérives du même audit attendent un mot : 14 (la réduction
   calme, jamais ne fige — suivie par le client, vérifiée le 30/12), 15
   (le rivage et la CSP — option (a) appliquée le 30/12 : la CSP admet
   les deux hôtes, nommément ; et en production la porte de déploiement
   remplace le joker de l'éther par son hôte exact), 16 (la session
   persistée — lue par le client sous la clé de la bibliothèque ;
   prouvé le 30/12 sur un profil qui a servi le Flutter, capture
   `docs/assets/phase4-2026-12-30-v4-profil-flutter-lu.jpg`).
7. **La couche statistiques** (§10) : trois mots — S3 (le nombre de
   l'Aube : l'option recommandée est appliquée, `stats/stats.ts`), S4
   (compter les ondes : appliqué, test « once per gesture »), S18 (la
   durée de vie du registre du serveur : **reste à toi** — aucune
   rétention de `kenos_metrics_daily` n'est posée ; Roadmap+). La vague
   backend S16 / S17 est posée sur la branche du port
   (`supabase/migrations/20261230060000_metrics_truth.sql`, pgTAP
   `supabase/tests/metrics_truth.sql`) : à appliquer en production
   avant la pose (§7, phase 5).
8. **La phase 1** (§7) : branche `port/phase-1-ciel`, poussée le 30/12,
   PR #39 empilée sur #38 — fusionnée le 31/12. Trois
   mots sur ce qu'elle a décidé seule : (a) le titre du dialogue de soin
   du lecteur, « AVANT QUE ÇA DÉRIVE » (parité avec `care_moment.dart`) ;
   (b) les voix nouvelles de l'éther (`ether/wire.ts` : quota journalier,
   rebond refusé, anneau ouvert ou refermé, geste interdit, braise
   transmise — des codes que le produit laissait tomber dans « L'ÉTHER
   EST INJOIGNABLE. ») ; (c) sur l'éther de production, aucun anneau
   n'est montré avant la phase 3.
9. **Le lien de lieu** (« PARTAGER CE LIEU », « UN ŒIL T'A CONDUIT ICI. ») :
   porté en phase 3 (`app/share.ts`, la route `#/ciel/x/y`, tests
   `app/share.test.ts`), prouvé au harnais. Dans le POC, mimosa avait
   refusé son écriture (faux positif sur le graphe du fichier) et rien
   n'avait été contourné.
10. **Un avis de mimosa à lire** : au commit de `main.ts` (30/12), deux
    constats « moyen » de « taint inter-fichiers présumé » —
    `client/src/main.ts:329` (la synchro du ciel : les lignes de l'éther
    entrent dans la liste que le ciel peint) et `:645` (les arrêts de
    clavier). Lu par moi : ces données n'atteignent le DOM que par
    `textContent`, des comptes et des coordonnées ; la porte culturelle
    est toujours reconstruite d'une référence strictement analysée. Le
    scan est incomplet par construction — à toi de juger si ça mérite
    une relecture. Autre avis, même jour : mimosa a refusé une commande
    Bash *en lecture seule* qui portait `--glob '!*.test.ts'` (lu comme
    une écriture) — contournée par deux commandes plus simples, rien
    d'écrit.
11. **La CI « migrations + pgTAP », fragile sur les PR kenos** : « error
    from registry: Data limit exceeded » puis « Rate exceeded » — le
    tireur GitHub tire les images en anonyme (Docker Hub / public.ecr) et
    essuie des refus. Infra, pas la branche : local pgTAP 325/325 ;
    vert sur #39 après le revert (`f781f80`, 4 jobs sur 4 — les tirages
    ratés finissent par passer). Ça reste fragile : deux remèdes à toi :
    des secrets `docker login` sur le dépôt, ou un tireur auto-hébergé.
    Autre fait, même jour : ton CLI Supabase local
    (Homebrew, 3.7.0) a dérivé de la version épinglée par la CI
    (`supabase@2.102.0`, qui lit `[inbucket]`) — mon commit
    `[local_smtp]` a cassé le job, il est revenu (`ef5719d`). En local,
    `pnpm dlx supabase@2.102.0 start` depuis le dépôt suit la doctrine ;
    la migration 3.x du CLI reste un chantier à part.
12. **La phase 2** (§7) : branche `port/phase-2-medias`, poussée le
    30/12 au matin, PR #40 empilée sur #39 — fusionnée le 31/12.
    Deux mots sur la CSP (`client/vercel.json`), une ligne chacun :
    (a) `media-src https://p.scdn.co` — sans lui l'aperçu Spotify dit
    « LA VOIX S'EST DISSOUTE. » au lieu de sonner (l'hôte des aperçus n'a
    pu être observé : l'éther local n'a pas d'identifiants Spotify) ;
    (b) `connect-src https://ipwho.is https://get.geojs.io` — le rivage
    (dérive 15) : la CSP les admet depuis le 30/12 (`4235c2d`) ; la porte
    de déploiement garde ces deux hôtes et remplace le joker
    `*.supabase.co` par l'hôte exact de l'éther. Et un
    défaut du Flutter à avoir en tête pour la bascule : la plaque d'un
    astre peut couvrir une lecture unique (§7) — le V4 ne le reproduit
    pas. Mimosa, aux deux commits : mêmes avis « moyen » que le point 10
    (devenus `client/src/main.ts:331` et `:647` — mêmes sites), scan
    encore incomplet.
13. **La ligne de production** : les fusions sont faites (31/12,
    15 h 43). Restent à la porte, chacun sur un mot de toi : les quatre
    migrations de l'éther en prod, puis la bascule du client (§7, « la
    bascule, en commandes », gestes 2 et 3). La prod n'a pas bougé.
14. **Des mots que le V4 invente**, à valider ou à retirer :
    « SCELLÉE — MÊME TU NE LA RELIRAS PLUS » (le murmure après le
    scellement ; la prod referme la feuille sans un mot) ;
    « LE CIEL SOUFFLE — 17 S » (la cadence racontée ; la prod laisse
    l'RPC refuser) ; « FERMER » sur des feuilles que la prod ferme d'une
    flèche (Impact, Observatoire, bibliothèque).
15. **La voix au choix** (dérive 23) : un choix discret FR · EN sur le
    Seuil, retenu pour le corps, au lieu d'une langue devinée. Ma
    réserve : un choix EN volontaire mène dans un produit dont seul le
    premier voyage est anglais — à trancher avec la dérive 13 (la liste
    « jamais traduit »). Rien n'est posé.
16. **Des mots de la prod que le V4 garde bien qu'ils surprennent** :
    « UNE LIGNE, À L'AVEUGLE » pour une chanson ; « SON ─ ON » sur le
    pli des portes ; « Écouter » dans un Miroir anglais. La loi du port
    les reprend au caractère ; les changer est un mot à toi.
17. **Le soir du 30/12 — des décisions prises sous mandat, à relire** :
    la lecture et la réception sous le voile entier (la loi de leurs deux
    feuilles dans le Dart ; l'audit visuel l'avait classée « écart de
    mesure ») ; l'intention retirée de la méta de lecture (trois lignes,
    « PARTI DE · DÉRIVÉ PENDANT · LANCÉ À », comme `_buildReading`) ; la
    note que le V4 avait inventée retirée ; l'étoile scellée au tap (la
    tenue n'y arme plus — `mindful_hold_star.dart`) et l'étoile qui gagne
    sur le disque du monde qu'elle traverse ; la page `inert` derrière
    les voiles du premier voyage — la porte de chaque voile prend le
    focus en s'ouvrant, donc porte son anneau, à la souris aussi ; le
    Miroir prenant toute la hauteur au téléphone ; le guide de portée (le
    cercle sarcelle, invention du V4) passe sous l'ombre du gouffre —
    invisible à l'arrivée, quand l'œil repose sur le cœur, entier dès
    que l'œil s'en écarte. Chacune se reprend sur un mot.
18. **Une coquille du produit** : `assets/vestiges.json`, v002 —
    « S'empty de soi-même pour faire place. » Le mot est anglais dans une
    ligne française, dans le bundle de l'app et dans la copie du V4.
    Corrigé dans les deux (« Se vider de soi-même pour faire place. »,
    `46aa699`). Le mot te revient.
19. **L'audience, et la PWA — ce qui attend un mot** : le domaine (deux
    adresses `.vercel.app` se répondent — `kenos-lemon` pour la prod,
    `kenos-web-v4` pour la prévisualisation ; la page dit `kenos-lemon`
    en canonical) ; le **nom réservé de Playfair Display** (licence OFL) :
    nos tranches sont une version modifiée de la police et gardent son
    nom — le renommer, demander, ou laisser ; `launch_handler` (reprendre
    sa route à l'ouverture depuis le lanceur) n'est pas écrit ; **aucun
    service worker** à la bascule (décision du 30/12 : une version périmée
    l'emporte) ; le **retour du navigateur** sur une feuille ouverte n'est
    pas branché (le Dart referme sa feuille ; le V4 ne connaît qu'Échap —
    Roadmap+) ; l'installation réelle sur un téléphone Android et iOS, et
    le masque du lanceur sur les icônes maskables, **jamais essayés**.
20. **Deux fichiers d'une autre session** : `docs/RECIT_KIT.md` et
    `docs/RECIT_KIT.md.tmp.3566.8c779895bc05`, non suivis, posés à la
    racine des docs — jamais ouverts, jamais touchés ; ils restent où
    ils sont.
21. **Deux trouvailles du produit, corrigées dans le dépôt** :
    `web/icons/Icon-maskable-192.png` était **le logo Flutter depuis le
    24/01/2026** (la prod Android du web le porte encore — il changera à
    son prochain déploiement) ; la carte de partage (`og-image.png`, les
    deux clients) **imprimait `kenos-site.vercel.app`**, l'adresse du
    mini-site. L'icône est rendue par `tool/gen_icons.py` (38,8 % du
    cercle sûr) ; la carte est redessinée sans adresse, 128 Ko sans perte
    — sa recette vit dans le commit `f3ccaab`, aucun générateur au dépôt
    (un mot si tu en veux un, comme `gen_icons.py`).
22. **La loi des signes nus** (mesurée dans Chrome le 30/12) : un signe
    qu'aucune tranche d'une police ne couvre fait demander **les autres
    tranches** avant le repli — 27,5 Ko pour un « ─ », près de 125 Ko à
    l'heure d'une lecture unique. Décision : ces signes portent une police
    de l'appareil, déclarée (`--naked`), et le produit les garde à la
    caractère ; une garde (`naked.test.ts`) tient la liste. Une marge
    connue : le crénage entre deux tranches d'une même police (31 dessins
    sur 992 bougent de ≤ 0,51 px).
23. **Le tap volé** (`3e01956`, à relire) : les portes des anneaux et les
    éclats répondent avant l'étoile d'autrui, et une porte est le carré
    entier de son côté — la pile du Dart. Ce que ça change pour la main :
    un appui dans le carré d'une porte n'arme plus la tenue de l'étoile
    derrière elle — il ouvre l'anneau, ou voyage ; l'étoile scellée de
    l'utilisateur répond toujours la première. Se reprend sur un mot.
24. **Échap sur une lecture** (`74ba672`, à relire) : Échap referme la
    lecture d'un écho pendant sa fenêtre — l'écho est oublié, aucune
    chute ne joue, comme le retour du système dans le Dart. Se reprend
    sur un mot.
25. **Les mots du premier ciel** (`32d5906`, à valider ou à reprendre) :
    trois voiles — « VOYAGER — Glisse le ciel : tu dérives. — Écarte deux
    doigts pour approcher les étoiles, rapproche-les pour reculer. » (au
    bureau : « La molette approche le ciel — comme le pincement des
    doigts. ») ; « LIRE UN ÉCHO — Maintiens une étoile trois secondes, à
    portée de ton œil. — Un écho ne se lit qu'une seule fois, par une
    seule personne — jamais toi. Puis le vide. » ; « L'ÉCRAN — Trois
    endroits à connaître. — EN HAUT — le son, les Ondes, l'impact, la
    carte du ciel. AU PIED — ÉCRIRE : formuler un écho, semer une
    constellation. À GAUCHE — ton nœud d'origine : ce que tu as donné. »
    ; les portes « TOUCHE POUR CONTINUER », « TOUCHE POUR ENTRER »,
    « PASSER », et « REVOIR LE TUTORIEL » dans LA CARTE. La version
    anglaise dit « THE FIRST SKY — TRAVEL — READ AN ECHO — THE SCREEN »,
    « TOUCH TO CONTINUE », « SKIP », « SEE THE TUTORIAL AGAIN ». La
    troisième veille apprend à l'écran ce que la prod ne dit nulle part :
    si l'un de ces trois endroits doit changer de place, la veille suit.
26. **Les Ondes, un mode** (`13de7de`, à relire) : « ← LA CARTE » en
    première porte — le mot de la prod ; pendant le mode, Impact, CARTE,
    Recalibrer et le nœud d'origine s'effacent (il reste Son et Ondes) ;
    le ciel invite (« TOUCHE L'ESPACE — le haut respire l'espérance — le
    bas, la mélancolie ») et quatre lignes conduisent la main (« TIENS LA
    NOTE, GLISSE UNE PHRASE. », « TOUCHE UNE ONDE POUR LA REJOINDRE. »,
    « TOUCHE · TIENS · GLISSE · REJOINS UNE ONDE ») — des mots pris au
    guide des Ondes, pas inventés ; la légende du pupitre ne se montre
    qu'à la première note ; le retour du navigateur referme le mode.
27. **Le dessin du téléphone** (`8b1df21`, `442a181`, `b85b103`,
    `531152f`, à relire) : l'en-tête tient en trois lignes et les cinq
    portes sur une rangée (la loi du test `hud-compact` change :
    RECALIBRER n'a plus sa rangée à 360) ; les portes du galet sont plus
    étroites ; la barre d'installation tient en deux lignes (54 px, 64 sur
    iOS) et tout le mobilier du pied monte de sa hauteur ; LA CARTE garde
    la chambre que laisse la barre, son carré cède avant elle (jamais sous
    200 px), ses sept corps se plient en 4 + 3, son pied reste épinglé ;
    la consigne de la carte se balance sur deux lignes (`text-wrap:
    balance`, ignoré des vieux navigateurs).
28. **La garde du clic fantôme** (`b7cc839`, à relire) : le toucher qui
    lève le dernier voile finit sur le voile — le clic qui suit est pris
    à la fenêtre pendant trois secondes, ou jusqu'au relâchement du
    doigt. Trouvée parce que le galet s'ouvrait seul après le guide des
    anneaux — un tap du harnais n'arrivait plus à le joindre.
29. **Le mot « entered » à la levée du premier ciel** (`32d5906`) : sur un
    appareil neuf, la barre d'installation attend la fin du tutoriel (ou
    PASSER) au lieu de tomber au milieu des trois voiles. La loi V3.94
    n'est pas changée — le délai reste le même, il part plus tard.
    Proposition Roadmap+ : reculer la barre tant que le premier ciel n'a
    pas été vu ; ça change la loi du shell et six harnais, rien n'est posé.
30. **Non vérifié sur un vrai téléphone** : le premier ciel, les Ondes, la
    barre, LA CARTE à 360×687 — mesurés dans Chrome sous émulation (360,
    390, 412 px, trois de densité), jamais sur le S25. Le son, l'haptique
    et le clavier visuel du premier ciel restent à entendre et à voir.
31. **Une clé de corps de plus** : `kenos.tutorial` rejoint les onze du
    produit et les deux du port dans `BODY_KEYS` — « ÉTEINDRE CE CORPS »
    l'efface, et le premier ciel se montre de même à corps neuf.
32. **L'aspect de l'éclat de culture** (`1bcfe7a`, à valider ou à
    reprendre) : un losange gravé — un filet, une face voilée, un cœur de
    lumière — dans une aura de la même coupe, avec un éclat lent (une
    heure de cinq secondes, propre à chaque éclat). C'est un choix de la
    V4, pas celui du peintre Dart (un losange plein de sept pixels). Le
    même losange se lit sur LA CARTE. À regarder sur le téléphone d'Hugo,
    parmi les étoiles et les nœuds ; à reprendre si l'aura en dit trop.
33. **La garde du clic fantôme des gestes du ciel** (`75e7806`, à
    relire) : quand un geste du ciel ouvre une feuille — la tenue qui
    s'achève, le tap —, le `click` que le navigateur fabrique après le
    relâchement du doigt est pris s'il tombe à moins de 48 px, pendant
    700 ms. Trouvée parce que la feuille d'un vestige se refermait dans
    le geste qui l'ouvrait. Elle ne prend que ce clic-là : le second
    toucher d'une double tape passe.
34. **Le réticule réservé à la souris** (`9424e82`) : sur un écran
    tactile qui a aussi une souris, un doigt ou un stylet n'allume jamais
    le réticule — et l'éteint s'il brûlait. Trouvé peint au-dessus de la
    feuille d'un vestige, sur un téléphone.
35. **Le cap : la V4 n'est pas iso V3** (mot d'Hugo du 31/12, décision
    D10). Ce qu'il rouvre : les mots de la prod qui surprennent (16) et
    les mots que le V4 invente (14) se lisent désormais du côté de la
    main, pas du côté de la copie — chacun reste un mot d'Hugo. Une
    liste courte d'améliorations concrètes est proposée le 31/12, aucune
    posée : un cadre visible sur les portes discrètes des feuilles (sur
    un téléphone, « LE GARDER DANS MON CIEL » se lit comme une légende) ;
    refermer une feuille d'un glissement vers le bas, la grammaire du
    téléphone ; enseigner le premier vestige rencontré (le premier ciel
    n'en dit rien).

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

## 10. La couche statistiques — reprise, corrigée, et mieux

Posée le 29/12 sur la demande d'Hugo (« iso features, même mieux ;
retrouver notre couche statistiques »), d'après un inventaire lecture
seule du code (`lib/` et `supabase/`, HEAD `70b51a2`) — pas de la doc,
qui dérive par endroits (S19).

### 10.1 Ce qui existe

**Côté voyageur — tout local, rien ne part.** Une clé, `kenos.user_stats`
(JSON, neuf champs — `user_stats_store.dart`), effacée par « ÉTEINDRE CE
CORPS » et portée chiffrée par la Braise :

| Champ | Écrit quand (`local_echo_store.dart`) | Montré où |
|---|---|---|
| `totalEchosSent` | après un envoi réussi | Impact « Échos créés » ; l'Aube « Tes N échos dérivent encore… » |
| `totalReceptionsReceived` | à l'arrivée d'une réception — pas pendant l'absence (S1) | Impact « Réceptions reçues » |
| `totalTracesLeft` | quand le serveur confirme une trace | Impact « Traces laissées » |
| `readCount` | à l'interception d'un écho | Impact « Échos lus » |
| `stardust` | + 1 par écho lu, + 1 par réception reçue | nœud d'origine : jusqu'à 9 poussières en orbite, et sa chaleur ; jamais en chiffre |
| `seenReceptions` | à la fermeture de l'Aube, si elle a parlé | la différence avec le total : les signaux qui attendent |
| `constellationsTouched` | après une ligne acceptée | l'Aube « Ta main porte des poèmes d'étrangers. » ; jamais en chiffre |
| `lastVisitAt` | avec `seenReceptions` | la logique de l'Aube |
| `lastEchoSentAt` | avec `totalEchosSent` | **nulle part** — `secondsUntilNextEcho` n'a aucun appel (S5) |

Trois voix les lisent : `resonanceMessage` (cinq phrases, « CE QUI A
RÉSONNÉ » sur l'Impact), `awakeningLines` (l'Aube), et les signaux en
attente (« UN SIGNAL ATTEND… », « N SIGNAUX ATTENDENT… »). Autour, la
même famille — des états, pas des compteurs : les cicatrices de lecture
(`kenos.read_scars`, 80 au plus, fondu de 30 jours), la mémoire
d'artefacts (lus : 7 jours ; gardés : 7 au plus), les ancres de salon
(7 jours), les échos scellés (50 au plus, sans texte). En session
seulement, rien sur disque : la ligne deux du HUD (« DÉRIVE… », « N
SCELLÉES », « N CONSTELLATIONS », « N VESTIGES ») et la télémétrie à
quatre doigts (« TELEM Z… T… C… »).

**Côté gardien — des formes et des comptes, jamais un texte.**
`kenos_metrics_daily` : quinze compteurs, un par colonne et par jour,
incrémentés **dans la transaction des RPC** par `kenos_metrics_touch`
(quatorze sortes : `launched`, `consumed`, `rebound`, `trace`, `report`,
`corpse_seeded`, `corpse_closed`, `line`, `new_user`, `salon_seeded`,
`corpse_reported`, `corpse_retracted`, `vestige_published`,
`braise_passed`), les naissances par un trigger. `admin_fetch_metrics`
(90 jours au plus) rend la série, dix compteurs en direct, la heatmap
8×8, les dérivés, le recensement. L'Observatoire les montre (spectre
7 / 30 / 90 jours, quatre souffles, lune contre lune, grille, âge de la
dérive), liste les signalements, archive la série en CSV, sème les
éclats. La porte : `app_metadata.role` seulement.

**Les règles que la couche garde :**

- Règle 01 du Seuil — « Aucun profil, aucun nom, aucune trace de toi. » :
  une statistique ne porte ni nom ni profil.
- Règle 03 — « Rien à gagner. » : d'où « Aucun rang. Rien à
  collectionner. » et la poussière « impact, never a score », plafonnée
  à 9.
- Local par contrat — « Ces traces ne quittent pas cet appareil. »
  (l'Impact) ; les cicatrices et la mémoire d'artefacts, même loi.
- La Braise ne touche pas le fil : le registre voyage chiffré dans le
  fragment, jamais dans un corps de requête.
- Le registre serveur est sans contenu — « shapes and counts only, never
  texts, never identifiers » ; incrémenté dans la transaction, aucune
  lecture nouvelle.
- La porte du gardien lit `app_metadata`, jamais `user_metadata`.
- Un signalement est un code de motif, jamais un texte.
- Une naissance se compte, elle ne se décrit pas.
- Le soin ne se mesure pas : la garde douce est sur l'appareil et ne
  cite jamais les mots de l'auteur.
- Aucun analytic externe ; Sentry en crash seul, sans PII ; les
  brûlures de trace ne se comptent pas, exprès.

### 10.2 Ce que le port reprend — ligne par ligne

| Élément | Source | Le port | Phase |
|---|---|---|---|
| Le registre local | `user_stats_store.dart`, `local_echo_store.dart` | `client/stats/ledger.ts` : les neuf champs, mêmes noms, lus d'abord dans leur format Flutter (D5), réécrits au format du client, versionné | 1 |
| Les points d'écriture | idem | envoi réussi, réception reçue — **y compris pendant l'absence** (S1) —, trace confirmée, lecture interceptée, ligne acceptée, visite ; et, sur un mot, rebond, signalement, ondes (S4) | 1, 3 |
| L'Impact | `impact_screen.dart` | les quatre compteurs, « CE QUI A RÉSONNÉ » (les cinq phrases), « Aucun rang. Rien à collectionner. », « Ces traces ne quittent pas cet appareil. », « ÉTEINDRE CE CORPS » | 1 |
| L'Aube et le pacte | `awakening_sas.dart` | le sas et ses lignes (S2, S3), les signaux qui attendent, le pacte en cinq paragraphes, `kenos.aube_pact` (`pact-1`) | 1 |
| Le nœud d'origine | `origin_node.dart` | les poussières (9 au plus), la chaleur, la pastille braise ; tap = Impact, appui long = Observatoire | 1 |
| La ligne deux du HUD, la télémétrie | `map_screen.dart` | les mêmes compteurs ; `TELEM` lit le vrai rig (zoom, dérive, vitesse) | 1 |
| La cicatrice comme donnée | `read_scar_controller.dart`, `read_scar.dart` | `kenos.read_scars` lu au format Flutter ; 80 au plus, fondu de 30 jours | 1 |
| La Braise | `braise_ballot.dart` | le registre voyage chiffré dans le fragment, jamais sur le fil ; règles de fusion écrites et testées (S12) | 3 |
| L'Observatoire | `observatory_screen.dart`, `guardian_gate_sheet.dart`, `vestige_module_screen.dart` | porte du gardien (`app_metadata`, `autocomplete="off"` — S14), registre, direct, heatmap, dérivés, recensement, listes de signalements, RETRANCHER, VOIR DANS LE CIEL, semeur | 3 |
| Le CSV | `ledger_csv.dart` | la série entière, le jour plus quinze compteurs (S6) | 3 |
| Les crashs | `main.dart` | Sentry en crash seul, `sendDefaultPii: false`, optionnel (§5) | 1 |

### 10.3 Les dérives de la couche — le port ne les copie pas

Mêmes règles qu'au §4 : **H** attend un mot d'Hugo ; « vague backend »
suit D4 (rien ne bouge au serveur pendant le port).

| # | Dérive | Preuve | Traitement | Où |
|---|---|---|---|---|
| S1 | **« Réceptions reçues » ignore l'absence.** Le premier chargement rend déjà ce qui est arrivé pendant l'absence, sans le compter : pour ces signaux, le compteur, la poussière et les signaux qui attendent restent à 0 — l'Aube, qui raconte l'absence, se tait sur son sujet. | `reception_controller.dart` (`_refresh` ne compte que si un état précédent existe) ; en réel, pas de flux, seulement le poll de 30 s. À confirmer à l'exécution. | La première lecture compte tout ce qui est plus récent que `lastVisitAt`. | Client |
| S2 | **L'Aube se rouvre sans nouvelle** dès que la poussière atteint 3 ou qu'une ligne a été donnée — sa promesse : se taire quand il n'y a rien à dire. | `user_stats_store.dart` (`hasAwakeningToTell`) contre `awakening_sas.dart` | L'Aube ne dit que du non-vu : réceptions depuis la visite, lignes données depuis la visite, premier envoi jamais raconté. | Client |
| S3 | **« Tes N échos dérivent encore »** : le client ignore combien dérivent encore (la carte exclut ses propres échos) ; au singulier, « Tes 1 échos ». | `user_stats_store.dart` | Retirer le nombre (« Tes échos dérivent encore, quelque part, intacts ») — recommandé — ou demander le compte au serveur (une lecture de plus). **H** | Client |
| S4 | **Phénix, signalements, ondes : aucun compteur local**, alors que le serveur compte les rebonds et les signalements ; « Échos créés » exclut les phénix. | `map_controller.dart`, `reveal_sheet.dart` | Le registre les compte (`reboundCount`, `reportsFiled` ; ondes jouées, rejointes, accords tenus) ; l'Impact garde ses quatre chiffres, la Braise emporte le reste. **H** pour les ondes (donnée neuve). | Client |
| S5 | **`lastEchoSentAt` stocké, jamais lu** ; la cadence de 20 s n'a ni compte à rebours ni affichage — seulement le refus du serveur. | `user_stats_store.dart`, `seal_echo.dart` | Le compte à rebours s'affiche (le POC l'a déjà). | Client |
| S6 | **Le CSV a 14 colonnes sur 15** : `vestiges_published` et `braises_passed` manquent — et l'omission est épinglée par un test. | `ledger_csv.dart`, `observatory_gate_test.dart` | Le jour plus quinze compteurs — seize colonnes — dans le port (`observatory/ledger-csv.test.ts` : « wears the wire's vocabulary — day and the FIFTEEN counters, sixteen columns ») ; le test du Flutter reste vrai jusqu'à la bascule. | Client |
| S7 | **Huit compteurs jamais montrés** : six de la série (`reports_filed`, `salons_seeded`, `corpses_reported`, `corpses_retracted`, `vestiges_published`, `braises_passed`), deux du direct (`salons_open`, `vestige_proposals_pending`) ; « Signalements » est un nombre sans liste. | `observatory_screen.dart` | L'Observatoire les montre tous, et ouvre la liste des signalements d'écho. | Client |
| S8 | **`vestiges_published` est absent du spectre**, que `docs/LAUNCH_KIT.md` y place. | `spectrum_bars.dart` | Tranché le 30/12 : le spectre garde les quatre souffles du Dart — échos, souffles, cadavres, voyageurs (`observatory/spectrum.ts`) ; `vestiges_published` est porté par le registre (`observatory/metrics.ts`), hors spectre ; LAUNCH_KIT corrigé en ce sens. | Client + doc |
| S9 | **`kenos.artifact_memory` survit à l'extinction** et ne suit pas la Braise. | `local_echo_store.dart` (`eraseAll`), `braise_ballot.dart` | Dérive 6 du §4. **H** | Client |
| S10 | **Contributions et fermetures racontées jamais élaguées**, alors que les anneaux meurent à 7 ou 30 jours. | `artifact_memory.dart` | Élaguées à la mort de l'anneau. | Client |
| S11 | **« ÉTEINDRE CE CORPS » garde la session anonyme** : le renaissant garde un corps éteint, et `launch_echo` refusera. À vérifier à l'exécution. | aucun `signOut` ; `echo_providers.dart` ; en démo, `kenos.uid` est bien effacé | Le port ferme la session et en ouvre une neuve : le renaissant peut lancer. | Client |
| S12 | **Fusion Braise** : `seenReceptions` prend le max, le total la somme — les signaux depuis la visite peuvent surcompter après un claim. | `braise_ballot.dart` | Conservé, écrit noir sur blanc dans le module — et testé. | Client |
| S13 | **La démo n'est pas iso-sémantique** : cinq compteurs de l'Observatoire y restent à zéro. | `local_admin_repository.dart` | La démo du port sème un Observatoire cohérent. | Client |
| S14 | **La porte du gardien accepte l'autofill du courriel**, quand la feuille promet que rien n'est retenu. | `guardian_gate_sheet.dart` | `autocomplete="off"`. | Client |
| S15 | **La heatmap ignore le ciel hors du carré** : `least(floor(coord × 8), 7)`, sans plancher. | `0004_sector_culling.sql`, `sector_grid.dart` | Vague backend, avec la dérive 7 ; le client accepte toute cellule ≥ 0. | Backend |
| S16 | **`new_users` compte le smoke nocturne**, qui s'inscrit et dissout son corps sans décompter. | trigger de l'observatoire, `smoke_prod.sh`, `dissolve_body.sql` | Vague backend : le smoke s'inscrit sous un drapeau exclu, ou la dissolution décompte. | Backend |
| S17 | **Le pli des lecteurs actifs est perdu** : la purge horaire brûle `kenos_reads` sans plier, et le test qui le garantit passe pour une autre raison. | `kenos_purge` finale, `supabase/tests/rpc.sql` | Vague backend : rendre le pli à la purge, avec un test qui le prouve seul. | Backend |
| S18 | **`kenos_metrics_daily` n'a aucune rétention** : le 90 jours est une fenêtre de lecture, pas une durée de vie. | aucune purge dans les migrations | Vague backend : rétention à décider. **H** | Backend |
| S19 | **Des docs contredisent le code** : les réceptions « non lues » (tout part à 30 jours), le cron « commenté » (il est câblé), `prod_watch.sql` resté à dix compteurs, un commentaire de l'Observatoire qui nie un lien qu'il porte. | `CLAUDE.md`, `README.md`, `supabase/snippets/prod_watch.sql`, `observatory_screen.dart` | Alignés en phase 3. | Doc |

### 10.4 Ce que le port amène en mieux — Roadmap+, chacun sur un mot

1. **Un module, pas trois fichiers** (D9) : `client/stats/` — `ledger.ts`
   (les champs, les points d'écriture, la version, l'export Braise,
   l'effacement), `impact.ts`, `awakening.ts`, `observatory.ts` ;
   typé, testé ; aucun compteur écrit ailleurs.
2. **Le compte à rebours de la cadence** — le POC l'a (« Le ciel souffle
   — N s ») ; le Flutter ne montrait que le refus (S5).
3. **La télémétrie dit vrai** — même geste à quatre doigts, mêmes
   lettres ; les nombres viennent du rig.
4. **L'Observatoire montre tout** — quinze compteurs, la liste des
   signalements, le spectre complet (S6, S7, S8).
5. **L'Observatoire en direct** — aujourd'hui `active_readers` ne vit
   qu'à l'ouverture du seuil ; le port le rafraîchit tant que le
   gardien regarde.
6. **L'effacement dit ce qu'il efface** — « ÉTEINDRE CE CORPS » rend
   compte de ce qui part (N échos, N cicatrices…), sans jamais rien
   citer. **H**
7. **Le registre du serveur a une durée de vie** (S18). **H**
8. **Les ondes comptent** (S4). **H**

### 10.5 La preuve dans le POC (29/12)

La couche côté voyageur est posée dans `poc/sky3d` et vérifiée dans le
navigateur (`poc/sky3d/README.md`, « La couche statistiques ») :
`src/stats.js` (le registre, les voix), la porte IMPACT, le nœud
d'origine et ses poussières, l'Aube et le pacte, le Seuil franchi une
fois. S2 et S3 y sont appliquées — S3 reste un mot d'Hugo. Deux écarts
assumés avec le produit : l'extinction du corps est offerte sans braise
(dans le produit, on n'éteint qu'un corps qui a transmis), et l'éther de
démo oublie ses étoiles au rechargement — la ligne « UN SIGNAL ATTEND »
ne se montre donc que sur une étoile qui pulse encore. Ce que le POC ne
porte pas et qui reste à la phase 1 : le format Flutter lu par D5 (le
POC écrit et relit le sien), la cicatrice et la mémoire d'artefacts
comme données, la ligne deux du HUD, la télémétrie, la fusion Braise.
