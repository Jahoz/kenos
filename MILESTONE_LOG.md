# Milestone Log

Format ligne:

`YYYY-MM-DD | projet | milestone | scope livré | next stop condition`

---

## 2026-10-20 - kenos - Durci pour le jour J : l'e2e tourne vraiment, les crashes seront vus

- **PWW-04** (vague WW du portfolio-os, go Hugo 20/10 ; lancement cible
  le 9/11) — le durcissement structurel qui vaut quelle que soit la date :
  - **E2e réel en CI** : le job « migrations + pgTAP » se terminait par un
    `bash -n` — un contrôle SYNTAXIQUE. La régression V3.11a
    (constellations vides en PROD, CI verte) avait été attrapée par un œil
    humain, pas par la CI. `scripts/e2e_local.sh` (la boucle
    bouteille-en-mer complète : deux anonymes, triche mesures, salons)
    s'exécute maintenant DANS ce job, sur la stack déjà debout (aucune
    collision de ports), après pgTAP ; stack muette = sauté avec la raison
    affichée en warning — jamais un `bash -n` à la place.
  - **Crash reporting** : `sentry_flutter` 9.30.1 (la 10 exige Flutter
    ≥3.44, le projet épingle 3.41.6), initialisé au boot AVANT tout le
    reste, `appRunner` embarquant tout le démarrage dans la zone de
    capture. DSN par `--dart-define=SENTRY_DSN` — absent (tout build
    local, toute CI) : no-op propre, zéro réseau. Crash et rien d'autre :
    pas de tracing, pas de sessions, `sendDefaultPii = false`. Geste
    restant côté Hugo : créer le projet Sentry, poser le secret GitHub
    `SENTRY_DSN` et la ligne dans `.env.cloud` (le Makefile `deploy-web`
    transmet déjà chaque entrée en `--dart-define`).
  - **Racine rangée** : 6 captures + le dernier log sights (28/09)
    archivés dans `docs/assets/` (v380-arrival + hold_state = matière
    kit), `/*.png` et `/sights_log*` ignorés à la racine, octets
    identiques aux sauvegardes (sha vérifiés).
  - **Branches jugées** : `audit-2026-09-23`, `audit-pur`,
    `ia/8445cdf4-j-aimerai-voir-passer` (les trois mergées dans main)
    supprimées ; `wip/sauvegarde-0810` supprimée (locale + origin) — son
    contenu entier était exactement les 10 fichiers wip de la racine,
    préservés dans ce chantier sous meilleure forme.
- **Doc alignée sur ce qui existe** : `make prod-sow` est RETIRED
  (arbitrage Hugo 29/09) — CLAUDE.md et LAUNCH_KIT.md le disaient encore
  actif ; le kit de lancement parle maintenant des vestiges comme
  nourriture du ciel.

2026-10-20 | kenos | durcissement jour J (PWW-04) : e2e réel en CI + Sentry no-op-safe + racine rangée + branches jugées + doc alignée | ci.yml, main.dart, pubspec, docs/assets/, MILESTONE_LOG né | stop : PR vague/WW-04 attend le go ; geste Sentry (projet + secret SENTRY_DSN + .env.cloud) côté Hugo

---

## 2026-10-13 - kenos - Le quintuple smoke-prod : cinq nuits vertes d'affilée (consigné le 20/10)

- Les nuits du 01/10 au 08/10 avaient ouvert **8 issues** « smoke prod
  FAIL » : le smoke exigeait de la landing un 301 vers l'app, une
  posture que le site avait quittée. Le fix 97a1003 (08/10, « the
  landing lives — smoke watches what it IS ») a appris au smoke à
  regarder ce qui existe — les 8 issues fermées le soir même.
- Depuis : **vert chaque nuit**. Le run du **13/10 05:42:19Z** (run
  38352763606, 29 s, `41 ✓ / 0 ✗`) est le **cinquième vert
  consécutif** — la preuve que le fix tient, pas un accident isolé.
- Au moment de la consignation (20/10), la série est à **12 nuits
  vertes** d'affilée (dernier run : 20/10 05:39Z, 26 s). Le veilleur
  fait son métier : ce que V3.11a avait enseigné à un œil humain, le
  smoke le voit maintenant chaque nuit.

2026-10-13 | kenos | smoke-prod : 5e nuit verte consécutive (05:42Z, 29 s, 41 ✓ / 0 ✗) après 8 échecs corrigés par 97a1003 | série à 12 verts au 20/10 | stop : aucune — le cron veille

## 2026-10-21 - kenos - La révélation lit, le backlog respire (PR #26 + #27, gabarit Sentry)

- **PR #26 — V3.91 « reading reads, fate decides after »** : la
  simplification du flux de lecture arbitrée par Hugo le 10/10.
  Le panneau de lecture ne porte PLUS que le texte, son voile et son
  compte à rebours ; le destin (RELANCER / REPOSER / signaler)
  se décide APRÈS la dissolution. La suite reveal_fall a été
  réalignée en 4 fix (le phénix voyage le vrai éther démo, le
  rideau se pompe avant le verdict, la garde 2 s du store se
  franchit, le refus laisse aussi une chute).
- **PR #27 — le backlog corpus entier** : d04b89a, un `;` dans un
  commentaire découpait le fichier à la moitié — le corpus charge
  maintenant en entier via filemulti.
