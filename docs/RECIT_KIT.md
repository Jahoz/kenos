# RECIT_KIT — le récit de KENOS, de la première ligne au ciel V4

> Document-source pour les vidéos de lancement, les stories, les shorts et
> les contenus de réseaux sociaux. Posé le 2026-12-30, après lecture du
> dépôt, de son journal, de ses textes et de ses captures datées.
> Tout ce qui est ici se relit quelque part ; ce qui est rédaction nouvelle
> est marqué **À VALIDER**. Les prompts des modèles génératifs (vidéo,
> image, musique) sont en anglais — ils y répondent mieux ; tout le reste
> est en français, la langue canonique du produit.
>
> Sources, en abrégé : **[DÉPÔT]** lu dans un fichier du dépôt ·
> **[JOURNAL]** lu dans `MILESTONE_LOG.md`, `docs/`, ou la mémoire de
> projet des sessions · **[CAPTURE]** vu sur une capture datée de
> `docs/assets/` · **[À VALIDER]** proposition de rédaction, à arbitrer.

---

## Table des matières

0. [Comment utiliser ce document](#0-comment-utiliser-ce-document)
1. [Le pitch — l'escalier des longueurs](#1-le-pitch--lescalier-des-longueurs)
2. [Pourquoi — la philosophie](#2-pourquoi--la-philosophie)
3. [Ce que c'est — le fonctionnel, aujourd'hui](#3-ce-que-cest--le-fonctionnel-aujourdhui)
4. [L'histoire — la chronique datée, V1 → V4](#4-lhistoire--la-chronique-datée-v1--v4)
5. [La voix — lexique et règles d'écriture](#5-la-voix--lexique-et-règles-décriture)
6. [Comment on la fabrique — la méthode](#6-comment-on-la-fabrique--la-méthode)
7. [Le design — guide visuel](#7-le-design--guide-visuel)
8. [Le son — guide sonore](#8-le-son--guide-sonore)
9. [Les formats et leurs gabarits](#9-les-formats-et-leurs-gabarits)
10. [Les prompts — film, shorts, stories, images, musique, voix](#10-les-prompts--film-shorts-stories-images-musique-voix)
11. [Les textes prêts à poster](#11-les-textes-prêts-à-poster)
12. [Le calendrier éditorial](#12-le-calendrier-éditorial)
13. [Les gardes-fous](#13-les-gardes-fous)
14. [Les assets existants — et comment tourner](#14-les-assets-existants--et-comment-tourner)
15. [Ce qui attend un mot d'Hugo](#15-ce-qui-attend-un-mot-dhugo)

---

## 0. Comment utiliser ce document

**À l'IA qui monte les vidéos** : §1 (ce qu'on dit), §3 (ce que l'écran
monte vraiment), §7 (couleurs, typo, matière), §8 (son), §9 (gabarits),
§10 (prompts plan par plan), §13 (ce qui est interdit).

**À l'IA qui écrit les posts** : §1, §2, §5 (la voix), §11 (textes prêts),
§12 (rythme), §13.

**Les trois lois qu'aucun contenu ne casse** :

1. **Jamais une confidence réelle à l'écran.** Tout ce qui est filmé
   vient du mode démo (éther simulé, 120 échos, 14 curatés + 106 générés).
   Une pensée d'utilisateur, une trace d'utilisateur, un salon réel : jamais.
2. **Le ROSE est réservé à la destruction.** Dans l'image comme dans
   l'app : l'anneau du trou noir, la chute, le compte à rebours de la fin,
   « ÉTEINDRE CE CORPS ». Nulle part ailleurs — ni bouton, ni dégradé,
   ni logo, ni tenue.
3. **Un vestige n'est pas un artefact.** Un artefact est un poème refermé
   (crédité, lisible par tous) et vit une lune de trente jours. Un vestige
   est un éclat de culture (citation, étymologie, fait, haïku) et vit pour
   toujours. Ne jamais appeler un vestige « un artefact ».

**Ce que le document ne fera pas à ta place** : rien n'y est inventé sur
la vie du produit. Quand un chiffre public manque, il est dit manquant
(§15) — on ne comble pas.

---

## 1. Le pitch — l'escalier des longueurs

### 1.1 Le canon — les phrases qui existent déjà

| Où | La phrase | Langue |
|---|---|---|
| README, vitrine, toutes bouches | *Du grec **kénose** : se vider de soi-même.* | FR |
| Vitrine, meta description [DÉPÔT `site/index.html` L8] | « Lance une pensée intime dans l'éther, scellée sur ton appareil. Une seule personne pourra la lire, puis elle s'autodétruira. Lecture unique, burn after reading. » | FR |
| Vitrine, carte Twitter [DÉPÔT L27] | « Une pensée intime, une seule lecture, puis le vide. Sans compte, sans trace. » | FR |
| Vitrine, titre héros [DÉPÔT L334] | **« Le vide est *une force*. »** | FR |
| README [L7–10] | « L'anti-réseau social : un sanctuaire numérique de décharge cognitive. On y formule une pensée intime, un aveu, un doute — et on la lance dans un éther cosmique anonyme. **Un seul être humain pourra jamais la lire.** Dès sa première lecture, elle s'autodétruit. » | FR |
| Le Seuil, règle 03 [DÉPÔT `onboarding_screen.dart` L92] | « Rien à gagner. Pas de likes, pas de commentaires. **On donne pour se libérer.** » | FR |
| L'ancre du dossier [DÉPÔT `docs/ANCRAGE.md`] | « Kenos sert deux gestes humains : **se décharger** — lâcher dans un éther anonyme une pensée qu'on ne dit nulle part, lue une seule fois au monde par une seule personne, puis dissoute — et **être le témoin** — recevoir la confidence d'un inconnu, une trace au plus. » | FR |
| Landing EN, hero [DÉPÔT `index_en.html` L331-339] | « The void is *a strength.* » · « Cast an intimate thought into the ether, sealed on your device. Only one person will ever read it, then it destroys itself. » | EN |
| Landing EN, Twitter [L26] | « One intimate thought, one single read, then the void. No account, no trace. » | EN |
| Show HN, titre [DÉPÔT `docs/LAUNCH_KIT.md` L213] | *Show HN: Kenos – an anti-social network where each message can be read exactly once, ever* | EN |
| Mail presse, objet [L268] | « Une app française où chaque pensée ne sera lue qu'une seule fois au monde » | FR |
| Manifeste V2, dernière ligne [DÉPÔT `docs/MANIFESTE_V2.md` L187] | *KENOS : Preserve the silence.* | EN |
| Footer vitrine [L720] | « KENOS — se vider de soi-même. » | FR |

### 1.2 L'escalier — propositions de rédaction **[À VALIDER]**

**Un mot.** KENOS.

**Une signature (≤ 8 mots).**
- FR : *Une pensée. Un seul lecteur. Puis le vide.*
- EN : *One thought. One reader. Then the void.*

**Cinq secondes (l'accroche d'un short).**
- FR : « Ce que tu vas lire ne sera lu qu'une fois. Par une seule personne. »
- EN : "What you're about to read will be read exactly once. By one person."

**Quinze secondes (≈ 40 mots).**
- FR : « KENOS. Tu écris une pensée intime, tu la scelles, tu la lances dans un ciel. Une seule personne au monde pourra la lire — une seule fois. Pas de profil, pas de likes, pas de commentaires. On donne pour se libérer. »
- EN : "KENOS. You write a thought, seal it, and cast it into a sky. Only one person on Earth will ever read it — once. No profile, no likes, no comments. You give to let go."

**Trente secondes (≈ 67 mots).**
- FR : « Il y a un endroit, dans le navigateur, où l'on va lâcher une pensée qu'on ne dit nulle part. Tu l'écris, elle est scellée sur ton appareil — tu ne la reliras plus, pas même toi. Elle devient une étoile. Une seule personne la lira : en la tenant trois secondes. Dix secondes à l'écran, puis elle se dissout. Une trace, au plus, en retour. KENOS. Le vide est une force. »
- EN : "There is a place, in your browser, where you go to let go of a thought you'd say nowhere else. You write it, it's sealed on your device — even you will never read it again. It becomes a star. One person will read it, by holding it for three seconds. Ten seconds on screen, then it dissolves. One trace, at most, in return. KENOS. The void is a strength."

**Soixante secondes** : le texte de la voix off est dans le découpage du
film, §10.2.

**Ce que KENOS n'est pas** (à dire quand on te demande « c'est quoi,
un messenger ? une thérapie ? un jeu ? ») :
- pas un réseau social : pas de profil, pas de followers, pas de feed, pas
  de likes, pas de commentaires, rien à gagner ;
- pas une messagerie : aucune réponse, aucune conversation, un seul lecteur ;
- pas un cercle privé : l'écho intime ne voyage **jamais** en cercle clos —
  « Un salon est un poème, pas un cercle privé » [DÉPÔT vitrine L435] ;
- pas un service d'aide : « KENOS ne remplace ni un médecin ni un écoutant :
  il fait plus simple, et plus tôt » [DÉPÔT vitrine L578] ;
- pas un produit qui vend : « Le sanctuaire ne vend rien » [vitrine L671] —
  gratuit, sans pub, sans traceur, sans analytics.

---

## 2. Pourquoi — la philosophie

### 2.1 Le constat et la réponse

Le manifeste d'origine (31/08/2026) tient en une phrase : « KENOS n'est pas
un réseau social. C'est un anti-réseau. C'est un sanctuaire cryptographique
conçu pour l'introspection, la libération émotionnelle et la compassion
asynchrone. » [DÉPÔT `MANIFESTE_V2.md` L17-20]. La vitrine pose le constat
en face : des cerveaux « saturés de stimuli », « 144 minutes de scroll »
par jour [DÉPÔT vitrine §01].

Les **trois piliers** (manifeste, règles d'or de l'UX — jamais démentis) :

1. **Zéro Égo, Zéro Bruit** — pas de likes, pas de followers, pas de profil
   public, pas de commentaires. L'anonymat est absolu.
2. **Friction Volontaire (Mindful UI)** — rien ne se consomme
   frénétiquement. Lire demande une action physique prolongée, le
   *Mindful Hold*.
3. **Éphémérité Absolue** — une fois qu'une pensée touche une conscience,
   elle est détruite de l'univers (*burn after reading*).

### 2.2 Les deux gestes humains

L'ancre du dossier les nomme : **se décharger** (l'auteur) et **être le
témoin** (le lecteur). « La friction est le produit : appui long, fenêtre
courte, lecture unique ; rien ne se consomme frénétiquement, c'est voulu. »
[DÉPÔT `ANCRAGE.md`]

### 2.3 Les tensions assumées — les dire telles quelles

Ce sont les phrases les plus fortes d'un contenu, parce qu'elles sont
vraies et un peu inconfortables :

- **On donne pour se libérer.** Le prix assumé : même l'auteur ne peut
  plus relire ce qu'il a lancé [README L263 ; règle 03 du Seuil].
- **Un seul lecteur.** Pas un public : une personne. « Un émetteur, un
  récepteur unique » [manifeste].
- **Le silence est une réponse.** Après une lecture, le lecteur peut laisser
  une trace, ou ne rien laisser. « Le silence est aussi une réponse »
  [README L28].
- **Voir, c'est brûler.** Le signal n'existe qu'une fois, comme l'écho.
- **Rien à collectionner.** L'Impact dit : « Aucun rang. Rien à
  collectionner. » [DÉPÔT `poc/sky3d/README.md`]
- **La rareté est une profondeur.** Un ciel calme est un ciel honnête
  [DÉPÔT `LAUNCH_KIT.md` L34].
- **La douleur n'est pas un délit, et la censure n'est pas du soin.**
  [DÉPÔT `CLAUDE.md` L259-260]
- **Jamais un jugement, jamais un blocage.** [DÉPÔT vitrine, règle S.02]
- **Le soutien se vit hors du sanctuaire.** Pas de pub, pas d'abonnement,
  pas de paywall ; GitHub Sponsors seulement [vitrine §10].
- **Le code est lisible.** « Lis, fork, apprends — jamais de réutilisation
  commerciale. Le sanctuaire est transparent par contrat, pas revendable. »
  [README L325-327, licence PolyForm Noncommercial]

### 2.4 La ligne rouge, en une ligne

> Une pensée, un seul inconnu, une seule lecture. Puis le vide.

— le pacte de l'éther [DÉPÔT `awakening_sas.dart` L265]

---

## 3. Ce que c'est — le fonctionnel, aujourd'hui

> Ce qui suit décrit le **client web V4** (three.js, `client/`), la nouvelle
> version — et signale, quand il change, ce que faisait l'app Flutter
> (V3.94, en production jusqu'à la bascule). Tout se vérifie dans
> `CLAUDE.md` (lexique, sécurité), `poc/sky3d/README.md` (la boucle,
> phase par phase) et `docs/PORT_WEB_V4.md` (le plan du port).

### 3.1 Le parcours de l'auteur

**1. Le Seuil.** L'écran d'entrée : « KENOS », *se vider de soi-même*, trois
règles numérotées, une porte — « TOUCHE LE VIDE POUR ENTRER » [CAPTURE
`client-v4-2026-12-30-seuil.png`].

- **01** — « Aucun profil, aucun nom, aucune trace de toi. Ce que tu lances
  ici n'a pas de réponse — tu sauras seulement qu'on l'a lu. »
- **02** — « Chaque écho ne peut être lu qu'une seule fois, par une seule
  personne — jamais toi. »
- **03** — « Rien à gagner. Pas de likes, pas de commentaires. On donne pour
  se libérer. »
- En dessous, en mono teal : « POUR LIRE UN ÉCHO : MAINTIEN SON ÉTOILE
  TROIS SECONDES, À PORTÉE DE TON ŒIL. »

Pas de compte : l'authentification est **anonyme et silencieuse**. Le
premier geste réveille le son.

**2. L'Aube.** Au retour, deux lignes disent ce qui s'est passé pendant
l'absence — une fois, jamais de notification ensuite. La première fois,
l'Aube porte **le pacte de l'éther**, en cinq paragraphes, que seul son
bouton franchit : « J'ACCEPTE — JE RENTRE » [CAPTURE `…-aube.png`] :

> Ici, personne n'a de nom. Ce que tu scelles part illisible — même pour nous.
> Une pensée, un seul inconnu, une seule lecture. Puis le vide.
> La seule ligne en clair est gardée : l'illicite brûle, la douleur reste libre.
> Si un soir ça pèse, des lignes écoutent : 3114, 3919, 0 800 05 123 4, 119 —
> et le 15 en urgence.
> Sois doux avec les inconnus. L'anonymat est le contrat.

**3. Le ciel.** Une carte spatiale, pas un fil. On voyage : glisser (avec
inertie), molette ou pincer pour approcher, deux doigts ou Maj + glisser
pour incliner. Le V4 ajoute deux postures : **VUE OBLIQUE** (la 3D, les
cours en profondeur) et **VUE DU CIEL** (à plat, le cadrage classique).
En haut à gauche, le HUD machine : « 120 ÉCHOS — DÉMO » (ou « LIAISON » sur
le vrai éther, ou « LE CIEL ATTEND TON ÉCHO » sur un ciel vide), puis
« DÉRIVE 0.00 A.L. · LE GOUFFRE · 5 CONSTELLATIONS · 12 VESTIGES · V4 » ;
une rangée de portes : **SON ─ ON · ONDES · IMPACT · CARTE · RECALIBRER**.
Au pied, un galet : **ÉCRIRE** — qui se déplie en « FORMULER UN ÉCHO » et
« SEMER UNE CONSTELLATION ». En bas à gauche, le nœud d'origine : une
**braise** ambre, avec ses poussières d'étoiles (neuf au plus) et la
pastille d'un signal qui attend [CAPTURE `…-ciel.png`, `…-telephone.png`].

**4. Le Miroir** — « La formulation du vide » [DÉPÔT
`poc/sky3d/README.md` §« Le Miroir complet »].

- **L'intention d'abord** : trois puces dans leur teinte — **APAISER**
  (teal), **CONFIER** (violet et indigo), **ÉCLAIRER** (blanc) — teal
  choisie d'abord ; sous la puce, l'indice du thème (l'astre autour
  duquel l'écho va orbiter).
- **La page** : 280 caractères, son compte dans le coin.
- **Une seule chose peut voyager avec elle, scellée sous la même clé** :
  ＋ IMAGE (1600 px, JPEG, ≤ 1 Mio), ＋ SON (20 s, ≤ 512 Kio, micro du
  navigateur), ＋ PORTE (un lien Spotify ou YouTube — la « porte
  culturelle » : seul le lecteur unique pourra l'ouvrir).
- **NOMMER L'ORIGINE** (facultatif) : « pays · région · ville », résolu dans
  le navigateur, seulement si l'auteur le demande. Le lecteur lira
  « PARTI DE … ».
- **Les gardes** lisent le texte, sur l'appareil, avant le scellement :
  l'anonymat d'abord (« TON ANONYMAT EST LE CONTRAT » — un numéro, un
  courriel), puis le soin (« AVANT QUE ÇA DÉRIVE »). Elles préviennent,
  ne bloquent jamais, ne citent jamais les mots de l'auteur.
- **SCELLER & LANCER** : le scellement dure 1 400 ms — la page se vide, le
  texte se dissout en glyphes. Une cadence : 20 secondes entre deux dépôts
  (« LE CIEL SOUFFLE — 17 S » dit le V4). Verdict : « SCELLÉE — MÊME TU NE
  LA RELIRAS PLUS ».

**5. La dérive.** L'écho devient une étoile **scellée** — un anneau creux —
née auprès de l'astre de son intention, et qui s'en éloigne en pâlissant
sur trente jours. La distance, c'est l'âge. Jamais l'auteur ne la relit :
elle est rangée sur l'appareil **sans son texte**. Au bout de 30 jours sans
lecture, l'éther l'oublie (la purge, chaque heure à :17).

**6. Le signal.** Quand un inconnu lit l'écho, l'étoile de l'auteur **pulse
braise** ; le HUD dit « 1 SIGNAL — KENOS ». La tenir ouvre la feuille du
signal [CAPTURE `…-reception.png`] : « TON ÉCHO A ÉTÉ LU », « DÉRIVÉ
PENDANT 2 H 30 MIN · DISTANCE PARCOURUE ≈ 0,9 A.L. », la trace si le
lecteur en a laissé une — « TRACE — LECTURE UNIQUE ». Deux portes :
**BRÛLER LE SIGNAL** (pour de bon, une fois) ou **PLUS TARD** — l'étoile
continue de pulser. Voir le signal n'est pas le brûler.

### 3.2 Le parcours du lecteur

**1. Approcher.** Une étoile n'est lisible que dans le **champ de
réception** de l'œil. Trop loin, elle n'est qu'un scintillement, et le
hold ne s'arme pas — « TROP LOIN. RAPPROCHE-TOI. » Le souffle du HUD
indique la direction de la lumière la plus proche, comme une horloge
(12 en haut, 3 à droite).

**2. Tenir trois secondes** — le *Mindful Hold*, le geste fondateur de la
vitrine (« Maintiens l'étoile »). Le doigt pose sur l'étoile, l'anneau de
charge se remplit, le drone **monte d'une quinte** (× 1 → × 1,5), les
battements haptiques accompagnent. Le doigt suit son étoile (elle dérive) ;
relâcher avant la fin annule tout.

**3. Lire.** « ÉCHO INTERCEPTÉ — LECTURE UNIQUE » [CAPTURE `…-lecture.png`].
D'abord le voyage : « APAISER · DÉRIVÉ PENDANT 22 J 21 H · LANCÉ À 8:45
A.L. DE TON ŒIL », « PARTI DE … » si l'auteur l'a dit. Puis la pensée, en
serif. Ce qui a voyagé avec elle reste « SIGNAL BROUILLÉ… » 3 500 ms, puis
se révèle : l'image voilée (flou qui s'amincit, champ de points), le
fragment sonore (« Écouter le fragment »), ou la porte (« OUVRIR LA
PORTE » — hors du vide, elle ne reviendra pas). En dessous : « LECTURE
UNIQUE — CE QUE TU LIS SE DISSOUT », un compte à rebours — **10** — et,
discret, « Signaler ». Si les mots portent un poids, « AVANT QUE ÇA
DÉRIVE » retient la fenêtre le temps d'écouter : les lignes qui écoutent.

**4. La fin.** « DESTRUCTION IMMINENTE. » Le brûlis : dix secondes, la
seconde au dixième, la barre rose. Puis la dissolution — la feuille se
défait en poussière — et une cicatrice reste sur l'appareil (position
seule, jamais de contenu, 30 jours). Au lever du rideau, un grain de
lumière spirale vers le trou noir — **la chute** (3,8 s). Si le gouffre
est hors cadre, le HUD murmure : « LE GOUFFRE S'EST NOURRI. »

**5. Le destin.** « L'ÉCHO S'EST DISSOUS. / son destin t'appartient ».
Trois gestes, ou un glissé (haut = phénix, bas = repos) :
- **RELANCER** — le **phénix** : l'écho repart, re-scellé, pour *un seul
  nouveau lecteur* ; il porte désormais une traînée de comète. Refusé
  au-delà de dix minutes.
- **REPOSER** — l'écho s'en va ; on propose de laisser une trace.
- **REPARTIR SANS RIEN.**

**6. La trace** — la bouteille à la mer. « As-tu été touché ? » Une ligne,
**140 caractères**, une seule, dans les dix minutes, sans réponse
possible ; gardes anonymat et soin ; verdict « trace larguée dans le
vide ». Ne pas répondre est une réponse.

**Et si deux humains tiennent la même étoile à la même milliseconde ?**
Un seul gagne. L'autre voit « CET ÉCHO S'EST DISSOUS AILLEURS ». La
lecture unique est **atomique, côté serveur** (`FOR UPDATE SKIP LOCKED`) —
pas une règle d'interface, une loi de la base.

### 3.3 Le lexique des objets — canon [DÉPÔT `CLAUDE.md` L19-38]

| Terme | Qu'est-ce | Vie |
|---|---|---|
| **Écho** | Confidence scellée (AES-256-GCM), lue une seule fois au monde, puis dissolution. | ≤ 30 j à la dérive |
| **Anneau** (constellation ouverte) | Cadavre exquis en formation : lignes scellées à l'aveugle, rien de lisible tant qu'il est ouvert. | 7 j si jamais refermé |
| **Artefact** (constellation fermée curatorisée) | Un poème du domaine public, crédité, assemblé ligne par ligne par des mains anonymes ; lisible et re-lisible par tous. | **Une lune** (30 j). Un naît chaque lundi à 06h45 UTC — 07h45 à Paris en hiver, 08h45 en été |
| **Vestige** | Un éclat de culture permanente : citation, étymologie, histoire, fait, haïku — texte clair, aucune identité de compte, aucune réception ; multilingue. | **Pour toujours** — jamais purgé |
| **Main** | Compte anonyme déterministe portant une ligne curatorisée. | — |
| **Ancre** | Mémo local d'une porte de salon tenue ; graine ember sur la carte, visible du porteur seul. | 7 j ou la fermeture de l'anneau |
| **Braise** | Lien de passage d'un corps anonyme à un autre (`/#/pass/<clé>.<ballot scellé>`) : changer d'appareil **sans créer de compte**. | 10 min (le lien) — l'ancien corps est éteint pour toujours |
| **Trace** | Réponse en un seul geste du lecteur à l'auteur (≤ 140 car., fenêtre 10 min), bouteille à la mer. | voir = brûler |

**Règle rapide : un artefact est un poème et vit une lune ; un vestige est
un éclat et vit pour toujours.**

Autres mots du ciel, à employer tels quels : **le Seuil** (l'entrée), **le
Miroir** (l'écriture), **l'Aube** (le retour), **le Gouffre** (le trou
noir), **la chute**, **le phénix** (un écho relancé), **la tenue** (le
hold), **la porte culturelle**, **le reliquaire** (sept objets gardés,
locaux), **l'Observatoire** (le tableau de bord du gardien), **l'Impact**
(son propre registre), **la Symphonie** (les ondes), **la chanson** (une
constellation de notes).

### 3.4 Les chiffres du produit — ce que l'écran compte vraiment

| Ce que | Combien | Source |
|---|---|---|
| Longueur d'une pensée | **280** caractères | README L257 |
| Pour lire : la tenue | **3** secondes | `app_durations.dart` |
| Fenêtre de lecture | **10** secondes puis dissolution | id. |
| Dissolution | 900 ms · fondu de route 550 ms · scellement 1 400 ms | id. |
| Distance à la lecture | « DÉRIVÉ PENDANT … · LANCÉ À … A.L. DE TON ŒIL » (années-lumière, à la vitesse du vide) | README L25 |
| Dérive d'un écho | **30** jours, puis purge horaire à :17 | `CLAUDE.md` |
| La trace | **140** caractères, une seule, fenêtre 10 min | `CLAUDE.md` |
| Cadence | 20 s entre deux dépôts, 5 s entre deux lectures | `CLAUDE.md`, mentions |
| Anneau ouvert | 7 j ; il ferme à 4–7 lignes, une par main | `ECRIVAINS_V1.md` |
| Artefact | une lune (30 j) ; naissance chaque lundi à 06h45 UTC (07h45 à Paris en hiver, 08h45 en été) | `CLAUDE.md`, `LAUNCH_KIT.md` |
| Scellés conservés | 50 au plus, sans texte | POC README |
| Cicatrices de lecture | 80 au plus, 30 j, position seule | `CLAUDE.md §sécurité` |
| Reliquaire | **7** objets — le huitième rend le plus ancien au vide | vitrine §04 |
| Image / son | 1600 px JPEG ≤ 1 Mio / 20 s ≤ 512 Kio | POC README |
| Phrase de chanson | 8 notes au plus ; chaque durée 120–4000 ms | POC README |
| Mode démo | 120 échos (14 curatés + 106), sémantique identique | README L63 |

### 3.5 Le ciel nommé

Au centre, **le Gouffre** — un trou noir. Autour, un système nommé, où
chaque intention a son astre [DÉPÔT `celestial_bodies.dart`] :

| Intention | Cœur · halo | Astre | L'indice du Miroir | Ce que l'astre porte |
|---|---|---|---|---|
| **APAISER** | teal `#14B8A6` · cyan `#22D3EE` | **La Lune** | « Ce qui cherche un peu d'air. » | « On lui confie ce qui doit descendre : la marée, la nuit, le recommencement. » |
| **CONFIER** | violet `#8B5CF6` · indigo `#6366F1` | **Vénus** | « Ce qui pèse et demande à être déposé. » | « L'amour, à voix basse : ce qu'on ose enfin confier. » |
| **ÉCLAIRER** | blanc `#F4F4F6` · gris lavande `#B9BBD0` | **Polaris** | « Ce qui veut simplement exister un instant. » | « Le point qui ne bouge pas quand tout tourne : la clarté, le cap. » |

[DÉPÔT `echo_color_theme.dart` — cœur de l'étoile, halo de l'anneau de
charge, indice du Miroir ; `celestial_bodies.dart` — le poème de l'astre.]
Loi du produit : **la couleur porte l'intention, la forme porte l'état**
(anneau creux = scellé, lueur pleine = lisible).

Les **errants** — quatre corps lointains sur des arcs lents, qu'on ne
trouve qu'en voyageant : « les questions ouvertes de l'éther ». **Pluton**
(« Déclassée mais toujours là : la petite voix qu'aucune liste ne
retient. »), **Triton** (« Elle orbite à l'envers : l'exil qui remonte à
contre-courant. »), **Europe** (« Un océan tiède sous la glace : ce qui
dort en toi, intact. »), **Titan** (« Une brume épaisse et dorée : ce
qu'on pressent sans le voir encore. »). Rien n'orbite autour d'eux —
« RIEN N'ORBITE ICI — PAS ENCORE. »

Et les **trois territoires** du vide — le HUD dit le nom, le ciel dit le
souffle une fois par session quand l'œil franchit la frontière
[DÉPÔT `void_territories.dart`] :

| HUD (mono, capitales) | Le souffle (serif, minuscules) |
|---|---|
| LE GOUFFRE | « Ce qui franchit l'horizon ne revient pas. » |
| LES JARDINS | « Les pensées gravitent autour de ce qu'on leur confie. » |
| LE PAYS LOINTAIN | « Ici dérivent les errants — et le vide est plus vaste. » |

Le drone change d'épaisseur avec : plein dans les jardins, plus mince au
cœur du Gouffre et au large.

### 3.6 Ce qui vit autour de la boucle

**L'atelier — écrire ensemble, à l'aveugle** [DÉPÔT vitrine §03]. Trois
portes, depuis la décision du 15/12 de servir d'abord les écrivains et
les poètes (§4.6) :

- **UNE LIGNE — la constellation.** Un *cadavre exquis* : un anneau semé
  dans le vide, que des inconnus remplissent une ligne à la fois, chacun
  ne voyant que **la ligne qui précède** — jamais le tout. Refermé, il
  devient un artefact : lisible par tous, re-lisible, crédité « un poème
  d'étrangers ». « TU OUVRES LE POÈME — LA PREMIÈRE LIGNE EST À TOI. »,
  « LIGNE DONNÉE — LE POÈME GRANDIT. », « UN POÈME DE TA MAIN S'EST
  REFERMÉ ».
- **UN LIEN — le salon.** Un anneau peut naître « invitable » — c'est le
  mot du produit : **un seul
  lien par anneau**, montré une fois au semeur, porté à qui il choisit.
  La base ne garde que l'empreinte de la clé. « KENOS ne sait jamais qui
  est invité. » Invisible sur la carte tant qu'il est ouvert ; refermé,
  l'artefact est public, indiscernable des autres. « Tu animes un atelier ?
  Sème un salon. Un anneau par groupe, un lien que tu portes toi-même.
  Pas de défi, pas de classement, pas de gagnant. »
- **UNE LUNE — la vie de l'anneau.** 4 à 7 lignes ; refermé, l'artefact
  vit trente jours ; jamais refermé, il retourne au vide au bout de
  sept jours.

**La chanson** — une constellation qui chante [CAPTURE
`phase4-2026-12-30-chanson-*.jpg`, seize preuves datées]. Certaines
constellations naissent chansons : chacun pose **une phrase de notes** à
l'aveugle — il **écoute** la phrase précédente, puis dessine la sienne sur
un pad (« TOUCHE — LA HAUTEUR EST LA NOTE, LE RYTHME EST TON GESTE » ;
huit notes au plus). Refermée, la chanson se traverse : lecture
séquentielle, chaque phrase jouée à sa station sur la figure. Zéro octet
audio dans l'éther : des notes, anonymes par construction — « une voix est
une empreinte ». L'interface de composition du V4 a été soignée à la
demande d'Hugo [DÉPÔT `PORT_WEB_V4.md` §7].

**La Symphonie — les ondes.** « Le ciel est l'instrument » : toucher joue,
tenir tient la note, glisser écrit une phrase, toucher l'onde d'un autre
la rejoint — un fil de lumière, jamais un nom. Aucun mot, que du son ;
une onde s'éteint en soixante secondes. Quand trois ondes de deux mains
se rejoignent : **« LE VIDE TIENT LA NOTE. »** Un pupitre, en bas, lit la
conversation sans oreilles.

**La Braise** — changer d'appareil sans créer de compte. Sur l'ancien
corps, une ligne discrète forge un lien unique ; sur le neuf, on le
réclame — le ballot (souvenirs locaux) voyage chiffré, le serveur n'en voit
pas un octet ; l'ancien corps s'éteint. « ÉTEINDRE CE CORPS » — le seul
geste destructeur local, derrière une barrière rose : tout le vécu de
l'appareil s'efface, le Seuil attend un renaissant.

**L'Impact** — son propre registre, local. « CE QUI A RÉSONNÉ » et une
phrase (« Un écho a trouvé une présence, puis le silence. »), « Aucun rang.
Rien à collectionner. », quatre compteurs (Échos créés, Réceptions reçues,
Traces laissées, Échos lus) et la ligne : « Ces traces ne quittent pas cet
appareil. »

**L'Observatoire** — le tableau de bord du gardien, **sans contenu par
construction** : des compteurs, des formes, un spectre de trente jours,
une grille 8×8 du ciel, un semeur d'éclats. « Le gardien compte les
étoiles, jamais les mots. »

**Le reliquaire et la Bibliothèque du vide.** Sept objets gardés dans son
ciel (« LE GARDER DANS MON CIEL »), le huitième rend le plus ancien. Un
appui long sur CARTE ouvre la bibliothèque de tous les vestiges — on y
relit les éclats, leur source, leur note. Un vestige ne meurt pas.

**Le lundi.** Chaque lundi à 06h45 UTC — 07h45 à Paris en hiver, 08h45 en
été —, un poème du domaine
public rejoint l'éther — crédité, lisible par tous pendant une lune, puis
l'éther oublie. La vitrine nomme les poètes et les lundis, jamais les
poèmes. Le corpus compte trente poèmes [DÉPÔT
`supabase/snippets/artifact_backlog.sql`] : Hugo, Verlaine (trois fois),
Dickinson, Shelley, Baudelaire, Rossetti, Keats, La Fontaine (deux fois),
Blake, Rimbaud, Apollinaire, Nerval, Lamartine, Byron, Stevenson, Whitman,
Yeats, Charles d'Orléans, Mallarmé, Housman, Wordsworth, Emily Brontë,
Edward Thomas, Hardy, Teasdale, Burns, Clare.

### 3.7 La garde — le soin sans jugement

Trois étages, deux vivent sur l'appareil [DÉPÔT `CLAUDE.md` §sécurité ;
`LAUNCH_KIT` ; vitrine §07] :

1. **Les gardes** (anonymat, puis soin) : un lexique pur, zéro réseau.
   Quatre thèmes ouvrent les lignes qui écoutent — détresse (**3114**, le
   **15** ou le **112** en urgence), violences conjugales et familiales
   (**3919**), agression (**SOS Viols, 0 800 05 123 4**), enfance en danger
   (**119**). Elles **avertissent, ne bloquent jamais**, ne citent jamais
   les mots de l'auteur, une fois par secret. « La main se tend avant le
   scellement. » « Celui qui reçoit aussi. »
2. **Le signalement** : un motif — jamais un texte, jamais un nom — une
   fois par main et par objet.
3. **Le garde des traces**, côté serveur : la seule ligne en clair que
   l'éther voie ; seul **l'illicite** brûle (mineurs, contenus non consentis,
   enfance en danger) ; tout le reste reste. « La douleur n'est pas un
   délit, et la censure n'est pas du soin. »

### 3.8 La vie privée, par construction

Ni nom, ni courriel, ni numéro. Chiffré **sur l'appareil** (AES-256-GCM,
une clé neuve par écho) ; le serveur ne voit que du chiffré ; un dump de
la base tient des coffres sans clés. Aucun cookie publicitaire, aucun
traceur tiers, **aucun analytics** — les mesures du gardien sont des
compteurs sans contenu. Gratuit, sans pub, sans abonnement ; le code est
public (PolyForm Noncommercial) ; le soutien passe par GitHub Sponsors
seulement. [DÉPÔT `site/mentions.html`, vitrine §10, README]

### 3.9 Ce que la V4 apporte de neuf

La nouvelle version n'est pas un rafraîchissement : c'est **un autre
ciel**, et la même loi. Ce que le V4 ajoute [DÉPÔT
`docs/PORT_WEB_V4.md` §4 et §7 ; `poc/sky3d/README.md`] :

- **la 3D vraie** : les astres sont des mondes (relief, terminateur,
  atmosphère en liseré, Vénus porte ses anneaux, Polaris est un phare à
  six pointes) ; le trou noir en trois couches (l'ombre, le disque
  d'accrétion, la lentille gravitationnelle) ; une nébuleuse en trois
  voiles ; de la poussière ; un bloom sélectif ;
- **deux postures** — VUE OBLIQUE / VUE DU CIEL — et l'inclinaison à deux
  doigts ;
- **la main** : un réticule dessiné par la page — un point sous un anneau
  qui suit, qui cadre une lumière dans sa teinte, devient teal sur une
  porte, s'efface pendant la tenue ;
- **la Symphonie V4** : son spatialisé (HRTF — au casque, une note est à
  gauche, derrière, loin), quatre timbres, la tenue, la phrase, la
  jonction, l'accord de l'éther ;
- **la chanson** et son interface de composition ;
- **des vérités rendues** : les comètes visibles sur le vrai éther, les
  propres échos restent sur la carte, une voix par refus de l'éther (au
  lieu de tout « L'ÉTHER EST INJOIGNABLE. »), le rivage nommé, la mémoire
  d'artefacts emportée par l'extinction ;
- **l'accessibilité** : feuilles en DOM (lecteurs d'écran), ESPACE tient
  l'étoile, `prefers-reduced-motion` regardé en direct ;
- **la légèreté** : ≤ 350 Ko gz au chargement (contre plusieurs Mo), un
  seul appel de dessin par nuage, 60 fps, **zéro WAV** — tout le son est
  synthétisé à l'exécution ;
- **la sécurité durcie** : CSP stricte sans script inline, tout contenu
  utilisateur par `textContent`, jamais `innerHTML`.

## 4. L'histoire — la chronique datée, V1 → V4

> Quatre mois, un homme, des agents, zéro budget publicitaire. Plus de
> 515 commits du 31/08 au 30/12/2026 — dont 31 le premier jour et 139 le
> dernier. Quatre-vingt-quatorze tampons de version, de V3.1 à V3.94, puis V4.
> Chaque ligne ci-dessous porte sa source ; les verbatims d'Hugo sont
> cités tels quels, fautes de frappe comprises.

### 4.1 Vue d'ensemble — les cinq ères

| Ère | Quand | Ce qui se passe | Le mot d'Hugo |
|---|---|---|---|
| **1. Le jour premier** | 31/08/2026 | Le manifeste est archivé ; v1 puis v1.1 livrées le soir même. | — |
| **2. Le ciel devient un monde** | 01/09 → 08/09 | V3.1 → V3.28 : le système, le cadavre exquis, les vestiges, le ciel nommé, l'Observatoire, le Salon. Le code devient public. | « il faut que ça claque » |
| **3. L'immensité et la loi du ciel** | 10/09 → 29/09 | La campagne de l'immensité, la constitution, la loi du ciel, la garde douce. | « tout est encore trop condensé autour du trou noir, on doit sentir qu'on est dans un espace immense » |
| **4. Le lancement** | 09/09 → 11/2026 | Le moteur du lundi, la vigie, le lancement du 9/11. | « on répond et on détruit avec un message. C'est pas clair. Il faut simplifier » |
| **5. La reprise** | 12/2026 | La v1 « écrivains et poètes » (V3.93–V3.94), puis le ciel en 3D et la V4. | « une version threejs de kenos pour amener le projet dans une autre dimension » |

Sources des citations : `docs/ROADMAP_V3.md`, lignes 758 (V3.18), 2312
(V3.68) et 2370 (28/12) ; le verdict du 10/10 vient de la mémoire de
projet [JOURNAL].

### 4.2 Ère 1 — Le jour premier (31/08/2026)

Tout commence par un texte : le **manifeste produit V2** d'Hugo — « KENOS
// THE COSMIC INTROSPECTION ENGINE », Flutter + Supabase, trois piliers,
les mécaniques (l'éther et la carte, le Mindful Hold, le Sling-Shot, la
Symphonie, l'Aube), une dernière ligne : *KENOS : Preserve the silence.*
[DÉPÔT `docs/MANIFESTE_V2.md`]

Et le même jour, **31 commits** : « KENOS v1 — cosmic ether, single-read
echoes, bottle-in-the-sea loop » (`2c7c331`), puis v1.1 déclarée livrée
le soir même — le scellement réel au repos (Ether Seal, AES-256-GCM, une
clé par écho), le culling par secteur, la purge, l'haptique, « réduire
les animations », la dissolution en particules (shader GLSL), la CI
GitHub Actions avec pgTAP, la PWA déployée sur Vercel (`7dadda2`,
`bee9fc4`, `7ad8310`). **Le cœur cryptographique entier existe dès le
premier commit** : lecture unique atomique `FOR UPDATE SKIP LOCKED`,
réceptions sans contenu, traces en un seul geste.

Le manifeste est ensuite **audité et corrigé** — douze écarts au cahier
des charges initial sont consignés dans le README, dont une fuite majeure
(une politique RLS qui exposait le texte chiffré à tous les clients,
remplacée par une table totalement opaque et une RPC de métadonnées) et
une formule de parallaxe inversée. Le manifeste prévoyait un Sling-Shot
« cendres ou rebond » ; la feuille de route tranche la tension avec
l'éphémérité : le rebond devient le **phénix** — un écho relancé, re-scellé,
pour un seul nouveau lecteur.

### 4.3 Ère 2 — Le ciel devient un monde (1er → 8 septembre)

En une semaine, la carte 2D devient un système et le produit prend son
lexique [DÉPÔT `docs/ROADMAP_V3.md`] :

- **01/09** — V3.1 à V3.10 : la Symphonie Collective (V3.1), le phénix
  (V3.3), l'Aube (V3.4), **le Système** — trou noir, trois planètes,
  orbites, comètes (V3.7) —, **le Cadavre Exquis** à l'aveugle (V3.8), les
  **Vestiges** (V3.9), les extraits culturels sous portes scellées (V3.10).
- **02/09** — V3.6, V3.11, **V3.12** : la Symphonie spatialisée, la figure
  à l'angle d'or, **le champ de réception** — lire exige d'être à portée
  de l'œil — et le ciel vivant ; un smoke nocturne contre la prod.
- **03/09** — la vitrine `kenos-site.vercel.app` (`790142b`) ; la règle
  classique du cadavre (V3.13) ; la **constellation-chanson** (V3.14) ; le
  Jardinier, le Curateur, la bibliothèque dérivante — 32 éclats.
- **04/09** — le **ciel nommé**, sept mondes (V3.15–V3.21) ; l'Observatoire
  du gardien ; la mémoire de sept jours et le **reliquaire** ; le **Salon**
  — un lien est la porte (`fad13d9`) ; et, hors du code : **le dépôt
  devient public**, licence PolyForm Noncommercial, GitHub Sponsors
  (`f373842`) — « read, fork, learn; never sell ». La vitrine passe de six
  à neuf territoires. Ce jour-là : 44 commits.
- **05 → 08/09** — quotas journaliers, ciel lisible sur mobile (V3.22 →
  V3.25) ; l'origine, « la rive » (V3.26) ; le désow de la prod (le retrait des échos semés) ; **le
  guet quotidien du gardien** ; **un poème par semaine** ; et **le
  lexique du ciel** (`964bc4a`, V3.27) — écho, anneau, artefact, vestige.

Ce que l'ère laisse : le produit n'est plus une carte d'étoiles, c'est
**un monde avec sa géographie, sa culture et son gardien**.

### 4.4 Ère 3 — L'immensité et la loi du ciel (10 → 29 septembre)

**Les cadeaux et l'infrastructure (10 → 18/09).** Le kit de lancement est
posé (14/09) ; le Miroir vu avant l'écrit (V3.42) ; le Seuil garde toutes
les portes (V3.50) ; le premier parcours en anglais sur le web (V3.52) ;
les lunes passées nomment les poètes (V3.54) ; la Symphonie passe de six
à dix voix (V3.55) ; le **Semeur d'éclats** dans l'Observatoire (V3.57 :
l'IA propose, deux passes vérifient, un humain relit le goût). Le 18/09,
**les quatre cadeaux** (numérotés V3.30) : le Souffle, le temps sur les portes,
les signaux à la maison, la Bibliothèque du Vide.

**La Braise (19/09, V3.60).** Changer d'appareil sans créer de compte —
arbitrage d'Hugo : « garder son identité en restant anonyme — sans trahir
le projet » (`ROADMAP_V3.md:2010`).

**La campagne de l'immensité (19 → 22/09, V3.60e → V3.68).** Hugo regarde
le ciel et le dit huit fois, chaque fois un peu mieux, jusqu'au verdict.
C'est la séquence la plus parlante d'un making-of : huit allers-retours,
aucun « plus d'objets », à chaque fois une **loi** corrigée.

| Version | Le verdict [DÉPÔT `ROADMAP_V3.md`] | Ce qui a été corrigé |
|---|---|---|
| V3.60e | « trop condensé, ça respire pas — pas l'impression d'immensité recherchée » | le ciel respire |
| V3.61 | « tout est trop serré, on a pas l'impression d'espace — ajuste vraiment l'échelle » | l'échelle |
| V3.62 | « le trou noir est trop petit promotionnellement… il faut trou noir > planètes > lunes » | l'ordre du ciel |
| V3.63 | « penser à l'immensité, accentuer la sensation de voyage — on doit créer du vide » | le vide est un lieu |
| V3.64 | « toujours pas la sensation d'immensité, tout est encore trop proche » | distance réelle |
| V3.65 | « tout est concentré au centre, il faut exploiter plus de surface » | projection jamais étirée |
| V3.67 | « répartition moins linéaire… la Lune encore trop près du trou noir, on n'exploite pas l'espace » | le système s'ouvre |
| V3.68 | « tout est encore trop condensé autour du trou noir, on doit sentir qu'on est dans un espace immense » | le regard par défaut reculé, le système compacté — **le rapport entre les deux** |

Après la huitième correction : **« immensité atteinte »** (`ROADMAP_V3.md:2334`).
La leçon, notée dans le journal de fabrication : après trois tours à
étaler de la matière, il manquait une **division** — l'étendue du système
divisée par la fenêtre du regard valait plus de 1 ; l'œil vivait *dans*
le système, donc rien ne pouvait sembler immense. On a reculé le regard
par défaut et compacté le système [JOURNAL].

**La constitution (25/09, V3.75).** Hugo dicte sa cosmologie en un
paragraphe ; elle est reposée en loi numérotée : **le trou noir est le
seul centre** ; planètes et lunes gravitent ; les échos orbitent un astre
**selon leur intention** ; **la distance à l'astre, c'est l'âge** — une
pensée naît serrée contre son astre et s'en éloigne en pâlissant sur
trente jours ; les vestiges dérivent lentement. Une seule astronomie,
partout. Puis le ciel sort du carré (V3.77, « au-delà du carré ») et la
vitrine s'anime du même ciel (`85c7601`, 25/09).

**La loi du ciel (25 → 28/09, V3.74 → V3.87).** Quatre jours, une dizaine de versions,
trois verdicts d'Hugo, trois lois :

- « tout est figé, les astres doivent subir des rotations » (V3.74, 25/09)
  → **le ciel doit être vu pour tourner** : les tempos ralentis jusqu'à
  être lisibles en dix secondes de regard, jamais un manège.
- « les astres principaux sont trop proches les uns des autres et du trou
  noir » (V3.79, 27/09) → le système respire à l'échelle du regard ;
  **les tests ont eu raison** : une première tentative frôlait l'orbite
  de Polaris et sortait une lune du ciel stockable — les gardes l'ont
  attrapée avant la prod.
- « l'effet de destruction full screen est intéressant mais on avait
  travaillé une animation qui détruit grâce au trou noir » (V3.82, 28/09)
  → **la chute** : le grain de lumière qui spirale vers le gouffre ; et le
  murmure « LE GOUFFRE S'EST NOURRI. » quand il est hors cadre.

Et le verdict qui clôt la chasse, noté dans la mémoire de projet : **« on a
retrouvé de la stabilité »** (V3.81, 28/09) [JOURNAL — mémoire de projet,
absente du dépôt, à confirmer avant publication].

**La garde douce (29/09, V3.88 → V3.90).** Réponse à une demande d'Hugo
en trois impulsions : « béton sur la modération, aide contextuelle sans
jugement, zéro coût » [JOURNAL — mémoire de projet]. Trois gestes : les
gardes sur l'appareil (anonymat, soin), le signalement, le garde des
traces. Le **pacte de l'éther** se signe au seuil (V3.89) ; un pacte doit
rester lisible (V3.90). Et le **semis d'échos est retiré** (`6fcc709`) :
« il ne faut plus générer d'échos — il y en a suffisamment, juste des
vestiges pour nourrir le ciel régulièrement » [JOURNAL — idem]. Décision
de produit : **le ciel se nourrit de culture, pas de confidences
fabriquées.**

### 4.5 Ère 4 — Le lancement (septembre → novembre)

**Le moteur du lundi (07/09 →).** `kenos_artifact_backlog` + pg_cron
`kenos-artifact` : chaque lundi 06:45 UTC, un poème du domaine public
naît dans l'éther. Hugo sème le premier (07/09, Victor Hugo, « Demain,
dès l'aube ») ; puis tout est automatique — Verlaine (14/09), Dickinson
(21/09), Shelley (28/09), Baudelaire (05/10), Rossetti (12/10), Verlaine
« La lune blanche » (19/10), Keats (26/10), La Fontaine (02/11), Blake
(09/11), Rimbaud « Le Dormeur du val » (16/11). Onze naissances sans
faute. [JOURNAL — vigie ; la naissance du 2/11, La Fontaine, se déduit de
l'ordre du backlog]

**Nourrir le ciel (octobre).** Face à un ciel calme, la direction de produit
se fixe : **« on doit juste continuer à enrichir les vestiges »** — la
culture permanente plutôt que l'écho passager. Les chiffres d'usage, eux,
restent internes (§13.2). [JOURNAL — mémoire de projet]

**Les instruments (10/10 → 31/10).** V3.91 (21/10) : « la lecture lit, le
destin décide après » — l'écran de lecture est épuré (arbitrage d'Hugo du
10/10). V3.92 (25/10) : après quatre correctifs aveugles, on cesse de
deviner et on **déploye un instrument** — le HUD de télémétrie à quatre
doigts. Le protocole de livraison est posé (12/10) : **branche, PR, jamais
de push direct sur `main`, journal à chaque livraison**. Le 31/10, la
ligne du temps J-9 → J-0 : cible **lundi 9 novembre**.

**Le lancement (lundi 9/11).** Un lundi d'artefact — Blake, « The Tyger »,
naît à 06:45 UTC ; au matin, le ciel lu avant d'envoyer le monde ; semis
de vestiges « juste avant l'afflux » ; à 12h00, l'artefact du lundi ouvre
la vague ; puis les fenêtres de diffusion : Show HN, presse FR, salons,
boards. [DÉPÔT `LAUNCH_KIT.md` §1bis ; JOURNAL]

**Après.** Ce que la vigie a lu dans les jours qui ont suivi le lancement
reste interne : cela ne figure ni dans ce document, ni dans aucun contenu
public (§13.2).

### 4.6 Ère 5 — La reprise (décembre)

**L'ancre (10/12).** Le dossier reprend sur une seule page d'intention
(`docs/ANCRAGE.md`) : deux gestes humains, se décharger et être le
témoin ; la friction est le produit.

**La v1 « écrivains et poètes » (15/12).** Décision d'Hugo : avant tout
envoi de recrutement, **améliorer le produit pour les écrivains et les
poètes**, sur trois axes — *la contrainte* (une porte d'entrée pour les
écrivains), *le retour* (la trace d'écrivain), *la trace qui reste*
(l'anthologie de la lune). Le texte est le sien, consigné tel quel
(`docs/ECRIVAINS_V1.md`). Tension de fond, écrite noire sur blanc : « un
écrivain cherche des lecteurs et une reconnaissance ; Kenos offre un seul
lecteur, anonyme, sans retour. » Livré le même jour : **V3.93 « la
promesse dit vrai »** (PR #34 : la vitrine, le Seuil et le Miroir disent
le retour — « tu sauras seulement qu'on l'a lu ») et **V3.94 « l'accueil »**
(PR #35 : le HUD n'ouvre jamais sur un zéro — « LE CIEL ATTEND TON ÉCHO »,
la barre d'installation attend le pacte, le galet dit « ÉCRIRE »). Le
24/12, l'atelier passe en première ligne sur la vitrine (PR #36).

*Pour le contenu : la cible prioritaire au moment de la bascule est
**les écrivains et les poètes** — l'atelier (constellations, salon,
chanson) est leur porte d'entrée.*

**Le ciel en 3D (28 → 30/12).**

- **28/12** — Hugo ouvre la piste : « une version threejs de kenos pour
  amener le projet dans une autre dimension » (`ROADMAP_V3.md:2370`,
  `MILESTONE_LOG.md:310`). Le soir même, la **preuve de concept** existe
  (`poc/sky3d/`) : le ciel en vraie 3D, et la boucle entière du produit
  simulée — on entre, on écrit, on lance, on tient, on lit, on décide, on
  reçoit le signal ; 60 fps ; et une **sonde de parité** : 102 valeurs
  mesurées contre le ciel Flutter, 0 dérive.
- **29/12** — le jugement tombe : « vraiment un bon début… il faut
  finaliser cette version qui va remplacer notre ancienne version »
  (`ROADMAP_V3.md:2400`, `MILESTONE_LOG.md:312`). Le même jour : le ciel
  V4 (mondes éclairés, trou noir en trois couches, nébuleuse, bloom), la
  **Symphonie V4** (« passer un niveau »), la couche statistiques
  (« retrouver notre couche statistiques »), la main, les constellations,
  le Miroir complet, la modération et le soin ; le **plan du port**
  (`docs/PORT_WEB_V4.md`) ; la **phase 0** rendue le soir ; et, à 23 h,
  sur « Faut aller au bout des choses ! », la branche poussée et la PR #38.
- **30/12** — les phases 1 à 4 : le POC entier porté en TypeScript
  (phase 1, à 0 h 45) ; l'éther réel joué à trois voyageurs ; la
  **parité croisée prouvée dans les deux sens** — un écho lancé du V4 lu
  par le Flutter, l'inverse, la trace dans les deux sens ; les médias
  (phase 2) ; la culture — vestiges, constellations, l'Observatoire, les
  salons, la Braise (phase 3) ; la parité fine et un **audit visuel écran
  par écran** — seize écrans, 79 captures (phase 4) ; la chanson et son
  interface de composition, seize preuves sur téléphone et bureau. En
  route, Hugo trouve lui-même une régression : « des boutons non
  traduits » — un navigateur « français, puis anglais » voyait le premier
  parcours en anglais ; corrigé le jour même : la première langue seule
  décide.
- **Décision du 30/12** — **l'arbre Flutter ne part pas** : « on garde la
  possibilité de faire une app Android rapidement derrière ». Il reste la
  porte native (Android, iOS) du produit.

**Où ça en est, ce soir du 30/12** : en production, l'app Flutter V3.94
(`kenos-lemon.vercel.app`). Le V4 existe en prévisualisation
(`kenos-web-v4.vercel.app`) et attend **la bascule** — quatre migrations
à appliquer sur l'éther, puis `KENOS_BASCULE=1 make deploy-web`, chaque
geste sur le oui d'Hugo ; le Flutter reste déployable à l'identique
sept jours, `make deploy-rollback` en cas de retour. **Rien en prod avant
la phase 5.** [DÉPÔT `PORT_WEB_V4.md` §7]

### 4.7 Les mots d'Hugo — la table des verbatims

À utiliser tels quels — ce sont des paroles de chantier ;
ceux marqués **[JOURNAL]** viennent de la mémoire de projet des sessions
et non du dépôt — à confirmer avant publication.

| Quand | Le mot | Où |
|---|---|---|
| 04/09 | « On a fait pas mal de choses… il faut que ça claque. » | `ROADMAP_V3.md:758` |
| 04/09 | « on garde KENOS » (la voix du produit reste française) | `ROADMAP_V3.md:671` |
| 19/09 | « J aimerai voir passer des étoiles filantes » | commit `feef4b9` |
| 19/09 | « garder son identité en restant anonyme — sans trahir le projet » | `ROADMAP_V3.md:2010` |
| 19 → 22/09 | les huit verdicts de l'immensité (§4.4) | `ROADMAP_V3.md:2096-2334` |
| 17/09 | « le processus doit passer par l'Observatoire » | `ROADMAP_V3.md:1958` |
| 25/09 | « tout est figé, les astres doivent subir des rotations » | commit `85402fd` |
| 25/09 | « regarde ce que ça donne sur desktop… c'est clair pour toi ? » | [JOURNAL] |
| 25/09 | « faut se lâcher, vends du rêve » (la vitrine vivante) | [JOURNAL] |
| 27/09 | « les astres principaux sont trop proches les uns des autres et du trou noir » | commit `07952d9` |
| 27/09 | « les échos vivent autour de leur astre et les astres autour du trou noir — il faut une logique de fonctionnement stable. » | [JOURNAL] |
| 27/09 | « les échos se téléportent, apparaissent et disparaissent » | [JOURNAL] |
| 28/09 | « les échos apparaissent et disparaissent, leur mouvement doit être fluide et permanent » | [JOURNAL] |
| 28/09 | « ils s'agglutinent un peu trop » | [JOURNAL] |
| 28/09 | « les orbites mieux répartis mais garder un effet de profondeur — pas évident » | [JOURNAL] |
| 28/09 | « rupture d'animation quand on se déplace — ça fige puis ça reprend » | [JOURNAL] |
| 28/09 | « on ne voit jamais l'animation vers le trou noir à cause de la demande de réaction » | [JOURNAL] |
| 28/09 | « pas le temps de voir quoi que ce soit » | [JOURNAL] |
| 28/09 | « on a retrouvé de la stabilité » | [JOURNAL] |
| 29/09 | « pourquoi le site redirige ?? » | [JOURNAL] |
| 29/09 | « il ne faut plus générer d'échos — il y en a suffisamment, juste des vestiges pour nourrir le ciel régulièrement » | [JOURNAL] |
| 29/09 | « béton sur la modération, aide contextuelle sans jugement, zéro coût » | [JOURNAL] |
| 08/10 | « on doit juste continuer à enrichir les vestiges » | [JOURNAL] |
| 10/10 | « on répond et on détruit avec un message. C'est pas clair. Il faut simplifier » | [JOURNAL] |
| 24/10 | « chargement puis blank page » · puis « Ok ca redémarre.. on reprend les améliorations » | [JOURNAL] |
| 15/12 | « je suis tes préférences » · « ouvre le pas 2 » | `MILESTONE_LOG.md:229`, `:235` |
| 28/12 | « une version threejs de kenos pour amener le projet dans une autre dimension » | `ROADMAP_V3.md:2370` |
| 29/12 | « vraiment un bon début… il faut finaliser cette version qui va remplacer notre ancienne version » | `ROADMAP_V3.md:2400` |
| 29/12 | « Faut aller au bout des choses ! » | `MILESTONE_LOG.md:314` |
| 29/12 | « On n'est pas encore au niveau fonctionnel de notre app en ligne » | `poc/sky3d/README.md` |
| 29/12 | « améliorer le cursor, pas joli » | `poc/sky3d/README.md` |
| 29/12 | « passer un niveau » (la Symphonie) · « retrouver notre couche statistiques » | `PORT_WEB_V4.md:31-32` |
| 30/12 | « des boutons non traduits » | `PORT_WEB_V4.md:223` |
| 30/12 | « on garde la possibilité de faire une app Android rapidement derrière » | `PORT_WEB_V4.md:615-617` |
| 30/12 | « Oui continue » | `MILESTONE_LOG.md:320` |

**Comment s'en servir.** Ces paroles ne sont pas des slogans : elles sont la
matière d'un making-of. Le récit qui en sort tout seul — *un homme regarde
un ciel, et dit huit fois « trop condensé » ; après la huitième correction,
il dit « immensité atteinte »* — en dit plus sur la méthode que n'importe
quelle déclaration d'intention.

### 4.8 Les leçons de fabrication — la matière d'un making-of

Ce que l'histoire enseigne, tel que le journal le note [JOURNAL] :

1. **Le vrai correctif est structurel, jamais « plus d'objets ».** Chaque
   « toujours trop condensé » a eu pour réponse une loi (projection,
   géométrie, répartition), pas un ajout.
2. **Quand tout semble condensé, calculer le rapport d'abord.** L'œil
   vivait dans le système ; aucun arrangement de matière ne peut sembler
   immense de l'intérieur.
3. **Les tests ont eu raison.** Une première échelle du système frôlait
   l'orbite de Polaris et sortait une lune du ciel stockable — les gardes
   l'ont attrapée avant la prod.
4. **Quand un bug visuel survit à quatre correctifs, on cesse de deviner
   et on instrumente** — la télémétrie à quatre doigts (V3.92) transforme
   les yeux de celui qui regarde en instrument de mesure.
5. **Un ciel figé se lit comme une app cassée.** « Réduire les animations »
   calme le ciel, il ne le fige jamais ; la fenêtre de lecture de dix
   secondes reste, c'est le produit.
6. **Une phase se calcule, elle ne se divise pas.** Le vieillissement
   faisait varier la période d'orbite, mais la phase restait un quotient :
   chaque écho tournait sur lui-même une dizaine de fois par seconde,
   illisible à l'œil. Corrigé par une intégrale.
7. **La main passe avant l'éther.** Une synchro qui arrive au milieu d'un
   geste attend un temps calme ; la main du voyageur ne se fige jamais.
8. **Un commit vert n'est pas un prod servi ; un déploiement n'est pas un
   push.** Trois choses à confirmer séparément : commit, déploiement, push.
9. **On ne contourne jamais un garde.** Quand un contrôle refuse, on
   corrige la cause — jamais on ne reformule pour passer.
10. **Fidèle ne veut pas dire bug pour bug.** Le port V4 a listé vingt-quatre
    dérives de l'ancien client et ne les a pas copiées.
11. **La voix habille les portes, jamais les confidences.** Le contenu
    utilisateur n'est jamais traduit.

## 5. La voix — lexique et règles d'écriture

> « Sobre, jamais une leçon. » — la voix kenos, telle que le kit de
> lancement la définit [DÉPÔT `LAUNCH_KIT.md` L187].

### 5.1 Les deux voix

Tout ce que KENOS dit vient de l'une de deux bouches — et la typographie
les distingue à l'écran :

| | **La machine** | **L'humain** |
|---|---|---|
| Police | Space Mono | Playfair Display |
| Forme | CAPITALES, lettres espacées | bas de casse, romain ou italique |
| Taille à l'écran | 8–11 px (discrète) | 15–34 px (la confidence : 22 px) |
| Rôle | commande, compte, avertit, murmure | porte les confidences, les images |
| Exemples | « LE CIEL ATTEND TON ÉCHO » · « TROP LOIN. RAPPROCHE-TOI. » · « DESTRUCTION IMMINENTE. » · « SCELLÉE — MÊME TU NE LA RELIRAS PLUS » · « L'ÉCHO S'EST DISSOUS. » | « Ce qui franchit l'horizon ne revient pas. » · « On donne pour se libérer. » · « Sois doux avec les inconnus. » · « Aucun rang. Rien à collectionner. » |

La règle qui les sépare : **la machine dit un fait, l'humain dit une
image.** « CET ÉCHO S'EST DISSOUS AILLEURS. » (la machine) — « son destin
t'appartient » (l'humain, en italique juste dessous).

### 5.2 Les règles d'écriture

1. **Tutoiement**, partout. Jamais « vous ».
2. **« On » plus que « tu dois »** : « On donne pour se libérer. »
3. **Phrases courtes, un fait par phrase.** Le concret avant l'abstrait :
   trois secondes, dix secondes, cent quarante signes, trente jours, un
   lundi.
4. **Jamais de point d'exclamation. Jamais de superlatif.** Pas de
   « révolutionnaire », « unique », « incroyable ». Le produit se décrit.
5. **Sobre, jamais une leçon.** On n'explique pas au lecteur ce qu'il
   devrait ressentir.
6. **La friction se dit comme une vertu**, elle ne s'excuse pas :
   « FRICTION COMME VERTU. » dit l'éther quand on écrit trop vite.
7. **Le vide est un lieu, pas un manque** : « Le vide comme disponibilité,
   pas comme manque » [DÉPÔT `assets/vestiges.json`, v007].
8. **Les capitales gardent leurs accents** : « LE PACTE DE L'ÉTHER »,
   « AVANT QUE ÇA DÉRIVE », « SCELLÉES ».
9. **La destruction a ses mots** : brûler, dissoudre, l'éther oublie, le
   gouffre s'est nourri — jamais « supprimer », « effacer », « suppr ».
10. **L'apostrophe typographique (’) dans les contenus** [À VALIDER — le
    code du produit mélange encore les deux].

### 5.3 Les mots pour les personnes

| Mot | Ce qu'il désigne | Jamais |
|---|---|---|
| **voyageur** | celui qui traverse le ciel | « utilisateur », « user » |
| **corps** | un compte anonyme — « éteindre ce corps », « ce corps a transmis sa braise » | « compte », « profil » |
| **main** | celui qui écrit une ligne — « une ligne par main », « ta main porte des poèmes d'étrangers » | « membre », « contributeur » |
| **inconnu**, **étranger** | l'autre — « un poème d'étrangers », « sois doux avec les inconnus » | « la communauté » |
| **l'auteur**, **le lecteur** | les deux rôles de la boucle — « le lecteur unique » | « expéditeur », « destinataire » |
| **gardien** | celui qui veille — l'Observatoire, « le gardien compte les étoiles, jamais les mots » | « admin », « modérateur » |
| **semeur** | celui qui sème un salon, un anneau, des éclats | « créateur », « influenceur » |

### 5.4 Les mots à ne pas employer

- **« réseau social » seul** — toujours « l'anti-réseau social » ; jamais
  « le réseau » pour parler de KENOS.
- **« message », « post », « contenu », « consommer »** — une pensée, un
  écho, lire. (Le terme « message » n'apparaît que pour dire ce qu'il n'y
  a pas.)
- **« like », « commentaire », « abonné », « follower », « engagement »** —
  uniquement dans la négation : « pas de likes, pas de commentaires ».
- **« artefact » pour un vestige** — loi du ciel (§0).
- **« thérapie », « santé mentale », « guérir », « apaiser l'anxiété »** —
  KENOS n'est pas un soin ; il « fait plus simple, et plus tôt ». Aucune
  promesse thérapeutique, jamais.
- **« l'IA » comme argument** — l'IA est un outil de fabrication et une
  garde discrète (le semeur d'éclats, le garde des traces) ; le produit
  n'en fait pas une fonction vendue.
- **« sécurisé », « anonyme garanti »** — on dit les faits : « chiffré sur
  ton appareil », « aucun nom, aucun courriel, aucun numéro ».
- **L'urgence, le FOMO, le compte à rebours marketing** — le produit est
  l'inverse ; le seul compte à rebours est celui de la lecture, et il
  détruit.
- **Les emoji** — aucun dans les textes de marque ; à la rigueur un seul,
  jamais deux.

### 5.5 Ce que la traduction ne touche jamais

Le français est canonique. L'anglais n'habille que le premier parcours
(Seuil, pacte, Miroir, révélation, destin) et seulement sur le web, quand
la **première langue** de la plateforme est l'anglais. Ne sont **jamais
traduits** : le contenu des utilisateurs, la feuille du signal, le HUD,
le ciel, les territoires, les salons, les noms de notes (DO RÉ MI SOL LA).
Pour un contenu EN, traduire la voix, jamais une confidence.

Le petit dictionnaire du premier parcours [DÉPÔT `client/src/voice/`,
`ether/wire.ts`] :

| FR (canon) | EN |
|---|---|
| se vider de soi-même | emptying of oneself |
| ENTRER | ENTER |
| J'ACCEPTE — JE RENTRE | I ACCEPT — I ENTER |
| LE PACTE DE L'ÉTHER | THE PACT OF THE ETHER |
| MIROIR · La formulation du vide | MIRROR · The shaping of the void |
| RENONCER | RENOUNCE |
| SCELLER & LANCER | SEAL & RELEASE |
| APAISER · CONFIER · ÉCLAIRER | SOOTHE · CONFIDE · ILLUMINATE |
| « Ce qui cherche un peu d'air. » | "What is looking for a little air." |
| « Ce qui pèse et demande à être déposé. » | "What weighs and asks to be set down." |
| « Ce qui veut simplement exister un instant. » | "What simply wants to exist for a moment." |
| ÉCRIRE | WRITE |
| SIGNAL BROUILLÉ… | SIGNAL SCRAMBLED… |
| RELANCER · REPOSER | RELAUNCH · LAY IT TO REST |
| REPARTIR SANS RIEN | LEAVE WITH NOTHING |
| TON ANONYMAT EST LE CONTRAT | YOUR ANONYMITY IS THE CONTRACT |
| AVANT QUE ÇA DÉRIVE | BEFORE IT DRIFTS |
| REVIENS DANS 20 SECONDES. FRICTION COMME VERTU. | COME BACK IN 20 SECONDS. FRICTION AS A VIRTUE. |

### 5.6 Trente phrases canoniques — pour habiller un contenu

Toutes exactes, toutes sourcées [DÉPÔT `client/src/`, `CLAUDE.md`, vitrine] :

**Le Seuil et le pacte**
1. « Aucun profil, aucun nom, aucune trace de toi. »
2. « Chaque écho ne peut être lu qu'une seule fois, par une seule personne — jamais toi. »
3. « Rien à gagner. Pas de likes, pas de commentaires. On donne pour se libérer. »
4. « Ici, personne n'a de nom. Ce que tu scelles part illisible — même pour nous. »
5. « Une pensée, un seul inconnu, une seule lecture. Puis le vide. »
6. « La seule ligne en clair est gardée : l'illicite brûle, la douleur reste libre. »
7. « Sois doux avec les inconnus. L'anonymat est le contrat. »

**Le Miroir et l'envoi**
8. « Écris ce que tu ne dis nulle part. Personne ne saura. Même pas toi, après. »
9. « Une seule lecture — aucune trace de toi — tu sauras qu'on t'a lu. »
10. « SCELLÉE — MÊME TU NE LA RELIRAS PLUS »
11. « TROP RAPIDE. RESPIRE, PUIS RECOMMENCE. »

**La lecture et la fin**
12. « ÉCHO INTERCEPTÉ — LECTURE UNIQUE »
13. « LECTURE UNIQUE — CE QUE TU LIS SE DISSOUT »
14. « DESTRUCTION IMMINENTE. »
15. « L'ÉCHO S'EST DISSOUS. / son destin t'appartient »
16. « Relancer — un autre la lira » · « Reposer — le laisser en paix »
17. « CET ÉCHO S'EST DISSOUS AILLEURS. »
18. « LE GOUFFRE S'EST NOURRI. »

**La trace et le signal**
19. « As-tu été touché ? »
20. « Laisse une trace — une ligne, sans réponse possible. Celui qui a lancé cet écho ne saura jamais qui tu es. »
21. « une ligne, puis le vide »
22. « TON ÉCHO A ÉTÉ LU » · « Un inconnu l'a intercepté quelque part dans le vide… »
23. « LE SIGNAL N'EXISTE QU'UNE FOIS… »

**Le ciel et la culture**
24. « TROP LOIN. RAPPROCHE-TOI. »
25. « Ce qui franchit l'horizon ne revient pas. »
26. « Les pensées gravitent autour de ce qu'on leur confie. »
27. « Ici dérivent les errants — et le vide est plus vaste. »
28. « TU OUVRES LE POÈME — LA PREMIÈRE LIGNE EST À TOI. »
29. « CECI NE BRÛLE PAS — IL REVIENDRA »
30. « L'astronome ne lit aucun message. Il compte les étoiles. »

## 6. Comment on la fabrique — la méthode

> À raconter dans un making-of : ce n'est pas une startup, c'est un
> chantier tenu par un homme et des machines, avec des règles.

### 6.1 Les mains

**Un homme.** « Je développe seul, sans budget, une application française
qui refuse tout ce qui fait un réseau social » [DÉPÔT `LAUNCH_KIT.md`
L275]. Hugo Lallain — Calais, Nord de la France ; co-fondateur de l'agence
Akawam (2008–2026), aujourd'hui studio Telos et missions indépendantes *(bio publique —
à valider avant usage dans un contenu)*.
Le dépôt est public sous le compte **Jahoz** (avec un Z) :
`github.com/Jahoz/kenos`.

**Des agents.** Le produit est écrit, testé, déployé et surveillé avec des
sessions d'agents (ZCode), chacune sur une branche, une PR, un journal.
Certaines vagues de travail ont coûté des millions de jetons [JOURNAL].
L'agent n'invente pas :
il lit le dépôt, pose objectif / périmètre / définition de fini / condition
d'arrêt, et rend compte avec preuves.

**La boucle du jugement.** Hugo teste sur sa PWA et son téléphone, envoie
une capture, un verdict court. À chaque tour, l'agent cherche la **loi**
fausse avant le pixel : la réponse à « trop condensé » n'a jamais été
« plus d'objets », toujours une règle corrigée — projection, géométrie,
répartition (§4.4).

### 6.2 Le contrat d'exécution — les règles du chantier

Lu par toute session avant de travailler [DÉPÔT `AGENTS.md`] :

- **Commencer par** : objectif, périmètre, définition de fini, condition
  d'arrêt.
- **Livrer petit et complet** ; refuser la dérive de périmètre (tout le
  reste part en « Roadmap+ »).
- **Design Readiness Gate** avant toute interface ; **jamais de design
  importé d'un autre projet**.
- **Le lexique du ciel est la loi** ; l'atomicité de la lecture unique est
  sacrée ; `encrypted_text` ne fuit jamais côté client ; le ROSE est
  réservé à la destruction ; le contenu utilisateur n'est jamais traduit.
- **Le protocole de livraison** (règle du 12/10) : branche dédiée, PR vers
  `main`, **jamais de push direct** ; `MILESTONE_LOG.md` tenu à chaque
  livraison ; le déploiement se fait par la CLI Vercel, **jamais par push**.
- **On ne contourne jamais un garde** : quand un contrôle de sécurité
  refuse une écriture, on corrige la cause dans le code.

### 6.3 Les preuves — comment on sait que ça tient

| Preuve | Combien | Où |
|---|---|---|
| Suite Dart (Flutter) | ~544 tests dans 78 fichiers | `make test` |
| Invariants SQL (pgTAP) | 325 invariants, 17 fichiers | `make db-test` |
| Client V4 | 575 tests dans 69 fichiers | `make client-check` |
| Boucle réelle sur PostgREST | 28 vérifications | `make e2e` |
| Smoke nocturne contre la prod | 41 ✓ / 0 ✗ en 29 s | `scripts/smoke_prod.sh` |
| Vigie quotidienne (lecture seule) | chaque matin — ciel, backlog, vitrine | `make prod-watch` |
| Sonde de parité du ciel | 336 valeurs (102 le 28/12, puis 324, puis 336 le 29/12), pire écart 1,11e-16, 0 dérive | `poc/sky3d/parity/` |
| Parité croisée V4 ↔ Flutter | prouvée dans les deux sens, captures datées | `docs/assets/parite-croisee-*` |
| Audit visuel écran par écran | 16 écrans, 79 captures | `PORT_WEB_V4.md` §7 |
| Captures datées | 140 fichiers | `docs/assets/` |
| Scans de sécurité (mimosa) avant chaque mise en production | jamais « le projet est sûr » : phase 0, 0 constat ; phase 4, trois avis à lire (deux « moyen », un « haut ») | `PORT_WEB_V4.md` §8.10 |
| Budget de bundle | ≤ 350 Ko gz (tenu : 311 Ko au premier chargement) | `client/budget.json` |

Et les nombres de la fabrique : **44 migrations SQL**, **21 RPC + 7
gardiens + 5 Edge Functions**, **12 clés d'état local**, **115 appels de
voix** dont 109 portés en anglais.

### 6.4 La pile

- **Client** : Flutter/Dart (V1 → V3.94, encore en prod, porte native
  demain) → **TypeScript strict + three.js + Vite, sans framework d'UI**
  (V4 : « le produit est un canvas et des feuilles DOM »).
- **Backend** : Supabase — PostgreSQL, RPC atomiques `SECURITY DEFINER`,
  Edge Functions, `pg_cron` (la purge chaque heure à :17, le jardinier
  chaque jour, l'artefact chaque lundi), Vault pour les clés.
- **Chiffrement** : AES-256-GCM sur l'appareil, une clé de 256 bits par
  écho, échangée une seule fois dans la transaction de lecture.
- **Hébergement** : Vercel (le site, la PWA, le client V4), Supabase
  (données, région européenne).
- **Zéro budget** : paliers gratuits (Vercel Hobby, Mistral, Groq, Google
  AI Studio) ; « propager le sanctuaire sans dépenser un euro » ; le seul
  canal de soutien est GitHub Sponsors.

### 6.5 La bascule — comment on change de client sans casser le produit

Le port V4 est un cas d'école, à raconter tel quel [DÉPÔT
`PORT_WEB_V4.md`] :

1. **Le backend ne bouge pas** : les deux clients lisent le même éther.
2. **Les liens en circulation continuent de marcher** (`/#/…`) ; les clés
   locales sont lues dans leur format d'origine — un voyageur qui traverse
   ne perd rien.
3. **La parité se prouve face à face** : un écho lancé du V4 est lu par le
   Flutter, l'inverse ; la trace dans les deux sens.
4. **Fidèle ne veut pas dire bug pour bug** : 24 dérives de l'ancien client
   sont listées, la plupart corrigées en portant.
5. **Rien en prod avant la dernière phase**, puis **sept jours** les deux
   clients côte à côte, un retour arrière en une commande.
6. **Chaque geste de la bascule attend un oui.**

## 7. Le design — guide visuel

> Identité : **« Cosmic Zen / Dark Introspection »** [DÉPÔT registre de
> design du portefeuille, entrée `kenos`]. Interdits par défaut : les
> widgets Material, les surfaces claires, les listes et les fils.
> Toutes les valeurs ci-dessous sont lues dans `client/src/styles.css` et
> `client/src/sky/tokens.ts` (le V4), hérités de `lib/core/constants/`
> (le Flutter).

### 7.1 La palette

| Nom | Hex | Ce qu'il porte | Jamais |
|---|---|---|---|
| **Void Black** | `#030508` | le fond universel — le vide | — |
| **Void Black Deep** | `#07090F` | le fond des feuilles de verre, des surfaces | comme encre |
| **Pure Light** | `#F4F4F6` | l'encre ; le cœur d'un écho ÉCLAIRER | comme fond |
| **Teal** | `#14B8A6` | **APAISER** ; les portes, les boutons, les accents du HUD | en aplat plein |
| **Cyan** | `#22D3EE` | le halo d'APAISER ; la première ligne du HUD ; le murmure machine ; une chanson ouverte | — |
| **Purple** | `#8B5CF6` | le cœur d'un écho CONFIER ; le timbre « souffle » de la Symphonie | — |
| **Indigo** | `#6366F1` | le halo de CONFIER ; les réceptions reçues | — |
| **Gris lavande** | `#B9BBD0` | le halo d'ÉCLAIRER | — |
| **Ember** (braise) | `#F59E0B` | la braise : nœud d'origine, ancre de salon, l'Aube, une ligne de ma main, un artefact gardé | en bouton |
| **Ember doux** | `#D97706` | la braise en retrait | — |
| **Rose** | `#F43F5E` | **la destruction, et rien d'autre** : l'anneau du gouffre, la barre du compte à rebours, la barrière d'extinction | partout ailleurs |
| **Rose texte** | `#FB7185` | « DESTRUCTION IMMINENTE. », le chiffre du compte à rebours | partout ailleurs |

Les teintes du ciel, pour qui les recrée : disque d'accrétion du blanc
chaud `#FFE4D6` vers le rose `#FB7185` puis le profond `#7F1D2E`, sur une
ombre **noire pure** `#000000` ; poussière `#C9CFDD` ; une teinte chaude
`#F3DDBA` ; errants `#9AA3B8` ; corps gris `#AEB6C9` et `#8F9BB8`.

**Les habitudes d'opacité** : la première ligne du HUD en cyan à 55 %, la
seconde en lumière à 28 % ; les filets à blanc 6 % et 14 % ; une porte :
texte teal à 95 %, fond teal à 8 %, bord teal à 40 %, en pilule. Le seul
dégradé de marque : **teal → cyan → indigo**, sur le titre de la vitrine.

**Le rose, précisément.** Il n'est pas « une couleur de la marque » : c'est
la couleur d'un événement. Dans une vidéo, il n'apparaît que pour la
destruction — l'anneau du trou noir, la fin d'une lecture, l'extinction
d'un corps.

### 7.2 La typographie

Deux polices, deux bouches. Toutes deux **SIL Open Font License** (libres
d'usage, y compris embarquées dans une vidéo) [DÉPÔT commentaire
`styles.css:4-5`].

| | Playfair Display | Space Mono |
|---|---|---|
| Graisses embarquées | 400, romain et italique | 400 et 700 |
| Rôle | **l'humain** — les confidences, les souffles, les titres, les plaques des astres | **la machine** — HUD, portes, étiquettes, compteurs, murmures |
| Casse | bas de casse ; l'italique pour ce qui vient du ciel | CAPITALES espacées sur les portes et le HUD |
| Polices de repli | Iowan Old Style, Palatino Linotype, Georgia | ui-monospace, SF Mono, Menlo, Courier New |

**L'échelle, telle que l'écran la porte** [DÉPÔT `client/src/styles.css`] :

| Élément | Police | Taille | Détails |
|---|---|---|---|
| « KENOS » du Seuil | Playfair | 46 px | interlettrage 14 px (≈ 0,3 em), lumière pleine |
| *se vider de soi-même* | Playfair italique | 15 px | lumière à 55 % |
| Les trois règles du Seuil | Playfair | 15 px | interligne 1,6, lumière à 80 % ; le numéro `01` en mono 9 px, teal |
| Ligne 1 du HUD (« 120 ÉCHOS — DÉMO ») | Space Mono | 9 px | interlettrage 3 px, cyan à 55 % ; teal s'il y a un signal |
| Ligne 2 du HUD (« DÉRIVE … · LE GOUFFRE · V4 ») | Space Mono | 8 px | interlettrage 3 px, lumière à 28 % |
| Les portes du HUD (« SON ─ ON · ONDES · IMPACT ») | Space Mono | 10 px (11 px ≥ 700 px de large) | capitales, interlettrage 2,5 px |
| Murmure machine (« LE CIEL SOUFFLE — 17 S ») | Space Mono | 10 px | interlettrage 4 px, cyan à 75 % |
| Surtitre (« UNE LIGNE, À L'AVEUGLE ») | Space Mono | 10 px | interlettrage 5 px |
| **La confidence lue** | Playfair | **22 px** | interligne 1,5 ; italique 18 px après le destin |
| Le pacte de l'éther | Playfair italique | 16,5 px | interligne 1,75, lumière à 92 % |
| « L'AUBE » | Space Mono | 10 px | interlettrage 6 px, braise à 75 % |
| Le nom d'un astre (plaque) | Playfair | 34 px | sa nature en mono 8,5 px cyan |
| Titre d'un poème refermé, titre de la Braise | Playfair italique | 26 px | interligne 1,5 |
| « CE QUI A RÉSONNÉ » (Impact) | Playfair italique | 20 px | teal |
| Le compte à rebours | Space Mono | — | `10.0 S`, rose `#FB7185` |

Sur la vitrine : corps en Space Mono 14 px interligne 1,7 ; surtitres
10 px, interlettrage 0,35 em, capitales, cyan ; titres en Playfair 600 ;
marque en Playfair, interlettrage 0,5 em ; le chiffre héros (144) en
Playfair 96 px.

**La marque écrite** : `KENOS` en Playfair, capitales, très espacé — ou, au
chargement, `K E N O S`. Il n'existe **pas de logo vectoriel** : seulement
des icônes PNG (192/512, régénérables par `tool/gen_icons.py`) et, pour
l'avatar des comptes, un candidat retenu en septembre — « l'écho » : un
noyau et son anneau de charge teal, lisible à 20 px (le fichier ne s'est
pas retrouvé : le prompt pour le régénérer est au §10.5) [JOURNAL].

**Interdits typographiques** : pas de graisse lourde, pas de condensée,
pas d'effet (néon, relief, contour), pas de plus de deux polices, pas de
capitales en Playfair hors du mot KENOS.

### 7.3 La matière — à quoi ressemble le ciel V4

À décrire ainsi dans un prompt, parce que c'est cela que l'écran montre
[CAPTURE `client-v4-2026-12-30-ciel.png`, `…-telephone.png` ;
`poc/sky3d/README.md` §« Le ciel V4 »] :

- **Le gouffre** — un trou noir en trois couches : l'**ombre**, noire
  pure, qui avale les lumières derrière elle ; le **disque d'accrétion**,
  dans le plan — un liseré blanc au bord de l'horizon, puis le rose, puis
  le profond, avec des filaments en cisaillement, plus brillant du côté
  qui vient vers l'œil ; la **lentille** — un anneau de photons qui colle
  à l'ombre et l'arc du disque lointain replié au-dessus (épais vu de
  bord, absent vu du ciel). Un flux de matière tombe sans fin.
- **Les mondes** — des sphères éclairées par Polaris : relief par bruit,
  terminateur doux, bord assombri, atmosphère en liseré. Vénus porte ses
  anneaux dans le plan ; Polaris est un phare — cœur blanc, six pointes,
  couronne qui respire ; chaque voie laisse un sillage.
- **La nébuleuse** — trois voiles de bruit repliés l'un par l'autre, en
  teal et violet très sombres, une parallaxe d'un poil ; poussière en deux
  couches, mottes proches qui enveloppent ; scintillement du fond.
- **La lumière** — un bloom sélectif : seuls les cœurs, l'anneau, le
  phare, les têtes de comète dépassent le seuil ; le vide est fait de
  dégradés à un poil du noir, dithérés.
- **Les échos** — un cœur dans la teinte de l'intention, un halo, une
  profondeur. Scellé : un **anneau creux**. Lisible : une **lueur pleine**.
  Jeune : serré contre son astre, brillant. Vieux : au large, pâle. Un
  phénix : une traînée de comète.
- **Les constellations** — une figure dessinée à l'angle d'or, une
  étoile par ligne. Refermé : indigo. Chanson ouverte : cyan. Poème
  ouvert : blanc. Gardé : braise.
- **Les feuilles** — du verre sombre (`#07090F`), coins arrondis, un
  filet à blanc 14 %, un fondu de 550 ms. Les portes : des pilules.
- **La main** — sur ordinateur, la page dessine son curseur : un point de
  3 px sous un anneau qui suit (28 % du chemin par image). Pâle, 26 px,
  dans le vide ; 34 px quand on presse pour voyager ; sur une lumière,
  l'anneau prend sa portée exacte et sa teinte — en pointillés si elle est
  trop loin ; 16 px, teal, sur une porte ; il s'efface pendant la tenue.
  Jamais de curseur système.
- **L'anneau de tenue** — douze tranches, du halo pâle au blanc, qui
  s'emplit en trois secondes.

### 7.4 Le mouvement

« Friction is a feature: nothing should be instantaneous » [DÉPÔT
`app_durations.dart`]. **Des fondus, jamais de coupure.**

| Ce qui | Durée |
|---|---|
| La tenue (Mindful Hold) | **3 000 ms** — un battement toutes les 600 ms |
| La fenêtre de lecture | **10 000 ms** |
| La dissolution | 900 ms |
| Le fondu d'une feuille, d'une route | 550 ms |
| Le scellement (le texte se dissout en glyphes) | 1 400 ms |
| La chute dans le gouffre | 3 800 ms (« a world spiral is not rushed ») |
| Les verdicts de l'éther | 1 400 à 1 700 ms |
| Une respiration (porte, braise, Aube) | 4 s en aller-retour |
| Le mot KENOS qui respire | 3,2 s |
| Le galet ÉCRIRE qui se déplie | 320 ms |

Les tempos du ciel : la Lune fait son tour en 690 s, Vénus en 1 200 s ;
les comètes en 180 à 460 s ; une étoile filante toutes les 9 à 22 s ; la
nébuleuse respire en 6 s ; une poussière tombe du bord en 26 s.

Lois : « réduire les animations » **calme, ne fige jamais** — la parallaxe
tombe à 0,15, plus de filante, de chute ni de scintillement, mais l'horloge
du ciel reste celle du mur. Règle perceptuelle gravée dans le journal :
*le déplacement d'un astre doit être perceptible en dix secondes de regard,
jamais un manège* [JOURNAL].

**Pour une vidéo** : caméra au drift lent et constant ; pas de travelling
rapide, pas de shake, pas de zoom élastique, pas de rebond ; les coupes se
font sur fondu au noir (0,5 à 0,9 s) ou sur un noir franc tenu ; un geste
est filmé à sa vitesse réelle — **tenir trois secondes, c'est tenir trois
secondes à l'écran**.

### 7.5 La composition

- **Deux cadres tenus par le produit** : portrait **390 × 844** (le
  téléphone) et paysage **1280 × 800** (le bureau). Le V4 s'affiche aussi
  en 1080 × 1920 et au-delà.
- **La géographie de l'écran** : le HUD en haut à gauche ; les postures
  (VUE OBLIQUE · VUE DU CIEL) en haut à droite ; le nœud d'origine (braise)
  en bas à gauche ; le galet ÉCRIRE au pied, au centre ; le conseil du ciel
  sur la dernière ligne, en mono 8–9 px.
- **La hiérarchie** : d'abord le vide, ensuite la lumière, enfin le
  texte. Le texte ne couvre jamais le gouffre au repos ; il occupe moins
  d'un tiers du cadre.
- **Les marges** : 34 px de bord au Seuil ; le contenu centré, une colonne
  sur téléphone, deux colonnes dès 1 150 px.
- **Le téléphone en main** : montrer l'écran entier, en portrait, dans un
  cadre neutre sombre (jamais un téléphone de marque visible) ; le ciel
  remplit tout ; le doigt entre par le bas.

### 7.6 Les huit plans signatures

À tourner en capture réelle — jamais générés (un modèle de vidéo ne sait
pas écrire « DESTRUCTION IMMINENTE » sans le fausser) :

1. **Le Seuil** — `KENOS` espacé, *se vider de soi-même*, trois règles,
   une porte teal.
2. **Le ciel au repos** — le gouffre au centre, une poignée de lumières,
   le HUD en haut à gauche, la braise en bas à gauche.
3. **La tenue** — un doigt sur une étoile, l'anneau qui se remplit.
4. **La révélation** — une confidence en Playfair sur du verre, le
   compte à rebours et sa barre rose, « SIGNAL BROUILLÉ… ».
5. **La fin** — « DESTRUCTION IMMINENTE. » en rose, la feuille qui se
   défait, le grain qui tombe.
6. **Le signal** — l'étoile qui pulse braise ; la feuille ; une trace en
   italique : *Merci, inconnu. Ça m'a fait du bien.*
7. **La constellation refermée** — la figure à l'angle d'or, les lignes
   qui émergent de la dernière à la première.
8. **Le pad de la chanson** — les points posés sur les lignes de note,
   reliés par un fil, quatre teintes.

### 7.7 Les interdits visuels

- du rose hors destruction ; un fond clair ; du blanc en aplat ;
- des personnages, des visages, des mains illustrées dans l'interface ;
- des badges, des confettis, des coins arrondis de réseau social, des
  cœurs, des étoiles de notation, des compteurs de « vues » ;
- une Terre, une fusée, un astronaute, un alien, un vaisseau ;
- une nébuleuse criarde orange et bleue de film, un lens flare, une
  explosion, une impression de vitesse ;
- du texte d'interface inventé (si ce n'est pas dans le produit, ce n'est
  pas à l'écran) ; un logo vectoriel (il n'existe pas) ;
- plus de deux polices ; du néon ; du relief ; du flou de mouvement ;
- un téléphone de marque, une barre de notification, une heure, une
  batterie — l'écran du produit est nu.

## 8. Le son — guide sonore

> « Le son est la moitié de l'expérience, jamais un point de panne. »
> [DÉPÔT `poc/sky3d/README.md`]. Tout est **synthétisé à l'exécution** en
> Web Audio — zéro fichier, zéro WAV. Les recettes exactes sont dans
> `client/src/audio/` (`audio.ts`, `instruments.ts`) ; elles sont
> reprises ici pour qu'une musique de contenu soit de la même matière.

### 8.1 Les recettes exactes

| Son | La recette | Quand il sonne |
|---|---|---|
| **Le drone** | cinq sinus : **70,0 Hz** et **70,09 Hz** (une paire qui bat), **140 Hz** (l'octave), **210 Hz** (la quinte), **46,7 Hz** (le sub) ; trois souffles (LFO à 5, 1 et 13 cycles par 36 s) ; « l'air du vide » — un bruit blanc filtré passe-bas à 550 Hz ; volume 0,32 × territoire ; montée en 1,5 s | dès le premier geste, sans fin |
| **La montée de la tenue** | le pitch du drone monte de × 1,0 à × 1,5 — **une quinte** — pendant les trois secondes, et redescend si on relâche | la tenue |
| **Le drone suit le lieu** | plein dans les jardins (1,0), plus mince au cœur du gouffre (0,5) et au large (0,6) ; la tonique glisse en 2,6 s ; il parle **depuis le gouffre**, en stéréo — on entend le centre | le voyage |
| **Quatre cloches** | partiels inharmoniques, attaque franche, longue queue — **mi5, 659,25 Hz** : sceller · **sol5, 783,99 Hz** : envoyer · **do6, 1 046,5 Hz** : révéler · **la3, 220 Hz** : brûler (sombre) ; 2,8 à 3,8 s ; pannées là où est la lumière ; au plus six coups à la fois | ENTRER (mi5) · lancer, relancer, laisser une trace (sol5) · l'ouverture de la lecture (do6) · la combustion, le destin (la3) |
| **La gamme** | pentatonique de **do majeur** sur quatre octaves, vingt notes (65,41 → 880 Hz) — « toute combinaison est consonante par conception » ; les notes se nomment en français : DO RÉ MI SOL LA | la Symphonie, la chanson |

### 8.2 La Symphonie V4 — quatre timbres

Le ciel est l'instrument, et le son a **un lieu** :

- **L'espace** — chaque note est un objet à sa place dans le ciel (HRTF :
  au casque, elle est à gauche, derrière, loin) ; l'oreille est l'œil ;
  l'air du vide assombrit le lointain.
- **La salle** — le vide résonne : une réverbération de **3,4 s**
  synthétisée au départ, la même sur toute machine.
- **Les timbres**, un par teinte : **verre** (FM inharmonique, ratio 3,507
  — teal), **cristal** (une kalimba de glace — cyan), **archet** (deux
  archets à un poil d'écart, vibrato tardif — indigo), **souffle** (une
  flûte et son souffle — violet).
- **Les gestes** — un appui sonne aussitôt ; tenu, la note gonfle (9 s au
  plus) ; glissé, elle devient une phrase : la note saute **par degrés**,
  jamais en glissando, et la voix voyage avec le doigt.
- **Les autres** — toucher l'onde d'un autre la rejoint ; trois ondes de
  deux mains en 5,2 s : **l'accord de l'éther** (18 s de vie) — « LE VIDE
  TIENT LA NOTE. »
- **La tonique suit le territoire** : la mineur au Gouffre, do majeur dans
  les jardins, sol majeur au large.
- Une onde vit soixante secondes ; au plus dix voix, la plus ancienne est
  volée — jamais celle qui est tenue.

### 8.3 Ce que ça impose aux contenus

1. **La musique de marque, c'est un drone, des cloches et une salle.**
   Pas de rythme. S'il y a une batterie, ce n'est plus KENOS.
2. **Le son vient d'un lieu** : une direction, une distance. Une cloche
   est à gauche parce que la lumière est à gauche.
3. **La destruction est une cloche grave** (la3) — pas un craquement de
   feu, pas un whoosh, pas un impact de bande-annonce.
4. **Le silence fait partie de la partition** : une à deux secondes de
   drone seul avant chaque verdict.
5. **Sur téléphone, le sub disparaît** : un drone à 70 Hz est inaudible
   sur un haut-parleur de téléphone — garder l'octave (140 Hz) en avant
   dans un mix pour short, ou monter le drone d'une octave [À VALIDER —
   conseil de mixage].

### 8.4 La voix off

- **En français, d'abord** — la langue canonique. Une version anglaise
  pour l'international, jamais une traduction mot à mot : la voix, pas
  les confidences (§5.5).
- **Le grain** : une voix basse, posée, **proche du micro** (un souffle
  léger), un débit lent — environ 135 mots à la minute ; aucune énergie
  publicitaire, aucun sourire audible, pas de chuchutement d'ASMR.
  [À VALIDER]
- **Le mix** : la voix au-dessus du drone d'environ 12 dB ; une cloche ne
  sonne **jamais** sur un mot.
- **Des sous-titres, toujours** : la plupart des shorts se regardent sans
  son — le texte à l'écran porte le sens, le son est un plus.

### 8.5 Les interdits sonores

pas de beat, de kick, de drop, de riser, de *whoosh*, de *braam* de
bande-annonce ; pas de « pop » de notification, pas de *ding* ; pas de
lo-fi hip-hop, pas de piano émotif de publicité, pas de voix off de
publicité ; pas de crissement de feu, pas d'aspiration de trou noir de
cinéma.

## 9. Les formats et leurs gabarits

### 9.1 Les quatre livrables

| Format | Cadre | Durée | Où | Rôle |
|---|---|---|---|---|
| **Le film de lancement** | 9:16 **et** 16:9, 1080 p, 30 fps | 60 s | partout ; en pin sur chaque compte | dire le tout, une fois |
| **Short** | 9:16, 1080 × 1920 | 15 à 30 s | TikTok, Reels, YouTube Shorts | **un fait par vidéo** |
| **Story** (séquence) | 9:16, 1080 × 1920 | 6 à 7 volets de 5 à 8 s | Instagram, LinkedIn | le récit par étapes, le lien au dernier volet |
| **Carrousel / post image** | 1:1 1080 × 1080 ou 4:5 1080 × 1350 | 5 pages | Instagram, LinkedIn, X | la vitrine du produit en cinq pages |

### 9.2 La structure d'un short

- **0 → 2 s — l'accroche.** Une phrase en grand, sur le noir ou sur le
  gouffre. Pas de logo, pas d'introduction, pas de « salut à tous ».
- **2 → 22 s — un seul fait**, montré par **l'écran réel** et dit par une
  ligne. Si un short a besoin de « et aussi », c'est deux shorts.
- **22 → 30 s — la chute.** Une phrase canonique (§5.6), puis le mot
  `KENOS` en Playfair espacé. Le lien va **en légende**, pas à l'écran.
- Des sous-titres, toujours. La voix off est facultative : le texte à
  l'écran et le son de l'app suffisent.

**La fin commune, proposée [À VALIDER]** — noir ; `KENOS` ; dessous, en
mono : `SE VIDER DE SOI-MÊME` ; une dernière ligne : *Entre dans l'éther —
le lien est en légende.* Jamais « abonne-toi », jamais « like » : c'est le
réflexe que le produit refuse.

### 9.3 Les zones sûres du 9:16

Repères prudents, à régler avec le gabarit de chaque application
[À VALIDER] : garder **250 px** libres en haut, **420 px** en bas (la
légende et le nom du son), **140 px** à droite (les boutons), **60 px** à
gauche. Zone utile : x 60 → 940, y 250 → 1500. Les sous-titres se posent
vers y 1250 → 1400. Tailles minimales : un titre 72 px, un corps 48 px,
une étiquette mono 36 px.

### 9.4 Les trois sources d'images — et ce qu'on ne demande pas à un modèle

| Source | Pour quoi | La règle |
|---|---|---|
| **CAPTURE** — l'écran réel, en mode démo (§14) | tout ce qui est interface, geste, texte, compte à rebours | **jamais** un texte d'interface demandé à un modèle : il le fausse |
| **GÉNÉRÉ** — vidéo ou image par modèle | le ciel à l'état pur : gouffre, nébuleuse, étoiles — fonds, ouvertures, transitions | pas de texte, pas d'interface, pas de personnage |
| **POST** — le montage | titres, sous-titres, légendes, le mot KENOS | Playfair Display et Space Mono uniquement ; des textes du §5, ou des textes validés |

Un short KENOS type : une capture réelle au centre, un ciel généré en fond
qui prolonge le sien, et le texte posé au montage.

### 9.5 Le téléphone à l'écran

Montrer l'écran entier, en portrait — la capture du V4 en 390 × 844 à
3× (1170 × 2532) —, posé sur un ciel généré qui poursuit le sien, ou dans
un cadre neutre sombre. Jamais un téléphone de marque, jamais une barre de
notification, une heure, une batterie. Le doigt entre par le bas.

### 9.6 Le son, par format

- **De préférence, le son réel de l'app** — drone et cloches enregistrés
  en même temps que l'écran (§14.2) : c'est le son du produit.
- **Ou la musique générative** du §10.7, en fond — jamais les deux en même
  temps sur un même plan.
- Voix off au-dessus d'environ 12 dB ; sur un short sans voix, laisser le
  drone et les cloches nus.

### 9.7 La langue

Le français d'abord. Une version anglaise pour les trois shorts phares —
« un seul lecteur », « trois secondes », « le lundi » — et pour le film :
la voix traduite, jamais une confidence (§5.5).

---

## 10. Les prompts — film, shorts, stories, images, musique, voix

> Les prompts des modèles génératifs sont **en anglais** : ils y répondent
> mieux. Trois blocs de style se réutilisent partout — **STYLE-BASE**,
> **GOUFFRE**, **NEGATIVE** — et chaque plan n'ajoute que sa différence.
> Tout ce qui est « CAPTURE » vient de l'écran réel ; tout ce qui est
> « POST » se pose au montage, dans les deux polices.

### 10.0 Le brief maître — à coller en tête de conversation de l'IA vidéo ou RS

```text
Tu travailles pour KENOS (kenos-lemon.vercel.app), l'anti-réseau social français :
on y lance une pensée intime dans un ciel ; une seule personne au monde pourra la
lire, une seule fois, puis elle se dissout. Pas de profil, pas de likes, pas de
commentaires. « On donne pour se libérer. » Gratuit, sans pub, sans analytics.

Ce que tu produis : des vidéos verticales (shorts 15–30 s, stories, un film de
60 s), des images de post, des textes de légende. Tu lis d'abord le document
RECIT_KIT.md — surtout §1 (pitch), §3 (fonctionnel), §5 (voix), §7 (design),
§8 (son), §10 (prompts), §13 (gardes-fous).

Trois lois, sans exception :
1. JAMAIS une confidence réelle à l'écran : tout vient du mode démo.
2. Le ROSE (#F43F5E, #FB7185) est réservé à la destruction — l'anneau du trou
   noir, la fin d'une lecture, l'extinction d'un corps. Nulle part ailleurs.
3. Un VESTIGE (éclat de culture, vit pour toujours) n'est pas un ARTEFACT
   (poème refermé, vit 30 jours). Ne jamais confondre.

La voix : tutoiement, phrases courtes, un fait par phrase, sobre, jamais une
leçon, jamais de point d'exclamation, jamais de superlatif, jamais d'urgence.
La machine parle en Space Mono capitales espacées ; l'humain en Playfair Display
bas de casse. On dit : écho, éther, ciel, gouffre, tenue, phénix, trace,
artefact, vestige, voyageur, corps, main, inconnu, gardien. Jamais : message,
post, utilisateur, thérapie, réseau (sauf « anti-réseau social »).

Le regard : Void Black #030508 en fond ; teal #14B8A6, cyan #22D3EE,
violet #8B5CF6, indigo #6366F1 pour la lumière ; braise #F59E0B pour le
signal. Du vide avant tout : le cadre est surtout noir. Des fondus, jamais de
coupure ; une caméra qui dérive lentement ; aucune vitesse, aucun shake.

Le son : un drone grave (70 Hz), des cloches pentatoniques rares, une grande
salle sombre. Pas de batterie, pas de drop, pas de whoosh, pas de voix
publicitaire.

La règle d'or de l'image : TOUT ce qui est interface vient d'une capture
réelle ; tout texte se pose au montage dans les deux polices. On ne demande
jamais à un modèle génératif d'écrire un texte d'interface.

Le lien va en légende : https://kenos-lemon.vercel.app — et jamais kenos.app
(ce domaine n'est pas à nous).
```

### 10.1 Les trois blocs de style (EN)

**STYLE-BASE** — à mettre en tête de tout prompt visuel généré :

```text
Cosmic zen, dark introspection. Deep space rendered with restraint: a near-black
background (#030508, almost pure black with the faintest blue-violet depth), very
sparse stars, a few small glowing points of light in teal (#14B8A6), violet-indigo
(#8B5CF6, #6366F1) and pale cyan (#22D3EE), soft selective bloom only on the
brightest cores. Faint nebula veils in dark teal and violet, barely above black,
finely dithered, no banding. Two layers of fine drifting dust, near motes larger
and softer. Minimal, silent, weightless, meditative. Extremely slow, constant
camera drift — no pans, no shake, no zoom bursts. Shallow depth of field, anamorphic
35 mm feel, filmic, very fine grain, high dynamic range, clean deep shadows.
Composition: generous negative space; the frame is mostly void; at most one
subject, small in frame.
```

**GOUFFRE** — le trou noir, à ajouter quand il est dans le champ :

```text
At the center, a black hole: a perfectly black circular shadow with a thin,
searing photon ring hugging its edge. An accretion disk seen at a low oblique
angle: a white-hot inner rim (#FFE4D6) blending outward to rose (#FB7185) and a
deep wine red (#7F1D2E), with fine sheared filaments, brighter on the side
rotating toward the viewer. Gravitational lensing bends the far side of the disk
into an arc above the shadow. A thin stream of matter spirals in, endlessly. Rose
appears only here, around the hole.
```

**NEGATIVE** — le prompt négatif, partout :

```text
text, letters, captions, logo, watermark, UI, buttons, icons, HUD, people, faces,
aliens, astronauts, spaceships, Earth, satellites, lens flares, explosions, bright
colors, saturated rainbow nebula, orange-and-teal blockbuster palette, pink or
magenta except the black hole ring, cartoon, anime, plastic 3D render look, glossy,
fast motion, camera shake, whip pan, timelapse, star trails, day sky, clouds, lens
dirt, heavy grain, low resolution, blurry, warped geometry, extra rings
```

**Les variantes** — une ligne à ajouter à STYLE-BASE :

- **WORLD** (un astre) : `A small moon-like world lit from one side by a distant
  white beacon star: soft relief, a gentle terminator, a darker limb, a thin
  atmospheric rim of light; a faint trail behind it along its lane.`
- **COURT** (une cour d'échos) : `Around the world, a handful of tiny lights orbit
  on tilted ellipses — the young ones close and bright, the old ones far and pale.`
- **COMET** (un phénix) : `One light with a long, continuous teal tail crossing
  the frame on a wide ellipse, slow.`
- **HAND** (la main au téléphone — le seul élément humain) : `A single human hand
  seen from behind and slightly above, holding a phone in a dark room at night;
  the screen is the only light source, casting a faint teal glow on the fingers;
  the screen itself is left almost black and blank; the face is never visible;
  shallow depth of field.`
- **NIGHT DESK** (le making-of) : `A man's silhouette seen from behind at a desk
  at night, two monitors glowing a faint teal, a window with the far lights of a
  harbour town; out of focus, quiet.` [À VALIDER]

### 10.2 Le film de lancement — « Le vide est une force » (60 s)

**La voix off — FR** (95 mots, ≈ 55 s en comptant les pauses) **[À VALIDER]** :

> Il y a un endroit où ce que tu lances ne revient jamais.
> Tu écris une pensée. Une seule. Tu la scelles sur ton appareil — tu ne
> la reliras plus, pas même toi. Elle devient une étoile, et elle dérive.
> Quelqu'un, quelque part, devra la tenir trois secondes pour la lire.
> Trois secondes, puis dix. À la fin, elle se dissout.
> Il peut te laisser une trace — une ligne, sans réponse possible. Ou le
> silence. Ici, rien à gagner. Pas de profil, pas de likes.
> On donne pour se libérer.
> KENOS. Le vide est une force.

**La voix off — EN** **[À VALIDER]** :

> There is a place where what you let go never comes back.
> You write one thought. You seal it on your device — even you will never
> read it again. It becomes a star, and it drifts.
> Someone, somewhere, will have to hold it for three seconds to read it.
> Three seconds. Then ten. Then it dissolves.
> They can leave you one trace — a single line, no reply possible. Or
> silence. Here, there is nothing to win. No profile, no likes.
> We give to let go.
> KENOS. The void is a strength.

**Le découpage** — dix plans. *CAPTURE* : l'écran réel en mode démo
(§14) ; *GEN* : un modèle vidéo, avec les blocs du §10.1 ; *POST* : le
montage.

| # | Temps | Source | L'image | Texte à l'écran (POST) | Voix off | Son |
|---|---|---|---|---|---|---|
| 1 | 0–5 s | GEN | `STYLE-BASE` + `GOUFFRE`, le gouffre petit, au centre d'un cadre presque vide ; dérive avant d'un poil | `KENOS` (Playfair, espacé) puis, en dessous, *se vider de soi-même* (italique) | « Il y a un endroit où ce que tu lances ne revient jamais. » | le drone monte en 1,5 s ; une cloche (mi5) à 1 s |
| 2 | 5–9 s | CAPTURE | le ciel au repos, VUE OBLIQUE, lente dérive ; le HUD en haut à gauche | — | « Tu écris une pensée. Une seule. » | drone |
| 3 | 9–16 s | CAPTURE | le Miroir : la puce APAISER, la page qui s'écrit, **SCELLER & LANCER**, le texte qui se dissout en glyphes | en mono, discret : `SCELLÉ SUR TON APPAREIL` | « Tu la scelles sur ton appareil — tu ne la reliras plus, pas même toi. » | cloche (sol5) au lancement |
| 4 | 16–21 s | CAPTURE + GEN | sur le ciel réel, un anneau creux s'éloigne de La Lune ; en fond, `STYLE-BASE` + `COURT` prolonge le ciel | — | « Elle devient une étoile, et elle dérive. » | drone |
| 5 | 21–29 s | CAPTURE | un doigt pose sur une étoile ; l'anneau de tenue s'emplit en **trois secondes réelles** | un grand `3` en Playfair ; en mono : `TIENS L'ÉTOILE` | « Quelqu'un, quelque part, devra la tenir trois secondes pour la lire. » | le drone **monte d'une quinte** |
| 6 | 29–35 s | CAPTURE | la révélation : une confidence de démo en Playfair, le compte à rebours ; la barre rose | un grand `10` en Playfair | « Trois secondes, puis dix. » | cloche (do6) à l'ouverture |
| 7 | 35–40 s | CAPTURE + GEN | « DESTRUCTION IMMINENTE. » ; la feuille se défait ; le grain tombe — puis, en GEN, `STYLE-BASE` + `GOUFFRE` : un grain de lumière spiralant vers l'anneau | — | « À la fin, elle se dissout. » | cloche grave (la3) ; un temps de drone seul |
| 8 | 40–48 s | CAPTURE | la feuille du signal : `TON ÉCHO A ÉTÉ LU`, la trace en italique | — | « Il peut te laisser une trace — une ligne, sans réponse possible. Ou le silence. » | drone ; le silence avant « Ou le silence. » |
| 9 | 48–54 s | GEN | `STYLE-BASE` + `GOUFFRE`, recul très lent : tout le ciel tient dans le cadre | en mono, une ligne : `RIEN À GAGNER · PAS DE PROFIL · PAS DE LIKES` | « Ici, rien à gagner. Pas de profil, pas de likes. On donne pour se libérer. » | drone seul |
| 10 | 54–60 s | POST | noir ; puis `KENOS`, et dessous *Le vide est une force.* | `KENOS` · *Le vide est une force.* | — | une dernière cloche (sol5), puis rien |

**Les trois règles du montage** : le compte à rebours et la tenue se jouent
**à leur vitesse réelle** (trois secondes à l'écran, dix secondes à
l'écran) — c'est le produit ; le rose n'apparaît qu'aux plans 6 et 7 ; les
coupes se font sur fondu au noir de 0,5 à 0,9 s.

**Version 16:9** : les mêmes plans ; en paysage, le téléphone (plan 5, 6)
entre par la droite sur un ciel généré pleine largeur.

### 10.3 Les quinze shorts — un fait par vidéo

**Les conventions.** L'*accroche* (0 → 2 s) est une phrase : Playfair, bas
de casse, en grand, sur le noir ou sur le gouffre. Les *étiquettes* en
mono sont entre `backticks`. Le corps vient d'une **CAPTURE** en mode démo
(§14) ; quand un fond généré sert, il est noté **GEN** avec sa variante du
§10.1. La *chute* : une phrase canonique, puis `KENOS`. La voix off est
facultative — le texte à l'écran suffit ; l'accroche anglaise est donnée
pour quatorze d'entre eux.

---

**S1 · Un seul lecteur** — 20 s — *le short phare*

- Accroche : **« Ce que tu vas lire ne sera lu qu'une fois. »**
- Corps (CAPTURE) : la révélation d'une confidence de démo, le compte à
  rebours, la dissolution — à vitesse réelle. Étiquette : `LECTURE UNIQUE — CE QUE TU LIS SE DISSOUT`.
- Chute : **« Une seule personne au monde. Puis le vide. »** · `KENOS`
- Son : cloche do6 à l'ouverture, la3 à la combustion, drone seul après.
- EN hook : *"What you're about to read gets read exactly once."* · chute :
  *"One person on Earth. Then the void."*

**S2 · Trois secondes** — 15 s — *le short phare*

- Accroche : **« Pour lire une pensée ici, tu dois la tenir trois secondes. »**
- Corps (CAPTURE) : un doigt pose sur l'étoile ; l'anneau de tenue
  s'emplit — **trois secondes réelles, non coupées**. Étiquette : `TIENS L'ÉTOILE`.
- Chute : **« Rien ne se consomme frénétiquement. C'est voulu. »** · `KENOS`
- Son : le drone qui monte d'une quinte — c'est tout.
- EN hook : *"To read a thought here, you hold it for three seconds."*

**S3 · Dix secondes** — 15 s

- Accroche : **« Tu as dix secondes. »**
- Corps (CAPTURE) : le compte à rebours `10.0 S` qui descend — **dix
  secondes réelles** —, `DESTRUCTION IMMINENTE.`, la feuille qui se
  défait, le grain qui tombe.
- Chute : **« Ce que tu lis se dissout. »** · `KENOS`
- Son : cloche grave à zéro, puis rien.

**S4 · Même toi** — 20 s

- Accroche : **« Tu ne pourras jamais relire ce que tu écris ici. »**
- Corps (CAPTURE) : le Miroir — la puce APAISER, la page qui s'écrit,
  `SCELLER & LANCER`, le texte qui se dissout en glyphes (1 400 ms),
  `SCELLÉE — MÊME TU NE LA RELIRAS PLUS` ; sur le ciel, l'anneau creux
  qui s'éloigne de son astre.
- Chute : **« On donne pour se libérer. »** · `KENOS`
- EN hook : *"You will never read again what you write here."*

**S5 · Rien à gagner** — 15 s

- Accroche : **« Il n'y a rien à gagner ici. »**
- Corps (CAPTURE) : le Seuil, ses trois règles, la porte `TOUCHE LE VIDE
  POUR ENTRER`.
- Étiquettes, l'une après l'autre : `PAS DE PROFIL` · `PAS DE LIKES` · `PAS DE COMMENTAIRES`.
- Chute : **« On donne pour se libérer. »** · `KENOS`
- EN hook : *"There is nothing to win here."*

**S6 · Le lundi** — 25 s — *le short phare* (à poster le lundi, §12)

- Accroche : **« Chaque lundi, un poème naît dans ce ciel. »**
- Corps (CAPTURE) : une constellation refermée qui se lit — les lignes
  émergent de la dernière à la première ; la figure à l'angle d'or.
  Étiquettes, une par poète : `VERLAINE` · `DICKINSON` · `SHELLEY` ·
  `BAUDELAIRE` · `RIMBAUD` · `BLAKE`.
- Chute : **« Il vit une lune. Puis l'éther oublie. »** · `KENOS`
- Légende : le poète et le titre du lundi, « lisible jusqu'au … », le lien.
- EN hook : *"Every Monday, a poem is born in this sky."*

**S7 · À l'aveugle** — 25 s

- Accroche : **« Des inconnus écrivent un poème. Une ligne chacun. »**
- Corps (CAPTURE) : `UNE LIGNE, À L'AVEUGLE` — la feuille ne montre que
  la ligne qui précède ; `DONNER LA LIGNE` ; puis la lecture refermée :
  `UN POÈME D'ÉTRANGERS — IL RESTE, REFERMÉ`.
- Étiquette : `CHACUN NE VOIT QUE LA LIGNE QUI PRÉCÈDE`.
- Chute : **« Personne ne voit le tout. »** · `KENOS`
- EN hook : *"Strangers write a poem, one line each. Nobody sees the whole."*

**S8 · La chanson** — 25 s

- Accroche : **« Et parfois, c'est une chanson. »**
- Corps (CAPTURE) : le pad — des points posés sur les lignes de note, un
  fil qui les joint, quatre teintes (les seize preuves de `docs/assets/`) ;
  puis `CHANSON REFERMÉE`, la phrase qui joue à sa station.
- Étiquette : `LA HAUTEUR EST LA NOTE · LE RYTHME EST TON GESTE`.
- Chute : **« Zéro voix. Des notes. Anonyme par construction. »** · `KENOS`
- EN hook : *"And sometimes, it's a song."*

**S9 · La trace** — 20 s

- Accroche : **« La seule réponse possible : une ligne. Cent quarante caractères. »**
- Corps (CAPTURE) : `As-tu été touché ?` — le champ de la trace, son
  verdict `trace larguée dans le vide` ; puis la feuille du signal chez
  l'auteur : `TON ÉCHO A ÉTÉ LU`, la trace en italique.
- Chute : **« Sans réponse possible. Le silence est aussi une réponse. »** · `KENOS`
- EN hook : *"The only reply possible: one line. 140 characters."*

**S10 · Le gouffre** — 15 s — *le short sans interface*

- Accroche : **pas de texte pendant deux secondes** — le gouffre, et le
  drone. Puis, en serif : **« Ce qui franchit l'horizon ne revient pas. »**
- Corps (**GEN**) : `STYLE-BASE` + `GOUFFRE` — dérive d'un poil, quinze
  secondes ; aucun autre élément.
- Étiquette, discrète : `LE GOUFFRE`.
- Chute : `KENOS`.
- EN : *"What crosses the horizon never comes back."*

**S11 · Personne ne peut le lire** — 20 s

- Accroche : **« Même le serveur ne peut pas lire ce que tu écris. »**
- Corps (CAPTURE) : le Miroir, le scellement — la page se vide, le texte
  se dissout en glyphes ; `SCELLÉE — MÊME TU NE LA RELIRAS PLUS`.
- Étiquettes : `AES-256-GCM · SCELLÉ SUR TON APPAREIL` · `AUCUN NOM · AUCUN COURRIEL · AUCUN NUMÉRO`.
- Chute : **« Ce que tu scelles part illisible — même pour nous. »** · `KENOS`
- EN hook : *"Even the server can't read what you write."*

**S12 · Fait main** — 30 s — *le making-of* **[À VALIDER — chiffres publics, §13]*

- Accroche : **« Un développeur. Zéro budget publicitaire. Quatre mois. »**
- Corps (CAPTURE) : un terminal où défile `git log --reverse --format='%ad %s'`
  — plus de 515 commits ; puis, en mosaïque, des captures datées de
  `docs/assets/`.
- Étiquettes, l'une après l'autre : `515 COMMITS` · `94 VERSIONS` ·
  `325 INVARIANTS SQL` · `575 TESTS` · `0 ANALYTICS`.
- Au milieu, en serif — un verdict d'Hugo, tel quel : **« tout est encore
  trop condensé autour du trou noir, on doit sentir qu'on est dans un
  espace immense »** — puis : **« immensité atteinte »**.
- Chute : **« Le code est public. Lis, fork, apprends. »** · `KENOS`
- Légende : `github.com/Jahoz/kenos`.
- EN hook : *"One developer. Zero ad budget. Four months."*

**S13 · Aucun rang** — 15 s

- Accroche : **« Aucun rang. Rien à collectionner. »**
- Corps (CAPTURE) : l'Impact — `CE QUI A RÉSONNÉ`, une phrase, les quatre
  compteurs dans leurs couleurs.
- Étiquette : `CES TRACES NE QUITTENT PAS CET APPAREIL`.
- Chute : **« Aucun analytics. Aucun cookie. »** · `KENOS`
- EN hook : *"No rank. Nothing to collect."*

**S14 · La braise** — 20 s

- Accroche : **« Changer de téléphone sans créer de compte. »**
- Corps (CAPTURE) : l'Impact — `TRANSMETTRE LA BRAISE` ; la feuille du
  lien et sa pastille ; sur l'autre téléphone, la réclamation (les
  captures `docs/assets/phase3-2026-12-30-braise-*.jpg`).
- Étiquette : `UN LIEN · DIX MINUTES · PUIS L'ANCIEN CORPS S'ÉTEINT`.
- Chute : `ÉTEINDRE CE CORPS` — **le seul rose du short** · `KENOS`
- EN hook : *"Switch phones without creating an account."*

**S15 · La Symphonie** — 20 s

- Accroche : **« Ici, le ciel est un instrument. »**
- Corps (CAPTURE) : `ONDES` — toucher joue, tenir tient la note, glisser
  écrit une phrase ; une onde qui en rejoint une autre ;
  `LE VIDE TIENT LA NOTE.`
- Étiquette : `AUCUN MOT · QUE DU SON`.
- Chute : **« Soixante secondes, puis le silence. »** · `KENOS`
- EN hook : *"Here, the sky is an instrument."*

---

### 10.4 La séquence de stories de lancement — sept volets

Un volet = une phrase Playfair + une capture. Le lien au dernier volet
(seul Instagram le permet). **[À VALIDER]**

| Volet | L'image (CAPTURE) | La phrase |
|---|---|---|
| 1 — la question | le gouffre au repos | « Où va ce que tu n'oses dire à personne ? » |
| 2 — la promesse | le Seuil | « Ici, une seule personne au monde pourra le lire. Une seule fois. » |
| 3 — le geste | la tenue (trois secondes réelles) | « Pour lire, il faut tenir l'étoile trois secondes. » |
| 4 — la fin | la dissolution | « Dix secondes. Puis le vide. » |
| 5 — le retour | la feuille du signal et sa trace | « Tu sauras seulement qu'on t'a lu. Peut-être une ligne. » |
| 6 — le lundi | une constellation refermée | « Et chaque lundi, un poème naît dans le ciel. » |
| 7 — la porte | noir, `KENOS` | « Entre dans l'éther. » + le lien |

EN : *"Where does what you never dare say go?"* · *"Here, only one person on Earth will ever read it. Once."* · *"To read, hold the star for three seconds."* · *"Ten seconds. Then the void."* · *"You'll only know it was read. Maybe one line."* · *"And every Monday, a poem is born in the sky."* · *"Enter the ether."*

### 10.5 Les images fixes — prompts (EN)

Toujours `STYLE-BASE` + `NEGATIVE` ; le texte se pose au montage.

**L'image de lancement** (1200 × 630 — OG, X, LinkedIn ; et son carré 1080 × 1080) :

```text
STYLE-BASE + GOUFFRE. Landscape composition on the rule of thirds: the black
hole small, slightly left of center and low; the right two-thirds and the whole
top are quiet, almost empty void — reserved for text. 1200x630.
```
Texte (POST) : `KENOS` en Playfair espacé ; *Le vide est une force.* en
italique ; en mono, une ligne : `UNE PENSÉE · UN SEUL LECTEUR · PUIS LE VIDE`.

**Le fond de capture** (9:16, pour poser le téléphone) :

```text
STYLE-BASE. Portrait 9:16. The black hole low in the frame, small; the top
two-thirds a quiet void with sparse lights and faint dust. Nothing else — a
stage for a phone screen placed in post.
```

**L'avatar « l'écho »** (1024 × 1024 ; doit rester lisible à 20 px) :

```text
A single small glowing point of light with a teal core (#14B8A6) and a pale
cyan halo, encircled by a thin teal ring three-quarters complete — a charging
ring — centered on near-black (#030508). Flat, minimal, crisp edges, generous
margins, no glow spill, no stars, no text. Readable at 20 pixels.
```

**Le triptyque des intentions** (trois carrés 1080 × 1080 — pages 2 à 4 du carrousel) :

```text
STYLE-BASE + WORLD. Square. A small world lit from one side; around it a
handful of tiny orbiting lights on tilted ellipses, young ones close and
bright, old ones far and pale. Variant A: all lights teal (#14B8A6) with a
cyan halo. Variant B: all lights violet (#8B5CF6) with an indigo halo.
Variant C: all lights white (#F4F4F6) with a grey-lavender halo, and a fixed
beacon star in a corner — a white heart with six points.
```
Texte (POST) : `APAISER` — *Ce qui cherche un peu d'air.* · `CONFIER` — *Ce
qui pèse et demande à être déposé.* · `ÉCLAIRER` — *Ce qui veut simplement
exister un instant.*

**L'image du lundi** (1080 × 1350 — à poster chaque lundi) :

```text
STYLE-BASE. Portrait 4:5. A constellation figure: seven tiny indigo stars
(#6366F1) joined by hair-thin indigo lines in a spiral drawn at the golden
angle, small, centered in the upper half; the lower half is quiet void for
text. No other element.
```
Texte (POST) : `UN POÈME EST NÉ DANS LE CIEL` (mono) ; le poète et le titre
(Playfair) ; `LISIBLE JUSQU'AU …` (mono).

### 10.6 Le making-of — « Fait main » (90 s, 16:9)

Un film de chantier, pas de produit : des chiffres, des paroles de chantier,
du code. **[À VALIDER — les chiffres : §13]**

**La voix off — FR** (≈ 105 mots) :

> Le 31 août 2026, une première ligne de code. Un manifeste : un anti-réseau.
> Une pensée, un seul lecteur, puis le vide.
> En septembre, le ciel devient un monde — des astres, des orbites, un trou
> noir. Et l'homme qui le regarde dit, huit fois de suite : trop condensé.
> Après la huitième : immensité atteinte.
> Chaque lundi, un poème naît. Verlaine, Dickinson, Shelley, Baudelaire,
> Rimbaud, Blake. Il vit une lune, puis l'éther oublie.
> En décembre, une question : et si le ciel était en trois dimensions ?
> En trois jours, le ciel change. Les lois, non.
> Cinq cents commits. Un homme, des machines, zéro budget publicitaire.
> Le code est public. KENOS.

**Le découpage** :

| # | Temps | Source | L'image | Texte (POST) |
|---|---|---|---|---|
| 1 | 0–10 s | CAPTURE | un terminal sombre, une seule ligne : `2026-08-31 feat: KENOS v1 — cosmic ether, single-read echoes, bottle-in-the-sea loop` | `31 AOÛT 2026` |
| 2 | 10–20 s | GEN | `STYLE-BASE` + `GOUFFRE`, puis `WORLD` et `COURT` — le ciel s'habille | `UN MANIFESTE · UNE PENSÉE · UN SEUL LECTEUR` |
| 3 | 20–40 s | POST | noir ; huit lignes de mono qui s'empilent, une par seconde — les huit verdicts de l'immensité (§4.4), abrégés | puis, en serif : « immensité atteinte » |
| 4 | 40–52 s | CAPTURE | une constellation refermée ; les noms des poètes en étiquettes | `CHAQUE LUNDI · 06:45 UTC` |
| 5 | 52–62 s | GEN | `STYLE-BASE`, à plat, sans relief — le ciel d'avant, en 2D | `ET SI LE CIEL ÉTAIT EN 3D ?` |
| 6 | 62–75 s | CAPTURE | le V4 : bascule VUE DU CIEL → VUE OBLIQUE ; le trou noir et sa lentille | en serif, un verdict d'Hugo : « une version threejs de kenos pour amener le projet dans une autre dimension » |
| 7 | 75–85 s | POST | les chiffres, un par ligne, en mono | `515 COMMITS · 94 VERSIONS · 325 INVARIANTS SQL · 575 TESTS · 0 ANALYTICS` |
| 8 | 85–90 s | POST | noir | `KENOS` · `github.com/Jahoz/kenos` |

Son : le drone, seul, jusqu'au plan 6 ; une cloche à chaque chiffre du
plan 7 ; rien sur les deux dernières secondes.

### 10.7 La musique — prompts (EN) pour un modèle génératif

**Les règles**, avant tout prompt (§8.3) : pas de rythme ; un drone grave,
des cloches rares, une salle de 3,4 s ; la gamme pentatonique de do ; rien
qui s'accumule. Générer plusieurs versions, garder celle où l'on n'entend
**aucune** batterie, et couper sur le drone.

**M1 — « Le drone du vide »** — fond sonore, 60 s, bouclable :

```text
Ambient drone piece, beatless, loopable. A deep sub drone at 70 Hz paired
with a second voice at 70.09 Hz so they slowly beat against each other; a
soft octave at 140 Hz; a faint fifth at 210 Hz. Three very slow breaths
modulating the drone's volume. A quiet layer of dark filtered noise, like
thin air. Extremely sparse pentatonic bells in C major (E5, G5, C6, and a
low A3), inharmonic partials, hard attack, very long decay, placed far
apart, panned across the stereo field as if coming from different places in
space. A vast dark hall, reverb tail around 3.4 seconds. No drums, no
percussion, no rhythm, no lead melody, no vocals, no build-up, no drop.
Meditative, weightless, cosmic, dark, minimal.
```

**M2 — « La tenue »** — 15 s, pour le short « Trois secondes » :

```text
Beatless ambient. A 70 Hz drone alone for 3 seconds; its pitch rises
smoothly by exactly a perfect fifth (ratio 1.5) over exactly 3 seconds,
then holds; at second 6 a single bright bell (C6, 1046 Hz) with a long
inharmonic decay; from second 12 a low dark bell (A3, 220 Hz) fading into
silence. Vast dark hall. No drums, no rhythm, no other instrument.
```

**M3 — « L'accord de l'éther »** — 30 s :

```text
Beatless ambient. Three soft sustained tones join one after another — a
glassy FM tone with inharmonic partials, an ice kalimba, a bowed string
with a late gentle vibrato — blooming into one slow consonant chord in a
vast dark hall (3.4 s reverb), held, then dissolving to silence. C major
pentatonic. No drums, no rhythm, no melody line, no vocals.
```

**M4 — « La Symphonie »** — 20 s, pour le short du même nom :

```text
Spatial ambient. Four timbres trading short phrases in C major pentatonic:
glass (FM, inharmonic), crystal kalimba, double bowed strings with a late
5 Hz vibrato, a breathy flute with audible breath. Each note placed in a
different position in the stereo field, near or far; far notes darker.
Notes step by degrees, never sliding. A vast dark hall. No drums, no
rhythm, no vocals.
```

**Les étiquettes négatives** (là où le modèle les accepte) :

```text
drums, beat, kick, snare, hi-hat, percussion, drop, build-up, riser, pluck
arpeggio, lo-fi hip-hop, piano, vocals, choir, bright, uplifting, trailer
hits, braam, epic, cinematic percussion
```

Conseil de mixage [À VALIDER] : sur un short, monter l'octave du drone (140
Hz) pour rester audible sur un haut-parleur de téléphone, et viser une
sonorité intégrée proche de −14 LUFS.

### 10.8 La voix off — le brief

**Le grain** (FR et EN) **[À VALIDER]** : un homme, la trentaine avancée,
la voix grave et posée, chaleureuse sans rondeur ; un débit lent, environ
135 mots à la minute ; une proximité de micro, un souffle léger ; aucune
énergie publicitaire, aucun sourire audible, pas de chuchotement. Les
pauses se tiennent. Les étiquettes en capitales ne se lisent pas — seul le
texte en serif se dit.

**La prononciation** : *KENOS* se dit « ké-nos », comme *kénose*
[À VALIDER] ; *l'éther* ; *l'artefact* ; *le vestige* ; *la braise*.

**Qui prête sa voix** : Hugo lui-même — « je développe seul », le récit
d'un maker se dit mieux dans sa voix — ou une voix de synthèse réglée sur
ce grain (stabilité haute, style très bas, vitesse 0,9 — à régler à
l'oreille). À trancher, §15.

### 10.9 Le pipeline de montage — et la liste de contrôle

1. **Collecter** : les captures du mode démo, plan par plan (la liste des
   plans signatures, §7.6 ; la méthode, §14.2), le son de l'app en même
   temps.
2. **Générer** : les fonds et les plans de ciel avec les blocs du §10.1 —
   jamais de texte, jamais d'interface.
3. **Monter** : coupes sur fondu au noir ; les durées du produit
   respectées (trois et dix secondes réelles).
4. **Poser le texte** : Playfair Display pour les phrases, Space Mono pour
   les étiquettes ; les textes du §5 ou validés.
5. **Habiller le son** : le son de l'app ou la musique générative ; la
   voix off au-dessus ; rien sur les verdicts.
6. **Exporter** : 9:16 1080 × 1920 30 fps pour les shorts et stories ;
   16:9 1920 × 1080 pour le film et le making-of ; une version sans
   sous-titres incrustés quand la plateforme les ajoute.
7. **Relire** avec la liste de contrôle.

**La liste de contrôle — rien ne sort tant que tout n'est pas coché**

- [ ] aucune confidence réelle à l'écran — tout vient du mode démo ;
- [ ] aucun nom, courriel, numéro, lieu réel d'un utilisateur ;
- [ ] le rose n'apparaît que pour la destruction ;
- [ ] aucun texte d'interface généré par un modèle — tout vient d'une capture ;
- [ ] aucun texte inventé présenté comme celui du produit ;
- [ ] deux polices seulement : Playfair Display, Space Mono ;
- [ ] tutoiement, pas de point d'exclamation, pas de superlatif ;
- [ ] pas de batterie, pas de whoosh, pas de voix publicitaire ;
- [ ] un fait par short ; une accroche dans les deux premières secondes ;
- [ ] les sous-titres sont là ;
- [ ] le lien `https://kenos-lemon.vercel.app` est en légende — jamais `kenos.app` ;
- [ ] le dépôt, s'il est cité, s'écrit `github.com/Jahoz/kenos` — **Jahoz, avec un Z** ;
- [ ] un vestige n'est pas appelé artefact ;
- [ ] aucune promesse de soin, de guérison, d'apaisement thérapeutique.

## 11. Les textes prêts à poster

> Tout ce qui suit est de la rédaction nouvelle, dans la voix du §5 :
> **À VALIDER** ligne à ligne. Ce qui existait déjà (Show HN, mail presse,
> boards) reste dans `docs/LAUNCH_KIT.md` §4–§6 et n'est pas recopié.

### 11.1 Les comptes

Un compte **KENOS**, séparé du compte personnel d'Hugo — « le sanctuaire
n'a pas de comptes, toi si » [DÉPÔT `LAUNCH_KIT.md` L146]. Nom, identifiant
et plateforme à choisir (§15).

- **Bio — FR** : *KENOS — se vider de soi-même. Une pensée, un seul lecteur,
  puis le vide. Sans compte, sans likes.*
- **Bio — EN** : *KENOS — emptying oneself. One thought, one reader, then
  the void. No account, no likes.*
- **Le lien** : `https://kenos-lemon.vercel.app`
- **Commentaire épinglé** : *Le sanctuaire — gratuit, sans compte, sans pub :
  kenos-lemon.vercel.app · Le code : github.com/Jahoz/kenos*

### 11.2 Le post de lancement — X (FR, 241 signes)

```text
KENOS : tu écris une pensée intime, tu la lances dans un ciel. Une seule
personne au monde pourra la lire — une fois, en dix secondes. Pas de profil,
pas de likes, pas de commentaires. On donne pour se libérer.
https://kenos-lemon.vercel.app
```

**EN** :

```text
KENOS: you write an intimate thought and cast it into a sky. Only one person
on Earth will ever read it — once, in ten seconds. No profile, no likes, no
comments. You give to let go. https://kenos-lemon.vercel.app
```

### 11.3 Le post « maker » — LinkedIn (FR)

```text
J'ai développé seul, sans budget, une application qui refuse tout ce que
fait un réseau social.

Elle s'appelle KENOS — du grec kénose, se vider de soi-même. On y écrit une
pensée qu'on ne dit nulle part, on la scelle sur son appareil, et on la
lance dans un ciel. Une seule personne au monde pourra la lire. Pour la
lire, il faut tenir son étoile trois secondes. Elle apparaît dix secondes,
puis se dissout. Même son auteur ne la relira jamais.

Pas de profil, pas de likes, pas de commentaires, pas d'analytics.

Quatre mois de travail, plus de 500 commits, un code public (licence
non-commerciale), 325 invariants SQL pour qu'une lecture reste unique, même
si deux personnes tiennent la même étoile à la même milliseconde.

En décembre, le ciel est passé en trois dimensions. Les lois, elles, n'ont
pas bougé.

Le lundi, un poème du domaine public naît dans ce ciel et y vit une lune.
Verlaine, Dickinson, Shelley, Baudelaire, Rimbaud, Blake.

Le sanctuaire est gratuit, sans pub. Si le geste vous parle :
https://kenos-lemon.vercel.app — et le code est là :
https://github.com/Jahoz/kenos
```

### 11.4 Le fil X — cinq messages (FR)

1. « Une pensée intime. Un seul lecteur au monde. Puis le vide. Voici KENOS,
   un anti-réseau social français. 🧵 » — *sans l'emoji, si l'on suit la
   règle d'un emoji au plus.* **[À VALIDER]**
2. « Pour lire, il faut tenir l'étoile trois secondes. C'est le produit :
   on donne son attention avant de prendre la pensée de quelqu'un. »
3. « La lecture unique est une loi de la base de données, pas un réglage :
   deux personnes sur la même étoile à la même milliseconde — une seule
   gagne. »
4. « Chiffré sur l'appareil (AES-256-GCM, une clé par pensée). Le serveur
   ne voit que du chiffré. Même l'auteur ne relit pas. »
5. « Chaque lundi, un poème naît dans le ciel et vit une lune. Gratuit,
   sans pub, sans analytics : https://kenos-lemon.vercel.app »

### 11.5 Les légendes des shorts

**S1 · Un seul lecteur** — FR : *Ce que tu lis se dissout. Une seule
personne au monde le lira. KENOS — le lien en bio.* · EN : *What you read
dissolves. One person on Earth will ever read it. KENOS — link in bio.*

**S2 · Trois secondes** — FR : *Pour lire une pensée, il faut la tenir trois
secondes. Rien ne se consomme frénétiquement — c'est voulu.* · EN : *To read
a thought, you hold it for three seconds. Nothing here is meant to be
consumed fast.*

**S6 · Le lundi** — FR : *Ce lundi, {POÈTE} rejoint le ciel — « {TITRE} ».
Lisible par tous jusqu'au {DATE}. Puis l'éther oublie.* · EN : *This Monday,
{POET} joins the sky — "{TITLE}". Readable by all until {DATE}. Then the
ether forgets.*

**Les étiquettes** — trois à cinq, jamais plus :
`#Kenos #AntiRéseauSocial #CalmTech #Introspection` · EN :
`#Kenos #AntiSocialNetwork #CalmTech #Mindful` [À VALIDER].

### 11.6 Le carrousel — « Le vide en cinq pages »

| Page | Titre (Playfair) | Le texte (mono) |
|---|---|---|
| 1 | KENOS · *Le vide est une force.* | `SE VIDER DE SOI-MÊME` |
| 2 | Une pensée. Un seul lecteur. Puis le vide. | `AUCUN PROFIL · AUCUN NOM · AUCUNE TRACE DE TOI` |
| 3 | Le geste. | `TIENS L'ÉTOILE TROIS SECONDES` · `DIX SECONDES DE LECTURE` · `PUIS LA DISSOLUTION` |
| 4 | Ce qu'il n'y a pas. | `PAS DE LIKES · PAS DE COMMENTAIRES · PAS DE FIL` · `AUCUN ANALYTICS · AUCUN COOKIE` |
| 5 | Et chaque lundi, un poème naît dans le ciel. | `GRATUIT · SANS COMPTE · SANS PUB` · `kenos-lemon.vercel.app` |

EN : *The void is a strength.* · *One thought. One reader. Then the void.* ·
*The gesture.* · *What isn't here.* · *And every Monday, a poem is born in
the sky.*

### 11.7 Les réponses types — la foire aux questions, dans la voix

- **« Et si personne ne la lit jamais ? »** — *Elle dérive jusqu'à trente
  jours, puis l'éther l'oublie. Rien ne te le dira.*
- **« Pourquoi je ne peux pas relire ? »** — *On donne pour se libérer.
  L'écho est rangé sans son texte — même pour toi.*
- **« C'est vraiment anonyme ? »** — *Aucun nom, aucun courriel, aucun
  numéro. Chiffré sur ton appareil ; le serveur ne voit que du chiffré.*
- **« C'est gratuit ? »** — *Oui. Sans pub, sans abonnement. Le soutien
  passe par GitHub Sponsors, et l'éther n'en sait rien.*
- **« C'est une thérapie ? »** — *Non. KENOS ne remplace ni un médecin ni
  un écoutant. Si un soir ça pèse, des lignes écoutent : le 3114, et le 15
  en urgence.*
- **« Et la modération ? »** — *Ce qui est scellé est illisible. La seule
  ligne en clair — la trace — est gardée : l'illicite brûle, la douleur
  reste libre.*
- **« Comment vous vivez ? »** — *Le sanctuaire ne vend rien. Des soutiens
  volontaires paient l'hébergement — et GitHub sait, l'éther ne sait jamais.*

### 11.8 Le courrier presse et Show HN — ce qu'il faut mettre à jour

Les deux textes existants (`LAUNCH_KIT.md` §4, §5) sont bons et prêts.
Avant l'envoi, trois ajouts à y porter **[À VALIDER]** : la ligne du ciel
en trois dimensions (« le ciel passe en vraie 3D — les lois du produit ne
bougent pas »), l'angle « écrivains et poètes » (l'atelier : constellations,
salons, chansons — §3.6), et le nombre à jour de poèmes au backlog (trente).

---

## 12. Le calendrier éditorial

> **[À VALIDER — proposition]**. Deux règles du kit de lancement restent la
> loi : « ne jamais tout lancer le même jour » — un canal par jour, deux
> semaines — et le rendez-vous du lundi à 12h00, heure de Paris.

### 12.1 Le rendez-vous du lundi

Chaque lundi : un poème naît à 06h45 UTC (07h45 à Paris en hiver, 08h45 en
été). À **12h00**, heure de Paris, le poster — le
short « Le lundi » (S6) ou l'image du lundi (§10.5), le poète et le titre,
« lisible jusqu'au … », le lien. C'est le seul contenu récurrent ; tout le
reste s'organise autour.

### 12.2 Les deux semaines de la bascule

`J0` est le jour de la bascule — le mot d'Hugo (§15). S'il tombe un lundi,
le film et le poème naissent ensemble.

| Jour | Quoi | Où |
|---|---|---|
| J-7 → J-3 | ouvrir le compte, la bio, l'épinglé ; trois shorts — « Rien à gagner », « Le gouffre », « La Symphonie » | TikTok, Reels, Shorts |
| J-2 → J-1 | la séquence de stories, volets 1 à 6, sans le lien | Instagram |
| **J0** | la bascule (le matin, Hugo) ; à 12h00, **le film** + le short « Le lundi » ; le post « maker » ; la story 7 avec le lien ; épingler le film | partout |
| J+1 (mardi) | **Show HN** (13h00–16h00 UTC) et le **courrier presse** (9h00–10h00) — `LAUNCH_KIT.md` §4–§5 ; le short « Un seul lecteur » | HN, mail, TikTok/Reels/Shorts |
| J+2 | les boards gratuites, une par jour (`LAUNCH_KIT.md` §6) ; le short « Trois secondes » | boards, shorts |
| J+3 | le fil X ; le short « Dix secondes » | X, shorts |
| J+4 | le carrousel « Le vide en cinq pages » ; le short « Même toi » | LinkedIn, Instagram, shorts |
| J+5 | **le making-of « Fait main »** | YouTube (16:9), shorts (extraits) |
| J+6 → J+7 | le short « Fait main » ; souffler | shorts |
| Semaine 2 | l'atelier : « À l'aveugle », « La chanson » — l'angle écrivains et poètes ; puis « La trace », « Personne ne peut le lire » | shorts, LinkedIn |
| Semaine 3 | « Aucun rang », « La braise » ; **Product Hunt** — après Show HN et la presse, pour que l'audience y arrive encore fraîche | shorts, PH |

### 12.3 Le rythme de croisière

- **Un lundi, un poème** — jamais manqué.
- **Un short par semaine**, hors lundis, dans l'ordre des quinze (§10.3).
- **Une séquence de stories par mois** ; le making-of reste épinglé.
- **Chaque contenu relayé un lundi sur X et LinkedIn en français**, le
  short anglais du même lundi sur les mêmes plateformes.
- Les heures : à régler avec les statistiques du compte [À VALIDER].

### 12.4 La mesure

Le produit n'a aucun analytics ; les plateformes donnent leurs vues, et
l'Observatoire du gardien (`make prod-watch`) dit ce qui se passe dans le
ciel — `new_users`, `echoes_launched`, `lines_contributed`, `traces_left`
[`LAUNCH_KIT.md` §7]. On ne mettra jamais un tracker dans un lien vers le
sanctuaire.

## 13. Les gardes-fous

### 13.1 Les confidences — la règle absolue

- **On ne filme que le mode démo.** Reconnaissance : la première ligne du
  HUD porte `— DÉMO`. Si elle dit `LIAISON`, on est sur le vrai éther : on
  arrête.
- **Sur la production (`kenos-lemon.vercel.app`), jamais de tenue.** Tenir
  une étoile réelle lit et détruit la pensée d'une personne. On n'y touche
  pas pour une vidéo.
- **Jamais** une pensée, une trace, un salon, une constellation écrits par
  des utilisateurs réels — même lisibles publiquement pendant trente jours.
  Seuls les poèmes du domaine public du backlog (Hugo, Verlaine, Dickinson…)
  se montrent librement, crédités.
- **Jamais** un nom, un courriel, un numéro, un lieu réel. L'origine
  (`PARTI DE …`) se filme uniquement sur l'éther local, où elle est
  simulée.

### 13.2 Les chiffres

- **Ce qui est public** (le dépôt est public) : les commits, les versions,
  les tests, les invariants, les migrations, la licence, les poètes du
  backlog.
- **Ce qui reste interne** (décision d'Hugo, 30/12) : tout chiffre d'usage
  — visiteurs, corps, échos vivants, lectures, traces — et ce que la vigie
  a lu autour du lancement. Rien de cela ne figure dans ce document, ni
  dans aucun contenu public, sans son mot. **On n'invente jamais un
  chiffre.**

### 13.3 Le soin — ce qu'on ne montre pas

- Aucune représentation d'automutilation ou de passage à l'acte ; aucune
  détresse comme accroche ; pas de mise en scène d'un « dernier message ».
- Les lignes d'écoute (3114, 15, 3919, 0 800 05 123 4, 119) **ne sont pas
  un argument marketing**. Si un contenu parle de ce qui pèse, il dit
  simplement qu'elles existent — dans les mots du pacte.
- Dans les légendes, éviter les termes que les plateformes restreignent
  (suicide, mourir, etc.) : dire « ce qui pèse », « un soir ça pèse ». Les
  règles des plateformes évoluent : les relire avant de publier.
- Aucune promesse de soin : KENOS n'est pas une thérapie (§5.4).

### 13.4 Les mineurs

Le produit ne s'adresse pas aux enfants ; aucun contenu ne les cible ni
ne les représente.

### 13.5 Les poèmes

Uniquement les extraits du backlog curatorisé (domaine public,
`supabase/snippets/artifact_backlog.sql`) : poète, titre, extraits tels
quels — pas de traduction nouvelle (le backlog porte ses lignes FR et EN).

### 13.6 Les lois du produit, dans l'image

Le rose pour la destruction seule ; un vestige n'est pas un artefact ; le
contenu utilisateur n'est jamais traduit ; pas de design importé d'un
autre projet ; deux polices.

### 13.7 Les noms et les adresses — à vérifier octet par octet

| Quoi | L'exactitude |
|---|---|
| L'app | `https://kenos-lemon.vercel.app` |
| La vitrine | `https://kenos-site.vercel.app` (FR) · `https://kenos-site.vercel.app/index_en.html` (EN) |
| Le code | `https://github.com/Jahoz/kenos` — **Jahoz, avec un Z** |
| Le soutien | `https://github.com/sponsors/Jahoz` |
| **Jamais** | `kenos.app` — ce domaine appartient à une société médicale argentine [JOURNAL] |
| **Pas avant la bascule** | `kenos-web-v4.vercel.app` — une prévisualisation, pas une adresse publique |

La leçon du dépôt : un « Jahos » avec un S s'est glissé un jour dans trois
liens, et la vérification a confirmé la coquille en la recopiant. Pour tout
identifiant copié, le comparer caractère à caractère à la source.

### 13.8 Ce qu'on ne montre jamais du chantier

En filmant un terminal ou un bureau : jamais un `.env`, une clé, un jeton,
un `sbp_`, l'adresse du gardien de l'Observatoire, le tableau de bord
Supabase. Un terminal se filme avec un jeu de lignes choisi — le `git log`
de S12, rien d'autre.

### 13.9 Le visage et la voix

Le kit de lancement avait tranché « téléphone, sans visage » pour les
captures du lundi. Le making-of peut montrer une silhouette, une main, une
voix — jamais un visage sans le mot d'Hugo.

### 13.10 Les images génératives

Les plans générés sont des fonds et des ciels ; ils ne représentent jamais
l'interface. Si une plateforme demande de signaler un contenu généré par
IA, on le signale — le produit, lui, n'a rien à cacher : tout ce qu'il
montre de lui-même est réel.

---

## 14. Les assets existants — et comment tourner

### 14.1 Ce qui existe déjà

| Quoi | Où | État |
|---|---|---|
| **Captures du V4** — 140 fichiers datés du 30/12 | `docs/assets/` | le Seuil, l'Aube, le ciel, la lecture, le signal, le téléphone (`client-v4-2026-12-30-*.png`) ; la Braise (11), les salons (23), l'Observatoire (19), la chanson (16), la parité croisée, la CARTE, la coque |
| **Captures de diffusion** — six écrans 390 × 844 | `docs/diffusion/kenos-01-le-ciel.png` … `kenos-06-la-porte-de-lobservatoire.png` | du 11 septembre — l'app **Flutter** d'alors : le ciel, le premier regard, le Miroir, les ondes, l'Impact, la porte de l'Observatoire |
| **Les images de partage** | `site/og-image.png`, `site/og-image-en.png` | 1200 × 630 — la marque, le O teal |
| **Les icônes** | `tool/gen_icons.py` → web, Android, iOS | PNG 192/512 + maskable ; pas de vectoriel |
| **Les polices** | `client/src/fonts/`, `assets/fonts/` | Playfair Display (romain, italique), Space Mono (400, 700) — SIL OFL |
| **La banque de sons** | `assets/audio/` | `drone_loop.wav`, `bell_seal.wav`, `bell_send.wav`, `bell_reveal.wav`, `bell_burn.wav`, `waves/` — régénérables par `python3 tool/gen_audio.py` (stdlib seule) : de quoi habiller un montage sans rien enregistrer |
| **L'image du lundi** | — | à créer (§10.5) |
| **L'avatar « l'écho »** | — | un candidat avait été retenu en septembre (un noyau et son anneau teal) ; le fichier ne s'est pas retrouvé — à régénérer (§10.5) [JOURNAL] |

Les captures existantes sont des **preuves** (dimensions et états de test),
pas des plans de cinéma : elles servent de référence et d'habillage ; les
vidéos se tournent frais, en mouvement, avec le son.

### 14.2 Comment tourner — le mode démo du V4

1. **Ouvrir le V4 en démo**, sur le bureau : `make client-install` puis
   `make client-dev` — sans configuration, le client parle à l'éther de
   démo (120 échos). Vérifier `— DÉMO` en haut à gauche.
2. **Le format téléphone** : une fenêtre à **390 × 844**, ratio de pixels 3
   (ce qu'ont utilisé les preuves du harnais) ; ou, sur un vrai téléphone,
   servir la page construite **sans** ses variables d'éther — `(cd client
   && pnpm build && pnpm preview --host)` — et l'ouvrir depuis le téléphone
   relié au même réseau. Un vrai doigt vaut mieux pour la tenue.
3. **Enregistrer l'écran** avec QuickTime (l'enregistrement vidéo du
   navigateur a déjà rendu un WebM vide sur un canvas — ne pas compter
   dessus) [JOURNAL]. Le son : la sortie audio de la machine, ou la banque
   de sons du §14.1.
4. **Le geste** : le doigt entre par le bas ; tenir trois secondes réelles ;
   laisser le compte à rebours finir.
5. **Pour le film** (la même pensée lue par un autre voyageur) : monter une
   stack Supabase locale depuis les migrations (`supabase start`, ports
   56321–56324), semer l'éther de démo, lancer d'un navigateur, lire d'un
   autre — la méthode des preuves de parité croisée (`PORT_WEB_V4.md` §7).

### 14.3 La prévisualisation et la production — ce qui est filmable quand

Aujourd'hui (30/12), la production sert le Flutter V3.94 ; le V4 n'existe
qu'en prévisualisation, construit sur le vrai éther — **on n'y tourne pas**.
Les vidéos « nouvelle version » se tournent sur le V4 **en démo local**,
et ne sortent qu'après la bascule (§15).

---

## 15. Ce qui attend un mot d'Hugo

Rien de ce qui suit n'est tranché par ce document ; chaque ligne est une
décision à lui.

1. **La date de la bascule V4.** Les vidéos de la nouvelle version ne
   sortent pas avant. Un lundi ferait naître le film et un poème le même
   jour.
2. **L'adresse publique.** `kenos-lemon.vercel.app` reste-t-elle l'adresse
   du lancement ? (Le domaine propre est au statu quo depuis le 1/12 ;
   aucun achat décidé [JOURNAL].) Toutes les légendes en dépendent.
3. **Le compte.** Quel nom, quel identifiant, sur quelles plateformes ; qui
   le tient ; un compte séparé du sien, comme le kit l'avait décidé.
4. **La voix off.** Sa voix, ou une voix de synthèse sur le grain du §10.8.
   Et le visage : jamais, sauf le making-of ?
5. **Les chiffres publics.** Les chiffres de la fabrique (commits, tests,
   versions) se disent-ils ? Ceux d'usage, jamais sans son mot.
6. **Le calme d'après lancement** — *tranché le 30/12 : il reste interne et
   ne figure plus dans ce document (§13.2).*
7. **La cible du lancement V4.** Les écrivains et les poètes d'abord (la
   décision du 15/12 — l'atelier, « À l'aveugle », « La chanson »), ou le
   grand public (« Un seul lecteur », « Trois secondes ») ?
8. **Les textes À VALIDER** : l'escalier des pitchs (§1.2), les deux voix
   off (§10.2, §10.6), les quinze shorts (§10.3), les stories (§10.4), la
   fin commune (§9.2), les posts (§11).
9. **La prononciation de KENOS** — « ké-nos », comme *kénose* ?
10. **Les verbatims marqués [JOURNAL]** — une dizaine de paroles de
    chantier conservées par les sessions et absentes du dépôt : à confirmer
    avant toute publication.
11. **Les langues.** Quels shorts en anglais, au-delà des trois phares.
12. **La musique.** Le son de l'app enregistré, la musique générative, ou
    les deux selon le format.
13. **L'ancre du dossier.** Une ligne vers ce document dans la table des
    fils de `docs/ANCRAGE.md` — je ne l'ai pas ajoutée.
14. **Une coquille du produit**, relevée par le POC : « S'empty de
    soi-même pour faire place » dans `assets/vestiges.json` (v002) — à
    corriger là-bas, et à ne pas filmer d'ici là.
15. **Le périmètre de ce document.** Il décrit l'état du 30/12 au soir : la
    phase 4 du port est encore en cours (branche `port/phase-4-carte` non
    fusionnée, deux fichiers non commités) — les chiffres de §6.3 bougeront.

---

*Fin du document. Sources : le dépôt `Jahoz/kenos` (branche
`port/phase-3-culture`, 30/12/2026), sa documentation, son journal, la
mémoire de projet des sessions, et les captures datées de `docs/assets/`.*