- **1c55f62 — gabarit Sentry** : `#SENTRY_DSN=` commenté dans
  env.cloud.example (télémétrie crash seulement, absent = no-op,
  rien d'autre collecté — la loi tient).

2026-10-21 | kenos | V3.91 reveal simplifié + backlog corpus entier + gabarit Sentry (PR #26, #27, 1c55f62) | 526 tests verts, analyze 0 | stop : none — la chasse au saut en arrière reste ouverte

## 2026-10-25 - kenos - La télémétrie réparée : le HUD V3.92 compile, la chasse au saut en arrière continue

- Le wip nocturne du 25/10 (HUD de diagnostic V3.92) était né cassé :
  sept champs d'état déclarés dans _ParallaxStarLayerState alors que
  _MapScreenState les référence — la suite entière ne compilait plus.
  Réparé dans la journée : champs remontés au plus près de _camera,
  les deux champs morts (_telemetryPrevAt, _telemetryWord) TRANCHÉS
  (retirés — le HUD n'a pas besoin d'une mémoire, il lit les deltas
  à chaque rebuild), analyze 0 + 526 tests verts.
- **Le HUD reste** : tap 4 doigts sur la carte → la ligne HUD affiche
  les deltas Z (zoom) / T (tilt) / C (centre caméra) depuis la
  dernière lecture. Au prochain saut en arrière, le coupable se
  nomme lui-même — la 5e correction sera chirurgicale.
- **V3.92b au passage** : le hover de « SIGNALER CE POÈME » ne
  claque plus pleine largeur (Align + wrap, le geste civique reste
  discret). Déployé (kenos-efkgvmmql).

2026-10-25 | kenos | HUD télémétrie V3.92 réparé (compile, 526 verts) + hover signaler discret | outillage de diagnostic, aucun test exigé | stop : la lettre du coupable (Z/T/C) lue par Hugo au prochain saut

## 2026-10-29 - kenos - CCC-04 : le balayage dit son nom — le ciel est immobile, le boot démo était mort

- **La contradiction** (PRÊT le 25/10 vs « animation persiste » 27-28/10)
  balayée à la mesure, pas au ressenti : le ciel au repos est IMMOBILE —
  déployé (81 s, 119 deltas, max 0,5 px) comme local démo (55 s, 83
  deltas, max 0,6 px), zéro renversement de direction. Protocole et
  chiffres : `docs/ANIMATION_SWEEP_CCC-04.md`.
- **Non-lieu honnête sur le geste** : dans le navigateur outillé, aucun
  pointeur (souris/molette/touch) n'atteint le canvas Flutter — pan et
  pinch restent injugés ici. Le HUD V3.92 (4 doigts) reste l'outil prévu ;
  la PR porte la liste à cocher Z/T/C pour qu'Hugo lise enfin la lettre
  du coupable. Seul site code restant capable d'un saut périodique :
  `TravelCamera.attach` re-clampe zoom+centre quand le viewport oscille
  (barre d'URL mobile) — le HUD le dirait (Z et C ensemble).
- **Trouvé à la place, corrigé** : le boot sans SENTRY_DSN crachait
  « DSN is required. » avant le premier cadre (sentry 9.30 jette sur
  DSN null — le « no-op absent » promis par PWW-04 n'a jamais existé).
  Depuis le 20/10, la PWA démo locale et tout `make dev-local`
  mouraient au boot ; seul le déployé vivait (DSN dans .env.cloud).
  Garde posée dans `main()` (sans DSN → `bootstrap()` direct),
  preuve épinglée par `boot_sentry_guard_test.dart`.

2026-10-29 | kenos | balayage CCC-04 : repos immobile (déployé+local), saut non reproduit faute de geste traversant, question Z/T/C posée ; fix boot sans DSN + test | PR vague/CCC-04 | stop : la case cochée par Hugo (Z+C / T / rien) décide de la 5e correction

## 2026-10-31 - kenos - La ligne du temps J-9 → J-0 posée dans le kit (PFFF-05)

- **Le constat** : à J-9 du lancement (09/11), les trois gestes humains
  vivaient dispersés — la lettre Z/T/C dans
  `docs/ANIMATION_SWEEP_CCC-04.md`, le semis J-0 au § 1 du kit, la
  diffusion aux §§ 4–6. Rien ne disait « qui fait quoi quand » sur une
  seule ligne du temps.
- **La section 1bis** (`docs/LAUNCH_KIT.md`) : une entrée par jour qui
  compte — J-9 la lettre (Hugo, au prochain saut visible), J-8 la
  décision qu'elle déclenche (5e correction ou statu quo, les trois
  issues dites : viewport / parallaxe capteur / étoiles), J-7→J-2 les
  préparatifs doux, J-1 la veille au calme (fenêtre dernière de la
  correction, smoke nocturne), J-0 le semis + prod-check + diffusion.
  Chaque ligne : qui, quoi, le renvoi à sa section — zéro duplication.
- **Le calendrier réconcilié en une phrase** : 09/11 est un LUNDI —
  l'artefact du jour naît seul à 06:45 UTC (§ 3), et les fenêtres
  Show HN / presse (mardi/mercredi, §§ 4–5) suivent le semis du matin
  exactement comme le § 1 l'avait arbitré (« juste avant l'afflux »).

2026-10-31 | kenos | ligne du temps J-9 → J-0 posée au § 1bis du kit (PFFF-05, vague FFF de portfolio-os) : lettre → décision → semis J-0, reliés sans duplication | docs/LAUNCH_KIT.md, MILESTONE_LOG | stop : PR vague/FFF-05 attend le go ; la lettre Z/T/C reste LE geste en attente (A-9)

---

## 2026-12-01 - kenos - J+22 : le journal reprend après le lancement

- **Le lancement du 09/11 est passé** (J-0 : semis du matin, prod-check du
  kit) — le journal s'était arrêté à J-9 (31/10) : cette entrée referme
  l'écart et reprend le fil.
- **La prod est monitorée et verte** : smoke-prod vérifié au 29-30/11 (le
  run du 30/11 17h15 vert entre deux murs de facturation GitHub Actions —
  la panne était ailleurs, pas dans kenos). Aucune 5ᵉ correction déclenchée
  depuis J-8 : les trois issues dites (viewport / parallaxe capteur /
  étoiles) n'ont pas requis de geste.
- **Ce qui reste ouvert** : la lettre Z/T/C (Show HN / presse, A-9 de la
  vague) n'est pas partie — le produit vit, la diffusion attend son geste.

2026-12-01 | kenos | journal post-lancement J+22 : lancement passé, prod monitorée verte, la lettre Z/T/C reste le geste ouvert | MILESTONE_LOG | stop : lettre Z/T/C à la décision d'Hugo (PEE-22 derrière elle)

---

## 2026-12-15 - kenos - La promesse dit vrai : le retour entre dans la voix (écrivains/poètes v1)

- **La décision** (Hugo, 15/12) : avant tout recrutement, améliorer le
  produit pour la cible écrivains/poètes — contrainte, retour, trace qui
  reste. Consignée telle quelle dans `docs/ECRIVAINS_V1.md`, avec la note
  des trois points qui touchent une loi écrite (l'oubli de V3.54, la
  fenêtre de 7 j de l'anneau, le délai médian de lecture) et attendent
  son arbitrage avant construction.
- **La contradiction levée** : la vitrine (FR et EN) disait « pas de
  retour » en trois endroits, le Seuil et le Miroir de l'app aussi —
  alors que le produit porte la réception et la trace (README, « la
  bouteille à la mer »). Règle 01 : « aucune trace de toi […] n'a pas de
  réponse — tu sauras seulement qu'on l'a lu » ; souffle du Miroir :
  « TU SAURAS QU'ON T'A LU » ; « gratuit » entre dans le hero. Des mots
  seuls, FR et EN via `KenosVoice.pick`, zéro mise en page.
- **Tampon** : `kSkyLawStamp` → V3.93, pour juger le bundle déployé.
- **Hors périmètre** (Roadmap+) : bouton d'entrée répété, captures de
  l'app sur la vitrine, titre du HUD sur un ciel vide, barre
  d'installation, atelier en première ligne.

2026-12-15 | kenos | la promesse dit vrai : vitrine + Seuil + Miroir disent le retour (FR/EN), « gratuit » dans le hero, v1 écrivains/poètes consignée | PR vague/OOOO-promesse-dit-vrai (GO direct d'Hugo le 15/12, hors vague — aucune vague posée ce jour) | stop : la PR attend la fusion d'Hugo ; puis `make deploy-site` + `make deploy-web` (V3.93) ; verdict sur capture PWA pour la règle 01 (une ligne de plus au Seuil)

---

## 2026-12-15 - kenos - L'accueil : un visiteur neuf n'ouvre plus sur un désert (pas 2, écrivains/poètes)

- **Le constat** (diagnostic externe du 15/12, reproduit sur capture
  AVANT réparation, à 390×844 et 1280×800, build de `main` 514d3fa) :
  la barre d'installation se posait avant tout geste (2,5 s / 8,5 s) et
  recouvrait la porte `ENTRER` du Seuil, puis le bouton du pacte ; le
  pacte se lisait par une ligne à la fois (fenêtre de 60 px sur
  téléphone, 56 px sur bureau, première ligne coupée en pleine
  hauteur) ; l'entrée d'écriture était un cercle sans mot ; et le HUD
  ouvrait sur « 0 ÉCHOS », y compris le temps du premier chargement.
- **Le titre du HUD** n'ouvre jamais sur un zéro : ciel sans lisible →
  l'invitation ; premier regard en route ou en échec → le mode seul ;
  le compte sinon. Les signaux gardent la priorité. FR constant.
- **La barre d'installation** : l'horaire décide QUAND, l'entrée décide
  SI. Première visite → la barre attend le pacte accepté (ou l'arrivée
  sur le ciel sans pacte en attente). Pacte qui attend → la barre se
  range et retient, même déjà posée. Voyageur de retour → l'horaire
  d'aujourd'hui, à l'identique. L'app parle à la coque par deux
  `CustomEvent` (`lib/core/utils/shell_word.dart`, premier interop JS
  de `lib/`, import conditionnel, zéro dépendance) : la coque ne peut
  pas lire le pacte, chiffré par le plugin dans le stockage sécurisé.
- **Le pacte** : quand il attend, ses termes prennent la place du vide
  (souffles 5:2:3 → 1:1:1, termes 10). Fenêtre de 60 → 467 px sur
  téléphone, 56 → 380 px sur bureau : le texte se lit en entier, sans
  défilement.
- **Le galet** : il dit son nom, « ÉCRIRE » (« WRITE » au premier
  parcours), en Space Mono au-dessus de l'anneau, au style des portes
  du HUD. Il lève deux actes d'écriture — formuler un écho, semer une
  constellation : le mot dit vrai pour l'un comme pour l'autre.
  L'anneau garde ses 46 px et sa place.
- **Tampon** : `kSkyLawStamp` → V3.94. `kAubePactVersion` inchangé (les
  termes n'ont pas bougé, seulement la pièce où ils se lisent).
- **Hors périmètre** (noté, non fait) : la vitrine (bouton d'entrée
  répété, captures de l'app, atelier en première ligne), les trois
  amorces de trace, l'invitation du lundi, les mesures de cohorte, le
  resemis du ciel. Piste laissée : après l'entrée, la barre se pose
  toujours sur la bande du bas — elle recouvre le galet jusqu'à sa
  fermeture, comme avant.
- **Mots arbitrés par Hugo** (15/12, « je suis tes préférences ») :
  l'invitation du HUD dit « LE CIEL ATTEND TON ÉCHO » — une présence,
  jamais un ordre (déjà proposé : « À TOI D'ÉCRIRE » ; variante écartée
  « LE VIDE ÉCOUTE ») ; le galet dit « ÉCRIRE » (écarté : son nom
  d'origine, « OUVRIR LES PORTES »).

2026-12-15 | kenos | l'accueil : le HUD n'ouvre jamais sur un zéro, la barre d'installation attend le pacte, le pacte se lit en entier, le galet dit son nom — V3.94 | PR vague/OOOO-accueil (GO direct d'Hugo le 15/12 : « ouvre le pas 2 ») | stop : la PR attend la fusion d'Hugo ; puis `make deploy-web` (V3.94) ; verdict d'Hugo sur capture PWA (HUD sur un ciel vide en LIAISON, pacte, galet, barre après l'entrée)

---

## 2026-12-15 - kenos - L'atelier passe avant les territoires (pas 3, écrivains/poètes)

- **Le geste** : une troisième section, « L'atelier » / « The workshop »,
  entre la mécanique (02) et l'univers. Elle dit la constellation (une
  ligne chacun, à l'aveugle, la précédente seule visible), le salon (un
  anneau pour un groupe qu'on choisit, le lien montré une seule fois,
  invisible sur la carte tant qu'il est ouvert, la plateforme ne sait
  jamais qui est invité) et la vie de l'anneau (quatre à sept lignes,
  une par main ; refermé, un artefact public, re-lisible une lune ;
  jamais refermé, sept jours, et le lien meurt avec lui). Elle parle aux
  animateurs — « tu animes un atelier ? sème un salon » —, porte la porte
  du hero et ferme sur la ligne rouge : un écho intime ne voyage jamais
  en cercle clos. Classes et jetons déjà présents, zéro règle CSS ajoutée.
- **Vérité vérifiée à la source** : `target_lines between 4 and 7`
  (`20260901110000_constellations.sql:24`), une ligne par main (clé
  `constellation_id, contributor_id`, `KENOS_ALREADY_CONTRIBUTED`), purge
  des ouverts à 7 jours (`20260919100000_braise_passage.sql:316`), des
  refermés à 30. Précision de copie : seul le **salon** est invisible sur
  la carte tant qu'il est ouvert (`20260905_constellation_salon.sql:401`)
  — un anneau ouvert ordinaire y apparaît, métadonnées seules
  (`20260901110000_constellations.sql:180`). La section attache donc
  l'invisibilité au salon, pas à tout anneau.
- **Les kickers suivent** : L'univers et tout ce qui suit passent de
  03–09 à 04–10, FR et EN. `sky.js` repère le Seuil par le numéro de son
  kicker pour sa poussée de Polaris : la clé suit, `05` → `06`. Prouvé
  sous Playwright avec une copie instrumentée de `sky.js` (rien dans le
  dépôt) : l'observateur du ciel part sur « 06 / Le seuil » et pousse
  l'effet à cet instant, ni au chargement ni sur `05`. La carte
  TERRITOIRE 04 reste ; elle renvoie à la section en une phrase.
- **Vérifié** (vitrine servie en local sur :4307, Playwright) : FR et
  EN, 390×844 et 1280×800 — zéro erreur console, 10/10 sections
  révélées, pas de débordement horizontal, le ciel tourne et respire,
  la porte de l'atelier est celle du hero (texte, classe, lien), le
  renvoi mène à `#atelier`. Repères servis dans les deux pages : « La
  main tendue », « gratuit, sans compte », « pas de fil », « tu sauras
  seulement qu'on l'a lu » ; « The offered hand », « free, no account »,
  « no thread », « you will only know it was read ». Captures sous
  `build/captures/atelier/` (ignoré).
- **Bug voisin, non touché — à arbitrer** : les effets que les sections
  invoquent ne se jouent pas à leur vitesse. `tReal` avance en secondes
  (`site/sky.js:737-740`) et `dur` est en millisecondes (`:715`, `:725`)
  : la phase `(tReal - t0) / dur` (`:579`, `:615`) monte mille fois trop
  lentement. Mesuré : 3,6 s après l'arrivée sur le Seuil, phase 0,001,
  halo de Polaris 12,1 px au lieu de 34 — la « poussée de 4,2 s » dure
  en vérité 70 minutes, et le profil radial autour de Polaris ne bouge
  pas d'une unité. Même cause pour l'arc de braises du reliquaire
  (`dur: 11000`), par lecture du code cette fois. Antérieur à ce
  chantier ; la correction tient en un jeton, elle n'est pas faite ici.
- **Phrases à arbitrer** (un défaut, Hugo arbitre en un mot) :
  « Pas de défi, pas de classement, pas de gagnant. » (à garder, ou à
  couper : le garde-fou est une règle de produit, la page doit-elle le
  dire ?) ; « The workshop » (ou « The atelier » : « workshop » sent la
  critique littéraire en anglais) ; « Écrire ensemble, à l'aveugle » /
  « Write together, blind » (le titre) ; « KENOS se vit seul, et il
  s'écrit à plusieurs » (l'attaque) ; « sans nom » / « with no name »
  (l'artefact) ; « un lien que tu portes toi-même » (la mission disait
  « une porte ») ; la place — juste avant l'univers (défaut), ou juste
  après le hero.
- **Hors périmètre** (noté, non fait) : bouton d'entrée répété dans
  l'en-tête ou le pied de page, captures de l'app, compteur
  d'activité, éditeur nommé, domaine propre, déplacement de « Un poème
  par lundi », l'app Flutter, les trois amorces de trace, l'invitation
  du lundi (pas 4), les mesures de cohorte (pas 5). Trouvé en chemin :
  `docs/ROADMAP_V3.md:732` parle de « 07 / Entretenir le vide » — déjà
  en retard avant ce chantier (09 sur la page, 10 aujourd'hui), doc
  historique laissée telle quelle ; et la clé du Seuil reste collée à un
  numéro de kicker — un `id` ou le nom du kicker tiendrait sans qu'on
  ait à y penser.

2026-12-15 | kenos | l'atelier passe avant les territoires : section « L'atelier » / « The workshop » en 03, kickers 04–10, Seuil de `sky.js` re-clé en 06, carte TERRITOIRE 04 renvoie (FR/EN) | PR vague/UUUU-atelier (GO direct d'Hugo le 15/12 : « Go » pour le pas 3) | stop : la PR attend la fusion d'Hugo ; puis `make deploy-site` ; arbitrage des phrases listées ; décision sur le bug des durées du ciel

2026-12-28 | kenos | sky3d — le ciel en vraie 3D et la boucle entière simulée (POC three.js ; piste ouverte par Hugo le 28/12 : « une version threejs de kenos pour amener le projet dans une autre dimension », la version actuelle au chaud et en prod) | poc/sky3d/ sur la branche locale `poc/sky3d`, non poussée, non mergée, zéro ligne du produit touchée : lois du ciel portées (parité Dart↔JS 102 valeurs / 0 dérive), Seuil, son, Miroir, lecture → destin → trace, signal, vestiges et poèmes, CARTE DU CIEL ; 60 fps, `flutter analyze` 0, 540 tests verts ; port 4309 inscrit au registre ; README du POC et section « Piste 3D » de la roadmap | stop : jugement d'Hugo sur les quatre questions du README du POC → (a) client web three.js complet (la frontière enregistrée « Flutter/Dart only » changerait) ou (b) greffe `HtmlElementView` dans le Flutter web ; rien ne part ni ne merge avant

2026-12-29 | kenos | sky3d jugé — Hugo : « vraiment un bon début… il faut finaliser cette version qui va remplacer notre ancienne version » ; ciel V4 posé (mondes éclairés, trou noir en trois couches, nébuleuse, bloom) et plan du remplacement écrit | commit `f0ddf84` sur la branche locale `poc/sky3d` (non poussée) : trois lois de rendu corrigées (billboard en px CSS à toute profondeur, horloge des shaders partant de zéro, lentille mise à l'échelle deux fois), 60 fps avec bloom à 1280×800 (1× et 2×) et 390×844 (2×) sur le GPU du Mac, zéro erreur console, parité 102 / 0 ; `docs/PORT_WEB_V4.md` : décisions D1–D7, liste de parité par domaine, 13 dérives du client Flutter à trancher, durcissements, six phases | stop : le mot d'Hugo sur quatre dérives (hash stable, comètes en réel, mémoire d'artefacts, liste « jamais traduit »), sur D1/D2, et sur le push de la branche ; bloqueur avant la première ligne du client : cinq fichiers de règles générés « Flutter/Dart only » (source : `portfolio-os/scripts/sync-repomix-configs.sh` + fiche kenos)

2026-12-29 | kenos | port web V4 — la maquette poussée, la phase 0 rendue (échafaudage TypeScript dans `client/`), les deux PR ouvertes | sur « Go » puis « Faut aller au bout des choses ! » : la branche `poc/sky3d` poussée (`056cec3`, 19 commits), puis `poc/web-client` (23 commits au-dessus de `main`, PR #38 : ciel V4 + plan + phase 0 — un seul merge, par Hugo) ; la frontière « Flutter/Dart only » corrigée à la source (portfolio-os, PR #4 — à merger avant #38) et les cinq fichiers de règles régénérés ; `client/` : TypeScript 6.0 strict, Vite 8, Vitest 5, ESLint + `no-unsanitized`, budget de 350 Ko gz, CSP stricte, workflow `client.yml` ; `pnpm check` vert (0,5 Ko gz) ; scan mimosa profond sur `client/` : 0 constat (preuve statique) ; prévisualisation https://kenos-web-v4.vercel.app (projet Vercel séparé, racine `client/` ; en-têtes de sécurité vérifiés servis) ; parité 336 valeurs / 0 dérive ; le dialogue de soin du lecteur prend le titre du produit | stop : le merge des deux PR par Hugo ; rien en prod avant la phase 5 — chaque geste de la bascule attend son oui

2026-12-30 | kenos | port web V4 — la phase 1 rendue : tout le POC porté en TypeScript, la page tourne sur l'éther | sur « Faut aller au bout des choses ! » : branche `port/phase-1-ciel` (coupée de `poc/web-client`, 20 commits, poussée le 30/12, PR en brouillon empilée sur #38) — ciel V4, mains, feuilles, anneaux, son, gardes, registre ; l'éther derrière un seul contrat (production Supabase typée à la main, démo de même sémantique que le backend) ; le rituel de lecture demande à l'éther (seul le gagnant lit, le second voit l'étoile tomber) ; synchro du ciel (marge 0,95, budget 180, TTL 5 min, battement de 350 ms) ; clés locales au format Flutter (D5) ; haptique du produit ; HUD LIAISON / DÉMO ; `pnpm check` vert (lint, types, 80 tests, build, budget 259 Ko gz pour 350) ; harnais sur la page construite : 0 erreur console, 60 fps bureau et téléphone, boucle entière jouée (Seuil, Aube et pacte, guide, tenue → lecture, destin, trace, signal, BRÛLER, CARTE, Miroir, Échap), 0,200 s de ciel par seconde sous réduction ; six captures datées dans `docs/assets/` | stop : le merge de portfolio-os #4 puis kenos #38 puis de la PR de phase 1, par Hugo ; restent en phase 1 : voix anglaise du premier parcours, `returnTo`, parité croisée avec le Flutter sur stack locale ; avis mimosa « moyen » sur `main.ts` signalé à Hugo ; rien en prod avant la phase 5

2026-12-30 | kenos | port web V4 — la phase 1 éprouvée sur l'éther réel : parité croisée avec le Flutter prouvée dans les deux sens, voix anglaise portée, trois défauts corrigés | stack Supabase locale montée depuis les migrations (pgTAP 325/325 sur une base propre ; le CLI Homebrew local 3.7.0 a dérivé de la version épinglée par la CI, 2.102.0 — un commit `[local_smtp]` a cassé le job et est revenu) : les neuf appels réels joués à trois voyageurs, tous 200/204 ; parité croisée contre le build web du Flutter (V3.94), piloté par sa sémantique — le V4 lit un écho lancé par le Flutter, le Flutter lit un écho lancé par le V4 (`consume-media` 200, texte entier ; `kenos_reads` porte les deux lignes), la trace laissée depuis le V4 arrive en signal chez le voyageur Flutter ; voix anglaise du premier parcours (109 `pick(` du Dart sur 115, un `speak` optionnel dans chaque factory qui parle, contenu jamais traduit) ; trois défauts trouvés par l'éther réel, corrigés et testés : un refus PostgREST lu « injoignable », l'horloge du ciel comptée frame par frame (30–50 s de retard au retour d'un arrière-plan → `sky/clock.ts`, l'horloge murale), un signal qui n'apprenait jamais une trace tardive ; parité du scellement Dart ↔ client prouvée bit à bit dans les deux sens ; polices du produit portées par la page ; les onze pulsations haptiques posées ; `pnpm check` vert (lint, types, 99 tests, build, budget 263 Ko gz pour 350) ; deux captures de parité datées dans `docs/assets/` | stop : le merge de portfolio-os #4, kenos #38, puis #39, par Hugo ; restent en phase 1 : `returnTo` (avec le routeur de la phase 2), écarts de casse du français à arbitrer ; CI 4/4 verte sur `f781f80` (un commit `[local_smtp]` de ma part l'avait cassée — revenu ; le CLI Homebrew local 3.7.0 a dérivé de la version épinglée par `ci.yml`, 2.102.0) ; avis mimosa « moyen » sur `main.ts` signalé ; rien en prod avant la phase 5

2026-12-30 | kenos | port web V4 — la phase 2 rendue et prouvée : médias et portes, un défaut réel corrigé, la voix empruntée d'une porte musicale portée | sur « Oui continue » : branche `port/phase-2-medias` (coupée de `port/phase-1-ciel`, poussée le 30/12 au matin, PR #40 en brouillon empilée sur #39) — contrat des média relu à la source (AES-256-GCM, fragment en octets scellés dans `echo-media`, porte en référence scellée) ; défaut trouvé par l'éther réel : le V4 déposait le fragment en texte base64, illisible pour le Flutter → octets scellés bruts, plafond pesé sur l'objet stocké, objet repris sur lancement refusé ; DoD tenu sur stack locale : un écho image et deux échos son lancés du V4 lus par le build web du Flutter (`consume-media` 200) ; aperçu Spotify porté à l'identique (`door-preview`, jamais sans demande, tu à la combustion, seule une adresse https est une voix) et joué ; défaut du Flutter mesuré (la plaque d'un astre couvre une lecture unique) que le V4 ne reproduit pas — vérifié ; `pnpm check` vert (lint, types, 103 tests, build, budget 264 Ko gz pour 350) ; cinq captures datées dans `docs/assets/` | stop : le merge de portfolio-os #4, kenos #38, #39, puis #40, par Hugo ; deux mots sur la CSP (p.scdn.co pour la voix, ipwho.is / geojs.io pour le rivage) ; l'autre sens des média (Flutter → V4) et l'éther de production à jouer ; avis mimosa « moyen » sur `main.ts` signalé ; rien en prod avant la phase 5

2026-12-30 | kenos | port web V4 — les phases 3 et 4 rendues et prouvées : la culture (constellations, salons, vestiges), l'Observatoire, LA BRAISE, la couche statistiques, la CARTE, la PWA — et deux écarts de parité fermés en finition | sur « Va au bout du portage sans me demander » et « Il faut une PWA au top du top » : branche `port/phase-3-culture` (la PWA `port/phase-4-pwa` fusionnée dedans, `7e79cb0`) ; sur l'éther local : constellations (poème fermé lu, ligne donnée à l'aveugle, semis, garde des deux minutes), fantômes, salons (les sept états, ancre tenue huit jours), vestiges (éclat ouvert au tap, bibliothèque sous le doigt), Observatoire 53/53, LA BRAISE de bout en bout entre deux clients (32 vérifications, le lien jamais fuité), couture braise × salons 11/11, CARTE du ciel et gouffre ; parité croisée Flutter ↔ V4 (onde, image, lecture) ; `pnpm check` vert sur l'arbre final (lint, types, 82 fichiers / 694 tests, build, budget 317,3 Ko gz pour 350) ; PWA : polices en tranches WOFF2 (1 536 dessins identiques au pixel), signes nus habillés (trois tranches au premier voyage, aucune à la demande), tranche latin attendue (`font-display: block`, prouvé image par image), manifeste 0 erreur ; sur la prévisualisation (Slow 4G, CPU ×4) : visite froide 641,6 → 422,0 Ko, Seuil visible 4,25 → 3,42 s, visite chaude 40 → 14,7 Ko ; deux écarts trouvés en rejouant les preuves : le tap sur un anneau volé par une étoile derrière lui (une fois sur neuf — `3e01956`) et Échap muet pendant une lecture (`74ba672`) | stop : la ligne de prod — merges (portfolio-os #4, kenos #38, #39, #40, puis la PR 3–4), migrations (`filemulti`), `KENOS_BASCULE=1 make deploy-web` : un seul mot d'Hugo ; l'arbre Flutter reste ; mots attendus : domaine, nom réservé OFL de Playfair Display, les décisions du §8 (17 à 24) ; non vérifié : un vrai téléphone (son, haptique, clavier visuel, installation réelle) ; mimosa : trois avis à chaque commit, couverture incomplète, `scanner_enobufs` aux deux derniers, audit profond « sans conclusion » — tout dit dans la PR ; pgTAP sur éther vierge : seize fichiers, 389 assertions, aucune en échec (un test de la faucheuse qui ne tenait qu'avant vingt heures, ancré au jour)

2026-12-31 | kenos | port web V4 — le premier ciel : le téléphone lu sur l'écran d'Hugo (tutoriel du premier lancement, en-tête et boutons allégés, les Ondes lisibles comme un mode, LA CARTE entière sur un écran court) ; l'après-midi, les vestiges — la feuille ferme au doigt, l'éclat lisible dans le ciel | sur « Encore pas mal de choses à revoir au niveau interfaces… » puis « Va au bout du portage sans me demander » : branche `ux/premier-ciel` (onze commits de code et deux de docs au-dessus de `a7c2709`, poussée le 31/12, PR #43 en brouillon empilée sur #42) — mesuré avant de toucher : le premier lancement avait bien une acceptation (Seuil, pacte, guide des anneaux — comme la prod) mais aucun tutoriel des gestes ni de l'écran, et la prod tient sa carte entière à 360×687 quand la V4 la laissait déborder de 90 px ; **LE PREMIER CIEL** (`32d5906`) : trois voiles entre le pacte et le ciel — voyager, lire un écho, les trois endroits —, un toucher par voile, Entrée au clavier, PASSER, « REVOIR LE TUTORIEL » dans LA CARTE, voix FR et EN, clé de corps `kenos.tutorial`, la barre d'installation attend la levée ; **les Ondes, un mode** (`13de7de`) : « ← LA CARTE » rend la main (le mot de la prod), l'invitation du ciel, quatre lignes de conduite, l'en-tête replié, une étoile sous le doigt ne mange plus la note ; **le clic fantôme** (`b7cc839`) : le toucher qui lève un voile finissait sous lui — le galet s'ouvrait seul après le guide des anneaux ; **l'en-tête** (`8b1df21`) 104 → 70 px à 360, cinq portes sur une rangée ; **les portes du galet** (`442a181`) 264/221 → 225/178 px ; **la barre** (`b85b103`) 91 → 54 px (64 sur iOS), plus rien de couvert ; **LA CARTE sur un écran court** (`531152f`, trouvée en rejouant les preuves) : le carré cède le premier (267 px à 360×687, 213 avec la barre), les sept corps en 4 + 3, le pied — REFERMER, REVOIR LE TUTORIEL — épinglé quand la feuille défile ; **les vestiges, deuxième rapport d'Hugo** (« bug d'affichage quand on clique sur un vestige », « on a du mal à les distinguer dans l'univers », « pas iso Flutter V3 — une amélioration concrète pour la V4 », décision D10 du plan), trouvés en posant un vrai doigt là où toutes les preuves du téléphone cliquaient à la souris : la feuille d'un vestige s'ouvrait et se refermait dans le même geste — le tap du ciel se résout au relâchement, le clic fabriqué après tombait sur sa propre porte (`75e7806`, la garde du clic fantôme des gestes du ciel) ; le réticule de la souris s'allumait à chaque toucher et restait peint au-dessus des feuilles (`9424e82`, à la souris seule) ; l'éclat de culture était un losange mat de 7 px sans aura (`1bcfe7a` : un losange gravé dans son aura, un éclat lent propre à chaque éclat, les trois états gardés, le même sur LA CARTE) ; les portes discrètes 39 → 45 px sous un doigt (`5a9b9e1`) ; `pnpm check` vert (lint, types, 93 fichiers / 750 tests, build, budget 319,7 Ko gz pour 350), `fonts:check` tenu ; preuves du port rejouées une à une sur le build de démo final (premier ciel FR/EN et bureau, Ondes, barre, en-tête, galet, LA CARTE en huit tailles et aux deux formats du port, clavier, langue, constellations, regards, braise 8/8, salons, Observatoire 37/37, routeur, bibliothèque tactile, tranches, manifeste) ; au doigt, sur le build de démo puis sur la prévisualisation reposée : le vestige (avec et sans barre, « garder » répond, rien de peint au-dessus), la lecture tenue par un vrai doigt, la bibliothèque au appui long, les neuf portes du ciel (Ondes et leur guide, ← LA CARTE, Impact, Miroir, un anneau, aucun réticule) ; une leçon de harnais : un toucher à coordonnées fixes sur le ciel vivant tombe parfois sur un monde — sa plaque ouvre et cache l'en-tête (observé quatre fois de suite en une minute ; le toucher retiré, quatorze passes de suite) | stop : la prévisualisation à regarder sur le téléphone d'Hugo ; ses mots sur les points 25 à 35 du plan (les mots du premier ciel, les Ondes, le dessin du téléphone, la garde du clic fantôme, « entered » à la levée, l'aspect de l'éclat, le cap « pas iso V3 » et trois améliorations d'interface proposées — aucune posée) ; la ligne de prod — merges (portfolio-os #4, kenos #38, #39, #40, puis les PR 3–4 et premier ciel), migrations (`filemulti`), `KENOS_BASCULE=1 make deploy-web` : un seul mot ; non rejoué : l'éther réel (stack arrêtée, rien n'y a changé), les 1 536 dessins TTF ; non vérifié : un vrai téléphone ; mimosa : les trois avis à chaque commit, couverture incomplète, `scanner_enobufs` sans conclusion au galet, au premier ciel, à la CARTE et aux vestiges — rien ne dit que le projet est sûr

2026-12-31 | kenos | port web V4 — la pile fusionnée dans `main` : portfolio-os #4, puis #38, #39, #40, #42, #43 — le client web V4, son plan et le premier ciel sont sur la branche par défaut ; la prod n'a pas bougé | sur « tu peux mettre tout en place la pile #38 → #39 → #40 → #42 → #43, il faut que tout soit à jour » (31/12, 15 h 38) : vérifié avant — la pile contenait tout `main`, ses cinq têtes étaient celles du distant, CI 4/4 verte à chaque tête, aucun `[local_smtp]`, aucun fichier d'environnement ni secret dans 222 commits (20 Mo ajoutés, dont 16 de captures dans `docs/assets`), aucun webhook Vercel ni workflow de déploiement sur un push de `main` ; fusionnée dans l'ordre par commits de fusion, chaque PR reciblée sur `main` et son diff comparé avant (24, 31, 4, 149 et 14 commits) : portfolio-os #4 (`8dcbab0`), #38 (`afeb9db`), #39 (`8d51da0`), #40 (`8fddd6c`), #42 (`d804f1d`), #43 (`56043e7`) ; après — l'arbre de `main` est celui de `dd94510`, la CI de `main` verte sur les cinq fusions (`ci`, `client`) | stop : la bascule reste à la porte, geste à geste sur un mot d'Hugo — les quatre migrations de l'éther en prod (`20261230051000`, `20261230060000`, `20261230120000`, `20261230130000`), puis `KENOS_BASCULE=1 make deploy-web` ; les branches fusionnées et les worktrees restent (suppression = un mot) ; la #41 d'une autre session reste ouverte
