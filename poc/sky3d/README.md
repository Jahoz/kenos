# sky3d — le ciel de KENOS en trois dimensions

> Preuve de concept posée le 2026-12-28, poussée le même soir en boucle
> complète (Seuil, son, Miroir, lecture, destin, signal, CARTE), puis
> portée en **ciel V4** le 2026-12-29 (astres, trou noir, nébuleuse,
> bloom) et en **Symphonie V4** le même jour (son spatialisé,
> compositeur à quatre timbres, les autres), puis portant sa **couche
> statistiques**, sa **main** (un réticule dessiné) et ramenée à **la
> loi du produit** (les corrections de parité), puis ses
> **constellations** (le cadavre exquis : poèmes et chansons écrits à
> l'aveugle) le même jour. Jugement
> rendu le 29/12 :
> cette piste devient le client web qui **remplace** l'app Flutter — le
> plan est dans `docs/PORT_WEB_V4.md`. Dossier `poc/` : le marquage
> « liberté créatrice » de la charte — lisible et relisible, jamais
> fusionnable tel quel dans `lib/`. Zéro ligne du produit n'a bougé.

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
  entrer » ; le premier geste réveille le son ; franchi une fois
  (`kenos.onboarded`) : au retour, le ciel s'ouvre sans la porte et le
  premier geste réveille le son ;
- **l'Aube et le pacte** — au seuil, ce qui s'est passé pendant l'absence
  (deux lignes, une fois, jamais de notification ensuite), et pour qui ne
  l'a jamais signé, le pacte de l'éther en cinq paragraphes, que seul
  son bouton franchit (`kenos.aube_pact`) ;
- **le son** — drone, quatre cloches, la Symphonie, synthétisés en Web
  Audio (voir plus bas) ;
- **la Symphonie Collective** — porte ONDES : le ciel est l'instrument ;
  toucher joue, tenir tient la note, glisser écrit une phrase, toucher
  l'onde d'un autre la rejoint ; une chorale de quatre fantômes tient
  lieu d'éther tant qu'il n'y a pas de réseau ; un pupitre lit la
  conversation ;
- **la couche statistiques** — un registre local de neuf champs, ceux du
  produit (`kenos.user_stats`), écrit à chaque acte (écho lancé, lu,
  trace, réception reçue) ; le nœud d'origine en bas à gauche porte la
  poussière d'étoiles (neuf poussières au plus) et la pastille d'un signal
  qui attend ; la porte IMPACT (ou un tap sur le nœud) ouvre le registre
  : quatre compteurs, la phrase de résonance, « Aucun rang. Rien à
  collectionner. », et l'extinction du corps ;
- **le Miroir** (`mirror_screen.dart`, bloc par bloc) — l'intention
  d'abord : trois puces dans leur teinte, teal choisie d'abord, l'indice
  du thème dessous ; la page (280, son compte dans le coin) ; ce qui
  voyage avec elle — une seule chose : une image (1600 px, JPEG 78,
  1 Mio, pesée après réencodage), un son (20 s, 512 Kio) ou une porte
  culturelle (un lien Spotify ou YouTube, `echo_excerpt.dart`, regex
  pour regex) ; et l'origine (pays · région · ville, résolue dans le
  navigateur à la demande de l'auteur, deux rives, 4 s, `origin_whisper`)
  ; les gardes lisent le texte seul — l'anonymat puis le soin —, elles
  préviennent sans jamais bloquer ; le scellement (1 400 ms : la page se
  vide, les pièces disparaissent) puis l'éther ; une page sans texte et
  sans pièce ne scelle rien (`SealEcho.canSend`) ; cadence de 20 s ; deux
  colonnes dès 1150 px ; l'écho propre naît en anneau creux près de
  l'astre de son intention et s'enfonce dans la profondeur ;
- **la lecture, puis le destin** (`reveal_sheet.dart`, phase par phase) —
  tenue 3 s — le doigt suit son étoile : à plus de 42 px du centre
  actuel de l'étoile (28 px du point de pose quand l'étoile n'a plus de
  boîte), la tenue lâche (`mindful_hold_star.dart`) — → révélation « DÉRIVÉ
  PENDANT… », « LANCÉ À… », « PARTI DE… » quand l'auteur l'a dit ; ce qui
  a voyagé reste « SIGNAL BROUILLÉ… » 3 500 ms, puis : l'image voilée
  (flou qui s'amincit, champ de points), le fragment sonore (« Écouter
  le fragment »), la porte (« OUVRIR LA PORTE », hors du vide) ; si les
  mots portent un thème, « AVANT QUE ÇA DÉRIVE » retient la fenêtre le
  temps d'écouter ; « Signaler », discret sous la
  lecture, demande son motif (voir la modération) → brûlis 10 s,
  dissolution,
  cicatrice → « L'ÉCHO S'EST DISSOUS. / son destin t'appartient » →
  RELANCER (le phénix, momentum + 1 : verdict 1,7 s, pas d'offre de
  trace), REPOSER (l'offre de trace → ses deux gardes → verdict 1,6 s) ou REPARTIR SANS
  RIEN ; le geste par glissé (haut = phénix, bas = repos) ; la chute ou
  la trainée part quand le rideau se lève (V3.86) ; au-delà de dix
  minutes, l'éther refuse le rebond ;
- **le signal** — 12 à 30 s après un lancement, l'étoile scellée pulse
  braise ; la tenir ouvre la feuille du signal
  (`reception_sheet.dart`) : BRÛLER LE SIGNAL — pour de bon, une fois —
  ou PLUS TARD — l'étoile continue de pulser ; la voir n'est pas la
  brûler, et Échap vaut PLUS TARD ; si la trace reçue pèse, « Si ces
  mots pèsent — un soutien existe » ouvre les lignes qui écoutent (voir
  la modération) ;
- **ce qui ne brûle pas** — tenir un vestige ou une station de poème
  l'ouvre en lecture (source, note) ;
- **la CARTE DU CIEL** — le système d'un coup d'œil, l'œil et son champ,
  les trois lois ; y toucher voyage (900 ms, instant en réduction) ;
- **la main** — sur pointeur fin, un réticule dessiné par la page
  (`src/cursor.js`) remplace le curseur système : un point sous un
  anneau qui suit ; il cherche dans le vide, cadre une lumière dans sa
  teinte (en pointillés si elle est trop loin), devient teal sur une
  porte, s'efface pendant la tenue ; un champ garde son caret, un écran
  tactile ne le voit jamais ;
- **les constellations** — le cadavre exquis du produit : des anneaux
  semés dans le vide que des inconnus remplissent une ligne à la fois,
  chacun ne voyant que la précédente, et qui se referment tout seuls en
  artefacts ; la figure que l'id signe (angle d'or), un tap — pas une
  tenue —, le semis et ses deux gardes, la feuille de contribution
  (ligne ou pad de notes), la lecture refermée et la chanson rejouée,
  le reliquaire (`kenos.artifact_memory`), le guide une fois (voir plus
  bas) ;
- **le voyage** — glisser puis inertie, molette ou pince, deux postures
  (oblique, vue du ciel), l'inclinaison à deux doigts ou Maj + glisser,
  la parallaxe d'inclinaison ;
- étoiles filantes (une toutes les 9 à 22 s, `map_screen.dart`),
  haptique (`navigator.vibrate`), murmures (« TROP LOIN.
  RAPPROCHE-TOI. », territoires), « réduire les animations » (V3.73 :
  le ciel ralentit au cinquième — il se calme, ne se fige jamais),
  Échap.

Pas dedans : backend, Ether Seal, le Trace Guard serveur
(`supabase/functions/trace-guard` : la base le déclenche à chaque trace,
jamais le client — sans backend, rien ne l'appelle ; voir la
modération), le lien de lieu (PARTAGER CE LIEU, `/#/ciel/x/y` : le POC
n'en lit aucun à l'arrivée, et l'écriture du lien a été refusée deux
fois par le hook des écritures — non contournée), la télémétrie du HUD
(TELEM, armée à quatre pointeurs), les salons des constellations (V3.19 :
un anneau derrière une clé, un lien à partager — la puce « En salon »
reste grisée), Braise
(forge, claim — l'extinction du corps, elle, est là), Observatoire et
son registre du gardien — et l'aperçu Spotify de la porte (« ÉCOUTER UN
FRAGMENT », qui demande l'Edge `door-preview` : sans backend, il n'a
rien à jouer).
La réception de démo est simulée (`src/author.js`), les traces ne partent
nulle part ; comme dans le dépôt de démo du produit, un phénix ne
reçoit pas de signal. Le pool de traces de démo porte une ligne lourde
que la démo du produit n'a pas — sans elle, la porte de soin de l'auteur
ne se rencontre jamais : elle arrive aux 5ᵉ, 6ᵉ et 12ᵉ lancements.

## Lancer

```bash
cd poc/sky3d
pnpm install     # three 0.188.0, épinglé dans le manifest et le lockfile
pnpm start       # http://127.0.0.1:4309 — python3 -m http.server, local uniquement
```

Après un changement de module, recharger à vide (Cmd + Maj + R) : le
serveur n'envoie pas d'en-tête de cache, et le navigateur garde les
modules en cache heuristique — une page à moitié à jour se lit comme un
bug.

Sur le téléphone du même réseau :
`python3 -m http.server 4309 --bind 0.0.0.0`. Hors contexte sécurisé le
navigateur bloque les capteurs : la preuve retombe sur la dérive
sinusoïdale — la loi du produit sur le web.

Interrupteurs, pour le jugement seulement : `?pitch=90` `?yaw=30`
`?zoom=4` `?flat=1` `?motion=reduce` `?bloom=0`.

## Le ciel V4 (29/12/2026)

Ce que la 3D apporte que le 2D ne pouvait pas :

- **les astres sont des mondes** (`src/bodies.js`) — sphères éclairées
  par Polaris (relief par bruit, terminateur doux, bord assombri,
  atmosphère en liseré), Vénus porte ses anneaux dans le plan, Polaris
  est un phare (cœur blanc, six pointes, couronne qui respire), chaque
  voie laisse un sillage ;
- **le trou noir en trois couches** (`src/blackhole.js`) — l'ombre (un
  billboard plein, l'absolu : elle avale les lumières derrière elle et
  la moitié arrière de son propre disque), le disque d'accrétion dans
  le plan (un liseré blanc au bord de l'horizon, la rose, puis le
  profond ; filaments en cisaillement képlérien ; plus brillant du côté
  qui vient vers l'œil), la lentille (anneau de photons qui colle à
  l'ombre, arc du disque lointain replié au-dessus — épais vu de bord,
  absent vu du ciel) ; un flux de matière tombe sans fin ;
- **la profondeur** (`src/nebula.js`) — trois voiles de bruit de
  gradient repliés l'un par l'autre, peints à demi-résolution, une
  horloge par voile, une parallax d'un poil ; poussière profonde en
  deux couches, mottes proches qui enveloppent le voyageur, scintillement
  du fond, queues de comètes continues, filantes en trait d'un seul tenant ;
- **la lumière** (`src/post.js`) — bloom sélectif (seuls les cœurs,
  l'anneau, le phare, les têtes de comète dépassent le seuil), cibles
  demi-flottant antialiasées, un dernier passe qui dithere : le vide
  est fait de dégradés à un poil du noir, à 8 bits ils bandent.

Trois lois de rendu trouvées en chemin, à garder pour le client :

1. **Un billboard a un rayon en pixels CSS, à toute profondeur.** Le
   décalage en espace clip doit suivre `w` (`clip.xy += … * clip.w`) et
   le nuage convertit par le ratio de pixels. Sans cela un « rayon »
   vaut `size / w` : 2,2× trop petit à zoom 1, 1,45× trop grand à
   zoom 3,2 — l'ombre du gouffre débordait sur son disque.
2. **Les shaders ont une horloge qui part de zéro.** Un `float` de
   1,8 × 10¹² (l'époque en ms) perd ses fractions : le bruit recevait des
   coordonnées quantifiées en marches de 0,5 et le fond devenait un quilt
   de carrés. `Sky` soustrait l'époque de chargement (`shaderMs`).
3. **Un pli multiplie la pente de ce qu'il plie.** Deux warps de domaine
   empilés rendent la troisième couche raide au point d'aliaser à
   demi-résolution. Warps courts (0,9 puis 0,3), fréquences basses,
   octaves pondérées et tournées dès la première.

## La Symphonie V4 (29/12/2026)

La Symphonie Collective passe un niveau : `src/instruments.js` (les
instruments, tout Web Audio) et `src/symphony.js` (le chef — gestes,
chorale, accord) remplacent `src/waves.js`. Trois couches.

**L'espace.** Chaque note est un objet à sa place dans le ciel — un
`PannerNode` HRTF (au casque : à gauche, derrière, loin) — et l'oreille
est l'œil : l'auditeur se tient sous l'œil, tourné comme l'écran
(incliner la vue tourne la tête). La loi de distance du produit tient
(1 − d/0,35, plancher 0,15) ; l'air du vide ajoute son droit : plus une
note est loin, plus elle est sombre (un passe-bas par voix). Le vide est
une salle — une réverbération de 3,4 s synthétisée au départ, la même
sur toute machine ; un limiteur tient la somme des étrangers. Le drone
parle depuis le Gouffre : on entend le centre.

**Le compositeur.** Quatre timbres par teinte (X) : verre (FM
inharmonique, teal), cristal (kalimba de glace, cyan), archet (deux
archets à un poil d'écart, vibrato tardif, indigo), souffle (une flûte
et son souffle, purple). Un appui sonne aussitôt ; tenu, la note gonfle
(9 s au plus) ; glissé, elle devient une phrase — la note saute par
degrés de la gamme, jamais en glissando continu, et la voix **voyage**
avec le doigt. La tonique suit le territoire (La mineur au Gouffre, Do
majeur dans les jardins, Sol majeur au large) : les cinq notes ne se
heurtent jamais, seules la basse et la couleur bougent.

**Les autres.** Toucher l'onde d'un autre la **rejoint** : un fil de
lumière entre les deux, jamais un nom. Trois ondes de deux mains
proches en 5,2 s : **l'éther tient la note** — un accord lent fleurit
là où elles se sont rejointes, avec son murmure « LE VIDE TIENT LA
NOTE. » (froid : 9 s). L'éther de démo n'a pas d'autres mains : une
chorale de quatre fantômes joue par les mêmes lois (note selon Y,
teinte selon X, à portée de l'oreille ; chacun tient sa note 0,9 à
2,6 s, puis la lâche) et répond — une onde peut être rejointe par un
fantôme 1,4 à 4,6 s plus tard (« UNE ONDE A REJOINT LA TIENNE. »). Au
cœur du ciel, les fantômes de verre et de souffle sont hors de portée
de l'œil : il faut voyager pour les entendre.

**Le pupitre.** La barre du bas lit la conversation sans oreilles :
combien d'ondes l'oreille tient et où est la plus proche (« 3 ONDES À
L'OREILLE · LA PLUS PROCHE AU SUD-EST, 0.11 A.L. »), puis les
quatorze dernières notes en glyphes — hauteur pour la note, teinte
pour le timbre, allumé pour sa propre main, une barre pour l'accord de
l'éther.

Lois gardées du produit : Y donne la note, X la teinte (quatre, jamais
rose), on n'entend que dans un rayon de 0,35 de l'œil, la nébuleuse
respire six secondes, au plus vingt-quatre ondes à l'écran (la plus
ancienne que aucune main ne tient s'efface la première), la voix la
plus ancienne est volée — jamais celle qui est tenue. Le budget passe
de 6 à 10 voix (tenue, phrase, chorale).
Deux doigts voyagent toujours ; Échap ferme ; SON coupe tout ; si la
Symphonie tombe en panne, elle se tait et le ciel continue.

## La couche statistiques (29/12/2026)

Demandée par Hugo le 29/12 (« retrouver notre couche statistiques »),
inventoriée dans le code du produit puis posée ici, côté voyageur.
`src/stats.js` est le registre ; le plan du portage en porte l'inventaire
complet, les dérives et ce que le port amène en mieux
(`docs/PORT_WEB_V4.md`, §10).

**Le registre.** Une clé, `kenos.user_stats`, les neuf champs du produit
sous leurs noms (`totalEchosSent`, `totalReceptionsReceived`,
`totalTracesLeft`, `readCount`, `stardust`, `seenReceptions`,
`constellationsTouched`, `lastVisitAt`, `lastEchoSentAt`) — et un
dixième, `seenConstellations`, pour que l'Aube ne dise que du non-vu.
Écrit à chaque acte : un écho lancé, une réception reçue (à l'arrivée,
jamais à la lecture — et une poussière), une trace laissée, un écho lu
(et une poussière). Tout reste sur l'appareil ; une page corrompue
repart à zéro plutôt que de mentir ; un stockage plein ou refusé ne
stoppe rien — on compte en mémoire, sans garder.

**L'Aube.** `user_stats_store.dart` et `awakening_sas.dart` : les lignes
de l'absence, en brouillage l'une après l'autre, « UN SIGNAL ATTEND —
TOUCHE TON ÉTOILE QUI PULSE » quand c'est vrai, et le pacte de l'éther
pour qui ne l'a pas signé — barrière que seul « J'ACCEPTE — JE RENTRE »
franchit. Deux dérives du produit ne sont pas copiées (§10.3) : l'Aube ne
se rouvre plus sans nouvelle (S2 : la poussière ou une ligne donnée, un
jour, ne suffisent plus — seules comptent les réceptions et les lignes
depuis la visite, et un premier envoi jamais raconté) ; elle ne promet
plus un nombre qu'elle ne connaît pas (S3 : « Tes échos dérivent encore,
quelque part, intacts. »). Limite de la démo : l'éther oublie ses étoiles
au rechargement, et la ligne du signal avec — elle ne dit « un signal
attend » que là où une étoile pulse encore.

**Le nœud d'origine.** `origin_node.dart` : la braise en bas à gauche,
dont la chaleur monte avec la poussière (0,35 + 0,05 par poussière,
0,85 au plus), jusqu'à neuf poussières en orbite — l'angle d'or pour
graine, 9 à 17 s par tour —, la pastille d'un signal qui attend, en haut
à droite. Un tap ouvre l'impact. En réduction, la braise tient son
souffle et chaque poussière sa place.

**L'impact.** `impact_screen.dart` : « CE QUI A RÉSONNÉ » et sa phrase
(les cinq du produit), « Aucun rang. Rien à collectionner. », les quatre
compteurs dans leurs couleurs (Échos créés, Réceptions reçues, Traces
laissées, Échos lus), « Ces traces ne quittent pas cet appareil. » La
porte IMPACT, un tap sur le nœud, Échap pour fermer.

**L'extinction** — un ajout du POC, pas une parité : dans le produit, on
n'éteint un corps qu'après avoir transmis sa braise ; ici, « Éteindre
ce corps » demande confirmation (ROSE, la loi le réserve à la
destruction) puis efface tout — registre, pacte, passage du Seuil — et
rend le voyageur à la porte.

## Le Miroir complet (29/12/2026)

« On n'est pas encore au niveau fonctionnel de notre app en ligne » : le
Miroir du POC n'avait que la page et l'intention. Le relevé du code Dart
(`mirror_screen.dart`, `seal_echo.dart`, `echo_excerpt.dart`,
`origin_whisper.dart`, `pii_guard.dart`, `care_guard.dart`,
`reveal_sheet.dart`) a donné ceci, porté bloc par bloc.

**La page, de haut en bas** — MIROIR, *La formulation du vide*, RENONCER ;
L'INTENTION (APAISER, CONFIER, ÉCLAIRER — chacun dans sa teinte, teal
choisie d'abord, l'indice du thème choisi) ; la page ; « Une seule chose
peut voyager avec elle, scellée sous la même clé : » ; ＋ IMAGE, ＋ SON,
＋ PORTE ; l'aperçu ; NOMMER L'ORIGINE ; SCELLER & LANCER ; la loi. Deux
colonnes dès 1150 px (la page à gauche, le reste à droite), comme
`app_layout.dart`.

**La porte culturelle** (`src/excerpt.js`) — un lien, jamais un texte
libre : `UNE PORTE CULTURELLE`, « Colle un lien Spotify ou YouTube. Il
voyagera scellé avec ton écho — seul le lecteur unique pourra l'ouvrir. »,
SCELLER LA PORTE, ANNULER. Les regex du produit, à la lettre : pistes
Spotify (`open.` et `play.`, `intl-xx`, queue de traçage tolérée), URI
`spotify:track:`, `youtu.be`, `watch?v=` avec `t=` (`90`, `90s`,
`1m30s`, `1h2m3s`, borné à un jour). Seule la référence compacte voyage
(`spotify:track:<22>`, `youtube:<11>:<s>`) ; l'URL est rebâtie pour le
lecteur. Trois verdicts : la porte se scelle (et le média s'en va), le
dialogue se ferme vide, ou « CE LIEN N'EST NI SPOTIFY NI YOUTUBE. »

**L'origine** (`src/origin.js`) — une étiquette « pays · région · ville »
résolue depuis l'adresse de l'auteur, dans son navigateur, seulement
quand il la demande : ipwho.is puis geojs.io, 4 s chacune, la session
pour cache, 96 caractères. Quatre états : NOMMER L'ORIGINE, …, « PARTI
DE <ÉTIQUETTE> — TOUCHER POUR RETIRER », ORIGINE INJOIGNABLE. Le
lecteur lit « PARTI DE <ORIGINE> ».

**Les gardes** (`src/care.js`, `src/guards.js`) — sur le texte seul, avant
le scellement. L'anonymat d'abord (`TON ANONYMAT EST LE CONTRAT` :
téléphone français, international, courriel — LAISSER QUAND MÊME /
REPRENDRE MA PENSÉE, une fois par brouillon), puis le soin (`AVANT QUE ÇA
DÉRIVE` : quatre thèmes, accents et apostrophes repliés, les cinq lignes
qui écoutent — SCELLER QUAND MÊME / REPRENDRE MA PENSÉE ; la main se
représente à la tentative suivante). Elles préviennent, ne bloquent
jamais, et ne citent jamais les mots de l'auteur.

**L'image et le son** (`src/media.js`) — la galerie du navigateur pour
l'image (1600 px au plus, JPEG 78, pesée : « CE FRAGMENT VISUEL EST TROP
LOURD. »), son micro pour le son (20 s, arrêtées par un minuteur ; 512
Kio ; « LE MICROPHONE RESTE FERMÉ. »). Une seule pièce par écho : le
média et la porte s'excluent. L'auteur réécoute (ÉCOUTER / ARRÊTER).

**Chez le lecteur** — « SIGNAL BROUILLÉ… » 3 500 ms, puis l'image voilée
(flou qui s'amincit, champ de points fixe), le fragment (▷ ÉCOUTER LE
FRAGMENT), la porte (`OUVRIR LA PORTE`, hors du vide, jamais l'URL
affichée ; « LA PORTE EST FERMÉE. » si le navigateur la retient). La
porte revient à la phase trace, jamais au destin. Si les mots portent un
thème, « AVANT QUE ÇA DÉRIVE » ouvre les cinq lignes derrière une seule
porte, REVENIR AU VIDE, et la fenêtre de lecture attend.

Deux défauts du produit que le port ne copie pas : le voile devient
instantané sous « réduire les animations » (il l'ignorait), et le
fragment s'arrête au brûlis (il jouait jusqu'à 20 s dans la phase
destin).

**L'éther de démo porte tout cela** — là où le mode démo du produit ne
montre ni porte, ni origine, ni image, ni son : les deux portes que le
produit sème (`4cOdK2wGLETKBW3PvgPWqT`, `jfKfPfyJRdk`) sur trois cycles,
cinq rives nommées, une image et une voix dessinées et synthétisées au
chargement (`makeDemoImage`, `makeDemoAudio` — rien n'est livré).

## La main (29/12/2026)

Le curseur système — une croix de visée, puis une main sur les portes
— était la chose la moins soignée du POC ; Hugo l'a dit net le 29/12 au
soir (« améliorer le cursor, pas joli »). Sur un pointeur fin, la page
dessine désormais le sien (`src/cursor.js`) ; un écran tactile ne le voit
jamais, et sans le module le curseur système reste.

- **Deux corps** : un point de 3 px qui ne traîne jamais, un anneau qui
  suit (28 % du chemin par image ; sous « réduire les animations », il
  se pose d'un bloc).
- **Dans le vide** : un anneau de 26 px, pâle. **Pressé sur le vide** :
  34 px, plus pâle encore — l'œil s'ouvre pour voyager.
- **Sur une lumière** : l'anneau prend la portée exacte de l'étoile
  (`reach`, rendu par `sky.pick`) et sa teinte ; en pointillés si elle
  est trop loin pour être tenue.
- **Sur une porte** : 16 px, teal, le point teal. Une porte fermée
  (page vide du Miroir, cadence) reste dans l'état du vide.
- **Pendant la tenue** : il s'efface — l'anneau de la tenue est la main.
- **Dans un champ** : il s'efface, le caret reste.

Le même jour, le mobilier du ciel (HUD, portes, nœud d'origine, conseil)
attend dans le noir pendant le Seuil et l'Aube, et la légende de la
CARTE DU CIEL se tient à droite du hublot, au-dessus du nœud d'origine —
elle s'empilait dessus, et sur le conseil.

## Les constellations (29/12/2026)

Le cadavre exquis du produit (V3.8 → V3.55) : des anneaux semés dans le
vide que des inconnus remplissent une ligne à la fois, chacun ne voyant
que la ligne qui le précède — et qui se referment tout seuls en
artefacts, lisibles par tous, relisibles. Dans la démo du produit il
n'y a aucun anneau (la feature y dort) ; ici le ciel en porte cinq, et
des fantômes écrivent pour qu'ils se referment. Trois pièces :
`src/corpse.js` (la loi et l'éther de démo), `src/corpse-sheets.js` (les
feuilles), la figure dans `src/sky.js`.

- **La figure** (`constellation_figure.dart`) : chaque ligne donnée est
  une étoile à la station suivante de l'angle d'or autour de la graine ;
  l'id signe la figure — FNV-1a sur 31 bits, en rotation, sens et rayon
  intérieur —, déterministe : tous les clients voient la même. Fermé =
  indigo (l'artefact) ; chanson ouverte = cyan ; poème ouvert = blanc ;
  gardé = braise ; une ligne de ma main = une fine orbite braise ; lu
  dans la semaine = les étoiles pleines s'ouvrent en anneaux. La porte
  fait 68 px (V3.29), plancher 0,8 sur téléphone, grandit avec l'œil
  (zoom^0,6, V3.17) et, en 3D, avec sa propre profondeur ; en posture
  oblique la figure se tasse en profondeur — les étoiles restent rondes,
  les segments restent au sol, sous elles.
- **Un tap, pas une tenue** (`map_screen.dart`, `_onConstellationTap`) :
  ouvert, il prend une ligne ; fermé, il se lit. Une main qui a déjà
  donné n'est plus sollicitée : « TA LIGNE EST DÉJÀ DANS CE CORPS. »
- **Le semis** (`corpse_screen.dart`) : la porte SEMER UNE CONSTELLATION
  — au pied du ciel, sous FORMULER UN ÉCHO, ou derrière le galet ÉCRIRE
  (voir le HUD) — : « Un
  poème à l'aveugle », POUR QUI CET ANNEAU, SEMER UN POÈME / SEMER UNE
  CHANSON. La graine tombe à ±0,06 de l'œil, en immobilier serein
  (`resolveResting` : jamais sur le gouffre, une voie, le phare, un autre
  corps). Les deux gardes de l'éther (trigger `kenos_seed_guard`) sont
  joués par le dépôt : une semaison toutes les deux minutes, cinq
  anneaux ouverts à la fois — chacun avec son remède en mots.
- **La feuille de contribution** (`constellation_sheets.dart`) : « UNE
  LIGNE, À L'AVEUGLE » ; la mesure (● / ○, « LIGNE n SUR t — LA DERNIÈRE
  REFERME LE POÈME ») ; l'état vrai de l'anneau — un anneau vierge dit
  qu'il est planté ; le compte à rebours de la semaine ; la ligne qui
  précède (ou ÉCOUTER, pour une phrase) — ou « TU OUVRES LE POÈME — LA
  PREMIÈRE LIGNE EST À TOI. » ; le champ (140) ou le pad ; DONNER LA
  LIGNE / DONNER LA PHRASE, GARDER SON SILENCE. Les gardes du Miroir
  lisent la ligne du poème — anonymat puis soin, « DONNER QUAND MÊME »
  / « REPRENDRE MA LIGNE » —, jamais une chanson : des notes, anonymes
  par construction.
- **Le pad** (260 × 170) : la hauteur est la note (le bas grave, le haut
  cristallin, `noteForY`), le temps le rythme de la main ; le point tombe
  où le doigt est tombé, un fil joint les touchers, la teinte suit la
  bande du temps (purple → cyan) ; huit notes au plus, la neuvième est
  ignorée ; ÉCOUTER MA PHRASE, EFFACER.
- **La phrase de notes** (`note_phrase.dart`) : `{"n":[…],"d":[…]}` ;
  chaque durée tenue bornée 120 – 4000 ms, la dernière 1400. Jouée par
  les instruments de la Symphonie — le timbre selon la bande du temps de
  la note —, chaque note tenue exactement comme l'étranger l'a tenue.
- **La lecture refermée** : « CONSTELLATION REFERMÉE » / « CHANSON
  REFERMÉE » ; la figure complète (104 px) ; les lignes émergent sur
  2 400 ms — de la dernière à la première, comme le produit les révèle ;
  la chanson joue phrase après phrase, chacune à sa station (700 ms, puis
  600 ms d'air), « PHRASE i / n », la station qui chante respire cyan ;
  REJOUER LA CHANSON ; LE GARDER DANS MON CIEL — le reliquaire : sept
  objets, le plus ancien retourne au ciel ; RETOURNER AU VIDE.
- **La mémoire** (`artifact_memory.dart`, `kenos.artifact_memory`) : lu
  (s'efface au bout de sept jours), gardé, contribué, fermetures
  racontées — jamais un octet au réseau. « Éteindre ce corps » l'efface,
  avec le guide.
- **Le souffle de fermeture** (V3.45) : un poème de ma main qui se
  referme est dit une fois — « UN POÈME DE TA MAIN S'EST REFERMÉ » —,
  puis l'orbite braise le porte.
- **Le guide** (`kenos.corpse_guide`) : « LES CONSTELLATIONS », une
  fois, après l'Aube — jamais par-dessus.
- **Le registre** : une ligne acceptée compte (`constellationsTouched`) ;
  l'Aube le dit (« Ta main porte des poèmes d'étrangers. ») ; la ligne du
  HUD compte (« N CONSTELLATIONS », replié sur téléphone, V3.44).
- **L'éther de démo** : cinq anneaux déterministes (un poème refermé, un
  poème à moitié écrit, un anneau planté, une chanson refermée, une
  chanson en train de se jouer), posés hors de la ligne de visée les uns
  des autres depuis la posture d'ouverture ; la purge oublie un anneau
  ouvert au bout de sept jours ; des fantômes écrivent — le premier à
  28 s, puis toutes les 18 à 40 s — en laissant à la main qui sème 45 s
  pour sa première ligne, et jamais sur une feuille ouverte.

Non portés, dits dans la feuille : les salons (la puce « En salon »
reste grisée). Le signalement d'un poème est porté — voir la modération.

## La modération et le soin (29/12/2026)

La loi du produit tient en trois gestes, tous sur l'appareil, sans qu'un
mot parte : les gardes avant d'écrire, les portes de soin après avoir
lu, le signalement. Le Trace Guard serveur, lui, reste au backend. Trois
pièces ici : `src/care.js` (ce qui pèse), `src/guards.js` (le dialogue —
le soin, l'anonymat, le signalement : une seule scène), `src/report.js`
(les motifs, le registre).

- **La loi** (V3.88 — `care_guard.dart`, `pii_guard.dart`) : les gardes
  préviennent, ne bloquent jamais, ne citent jamais les mots de l'auteur
  et n'appellent aucun réseau. L'anonymat d'abord — `carriesIdentity` :
  téléphone français, international, courriel —, puis le soin —
  `careThemes` : quatre thèmes, accents et apostrophes repliés. Les cinq
  lignes qui écoutent (3114, 15 ou 112, 3919, 0 800 05 123 4, 119)
  s'affichent toutes, quels que soient les thèmes reconnus : le produit
  montre chaque porte.
- **Avant chaque texte en clair** — la pensée du Miroir et une ligne de
  poème (voir plus haut), et **la trace** (`reveal_sheet.dart`,
  `_sendTrace`) : « TON ANONYMAT EST LE CONTRAT » avec
  le corps de la trace (« Ce que tu t'apprêtes à laisser semble porter
  des données personnelles. Elles dériveront avec ta trace, lisibles par
  un inconnu — et l'anonymat, lui, ne revient pas. » — LAISSER QUAND
  MÊME / REPRENDRE MA LIGNE), puis « AVANT QUE ÇA DÉRIVE » (LAISSER LA
  TRACE / REPRENDRE MA LIGNE) ; chacune une fois par offre de trace ;
  REPRENDRE rend la ligne intacte, la feuille reste.
- **Les portes de soin du lecteur** (`care_moment.dart`, variante
  `reader`) : passives, une ligne discrète — sous la lecture si les mots
  portent un thème ; dans la feuille du signal, pour l'auteur, si la
  trace reçue en porte un (`reception_sheet.dart`) ; jamais devant une
  trace légère ni un silence. Une seule porte,
  REVENIR AU VIDE : rien de soi ne va dériver. **La fenêtre attend** :
  tant qu'un soin ou le signalement se tient à côté de la lecture, le
  brûlis ne compte plus, et le temps écoulé lui est rendu à la fermeture.
- **Signaler** (`echo_repository.dart`, `EchoReportReason`, tables
  `kenos_echo_reports` et `kenos_constellation_reports` — un motif,
  jamais un texte) : « Signaler » sous la lecture
  (`_reportEcho`) ; « Signaler ce poème » dans une lecture refermée de
  l'éther vivant — jamais sur une relique du reliquaire
  (`constellation_sheets.dart`, `_reportArtifact`) ; « SIGNALER L'ÉCHO »
  / « SIGNALER CE POÈME — Le gardien lira le poème, jamais ton nom. »,
  quatre motifs fixes (contenu inapproprié, spam, danger immédiat, autre
  motif), ANNULER, Échap ; une fois par main et par objet : « SIGNALEMENT
  TRANSMIS. » puis « CET ÉCHO A DÉJÀ ÉTÉ SIGNALÉ. », « SIGNALEMENT TRANSMIS
  AU GARDIEN. » puis « TU AS DÉJÀ SIGNALÉ CE POÈME. » Un signalement ne
  porte ni nom ni texte : un motif, l'objet, la main. Le plafond serveur
  (dix poèmes signalés par jour et par main, `KENOS_RATE_LIMIT`) est au
  backend — il ne se joue pas ici.
- **Ce qui reste au backend** : le Trace Guard
  (`supabase/functions/trace-guard`, V3.88, migration
  `20260929120000_trace_guard.sql`) — un webhook de la base
  (`kenos_trace_guard_notify`, pg_net) à chaque trace déposée, Llama
  Guard 4 (`meta-llama/llama-guard-4-12b`, Groq), et pour seul plancher
  l'illégal — S3B1, S3B2, S4 — : `admin_burn_reception`. Il s'ouvre en
  cas de panne (fail-open) et le client ne l'appelle jamais ; ici, sans
  backend, rien ne le déclenche. La modération de la V3.15 (Mistral,
  depuis le client) n'existe plus.

Le dialogue du lecteur porte le titre du produit, « AVANT QUE ÇA DÉRIVE »
— tranché le 29/12 au soir pour la parité : `care_moment.dart` n'en a
qu'un, pour l'auteur comme pour le lecteur. La porte, elle, garde sa
ligne (« Si ces mots pèsent — un soutien existe »).

## La parité du ciel — quatrième passe (29/12/2026)

Un inventaire lecture seule du Dart a précédé la passe, et il a corrigé
la liste : **Tab n'existe pas dans le produit** (seule ESPACE est codée,
`mindful_hold_star.dart`) et **la feuille CARTE DU CIEL ne peint aucune
constellation** — les anneaux vivent sur la carte principale, comme le
POC les porte déjà. Cinq commits, un sujet chacun.

**Les scellés au rechargement** (`src/sealed.js`, commit `e914d4c`) —
`LocalEchoStore`, clé `kenos.sealed_echoes` : ce que l'appareil garde de
ses lancements, jamais un texte (`id`, coordonnées, profondeur, thème,
date ISO, nature du média). L'éther ne rend jamais ses échos à leur
auteur — `fetch_map_sector` les exclut en réel, la démo ne les range pas
— donc sans cette liste les étoiles du voyageur disparaissaient à chaque
démarrage. Nouveau en tête, cinquante au plus, les lignes illisibles
sont jetées ; « Éteindre ce corps » l'efface. **Écart assumé** : le
produit les retire de la carte à sa première synchro au-delà de deux
minutes (dérive 3 — en démo aussi) ; ici elles restent.

**Le HUD comme le produit le pose** (commit `89cf44e`, `src/breath.js`) —
le POC avait inventé son mobilier (un relevé DÉRIVE/ZOOM, un rail de six
portes à droite, le Miroir parmi elles) ; il suit `map_screen.dart` :
- en haut à gauche, **la ligne une** — l'état qui compte : `N SIGNAUX —
  KENOS` quand une réception attend (teal), sinon `N ÉCHOS — DÉMO`, ou
  `LE CIEL ATTEND TON ÉCHO` sur un ciel vide ; **la ligne deux**, à
  0,28 — DÉRIVE, territoire, puis `N SCELLÉES`, `N CONSTELLATIONS`,
  `N VESTIGES` (les non lus : un vestige ouvert est désormais marqué
  lu), le souffle, le tampon de loi (`V4` — le produit tamponne V3.94 :
  à trancher) ; les comptes se replient sous 430 px ;
- **le souffle** (`poem_breath.dart`, `_breathLine`) : un poème de ces
  mains, refermé et non lu, d'abord ; sinon la lumière chargée la plus
  proche et sa distance ; sinon la plus proche des deux premiers
  mondes ; une lumière dans le champ de l'œil le tait. Les heures sont
  celles d'une horloge (`clockDirection`, 12 en haut, 3 à droite) — à la
  sonde de parité (336 valeurs, 0 dérive), les demi-mes et le modulo de
  Dart écrits à la main ;
- **une rangée de portes** sous les lignes : SON ─ ON / SON ─ OFF,
  ONDES, IMPACT, CARTE, RECALIBRER (11 px dès 700 px de large) ;
- **au pied, le pli** (V3.70, V3.94) : sous le zoom de survey + 0,12,
  les deux portes d'écriture s'agenouillent en un galet qui dit son nom,
  ÉCRIRE ; son appui les épingle, un pincement de plus de 0,02 défait
  l'épingle ; passé le pli elles se dressent — SEMER UNE CONSTELLATION
  sur FORMULER UN ÉCHO, éclairé teal et qui respire (4 s, un halo
  immobile sous « réduire les animations »), côte à côte dès 560 px.
  Elles reculent dès qu'une feuille, le Miroir, un anneau, l'impact, la
  carte, le pupitre ou une question prend le pied du ciel ;
- **les postures** (Vue oblique / Vue du ciel) restent : elles sont au
  ciel 3D, pas au produit ; elles perdent la ligne de zoom qu'elles
  partageaient. Sur téléphone, de bas en haut : le conseil, les postures
  à côté du nœud d'origine, puis les portes ; les feuilles gardent leur
  chambre.

**La plaque céleste** (commit `2b8ee66`, `src/plaque.js`) — un appui sur
un astre (`celestial_plaque.dart`, `celestial_bodies.dart`) : la nature
(mono 8,5, cyan), le nom (serif 34), deux lignes (italique) — les mots
du produit pour ses sept cieux, apostrophes droites comprises ; pour
une ancre, `INTENTION — X` dans sa teinte et « Les échos lancés pour x
orbitent ici. N écho(s) dérive(nt) autour d'elle en ce moment. » (les
échos chargés de son intention, jamais les siens), avec VOYAGER VERS —
ferme, puis porte l'œil ; pour un errant, « RIEN N'ORBITE ICI — PAS
ENCORE. » et REVENIR AU VIDE. La portée du doigt est celle du produit
(`_onVoidTap` : ×1,4 et jamais sous 44 px pour un monde, ×2,2 et 40 pour
un errant ; les errants d'abord). **Loi propre au ciel 3D** : le disque
d'un monde l'emporte sur ce qui dérive derrière lui — une étoile en
orbite autour de la Lune ne doit pas faire taire la Lune.

**Le clavier** (commit `ac2b74e`, `src/focus.js`) — ESPACE tient l'étoile
qui a le focus (`_onFocusKey`), par le chemin du doigt : la charge, les
battements, le drone. Le produit donne un nœud de focus à chaque étoile
vivante et laisse l'ordre des arrêts à la traversée de Flutter ; ici les
vingt-quatre étoiles les plus proches à l'écran — jamais celles de sa
propre main — sont des arrêts de Tab, grands comme leur lumière, lus de
haut en bas et de gauche à droite ; un anneau teal marque l'arrêt
focus ; une étoile hors du champ est refusée une fois par session
(« TROP LOIR. RAPPROCHE-TOI. »). Rien d'une étoile n'est nommé.

**Le murmure du gouffre** — « LE GOUFFRE S'EST NOURRI. » à chaque chute
qui nourrit le trou noir tandis qu'il est à plus de 40 px du cadre ; un
phénix reste silencieux.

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
| La figure des constellations : signature FNV-1a (31 bits), angle d'or | `constellation_figure.dart` | `starAt`, `figureSignature` (`src/corpse.js`) |
| La phrase de notes : la hauteur est la note, les tenues bornées | `note_phrase.dart`, `kenos_wave.dart` | `parsePhrase`, `phraseHolds`, `noteForY` |

La preuve, depuis la racine du dépôt :

```bash
flutter test poc/sky3d/parity/dart_probe_test.dart | node poc/sky3d/parity/check.mjs
```

Le 28/12/2026 au soir : **102 valeurs, écart 0,0, 0 dérive** — planètes,
lunes, échos liés, compagnons de lune, comètes, aphélie, excentricité,
repos, réception, territoires, présence, plancher de zoom, poussière,
dérive de profondeur, drone. Le `String.hashCode` de Dart y est
reproduit bit à bit : même id, même étoile, sur le ciel Flutter et ici.
Le 29/12, la sonde s'est enrichie de la figure (six ids × trois mesures)
et des phrases de notes (cas valides, bornes, payloads invalides) :
**324 valeurs, pire écart 1,11e-16, 0 dérive**.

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
2. **Les ondes se voient, s'espacent, se répondent.** La Symphonie
   garde ses lois (registre selon Y, teinte selon X, rayon 0,35) et
   gagne le HRTF et la salle, la tenue, la phrase, la jonction, l'accord
   de l'éther ; la nébuleuse de six secondes reste absente en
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
- **les ondes de la Symphonie** — la pentatonique de Do sur vingt
  notes, quatre timbres synthétisés (verre, cristal, archet, souffle),
  chacun dans un `PannerNode` HRTF à sa place dans le ciel, l'oreille
  sous l'œil ; le vide comme salle (réverbération de 3,4 s cuite au
  départ) ; tenue = gonflement, glissé = phrase ; au plus dix voix, la
  plus ancienne volée, jamais une note tenue ;
- la tenue monte le drone jusqu'à la quinte (1 → 1,5) ; les cloches,
  au plus six coups à la fois, en accord 1/√n.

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
  signal brûle, l'étoile revient teal. (Corrigé le 29/12 : la feuille
  a ses deux portes, BRÛLER et PLUS TARD — voir « Les corrections de
  parité ».)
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
  phénix et la fenêtre de lecture restent. (Le ciel, lui, se figeait —
  corrigé le 29/12.)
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

### Le ciel V4 — vérifié le 29/12, Chromium headless sur le GPU du Mac

Le navigateur de test rend ici via ANGLE Metal sur la puce du Mac (pas
un émulateur logiciel) : les mesures valent pour l'écran d'Hugo, pas
pour un téléphone.

- **Trois visées, 60 fps avec le bloom** : 1280×800 à 1×, 1280×800 à
  2× (canvas 2560×1600, l'écran Retina), 390×844 à 2× (canvas
  780×1688). 37 appels de dessin.
- **Aucune erreur console** sur les trois ; le disque, la lentille, les
  sphères, les anneaux, la nébuleuse compilent.
- **La loi des billboards, mesurée** : sur un écran à 2× (canvas
  780×1688), le rayon de l'ombre lu pixel à pixel vaut 245 à 248 px
  machine pour un `shadowPx` de 124,66 px CSS — la loi exacte (× 2), la
  même à gauche, à droite, en haut et en bas.
- **Le trou noir** : ombre noire nette, anneau fin (jamais moins d'un
  pixel), côté droit plus brillant (Doppler), champ de réception entier
  par-dessus (guide, jamais à moitié avalé) ; en VUE DU CIEL, un anneau
  rose propre, sans arc ni trait ; l'œil éloigné du centre replie
  l'ensemble d'un bloc (la lentille n'est plus mise à l'échelle deux fois).
- **La nébuleuse à ×5** (pour voir la structure) : nuages, aucun carré ;
  le dégradé du vide, lu pixel à pixel, ne bande pas (dither).
- **« réduire les animations »** : deux empreintes du canvas à 1,2 s
  d'écart étaient identiques — le ciel était une carte, pas une
  horloge. Corrigé le 29/12 (V3.73 : voir « Les corrections de
  parité »).
- `node --check` sur les vingt et un modules ; `tsc --checkJs` sans
  identifiant indéfini.

### La Symphonie V4 — vérifiée le 29/12, même navigateur

- **Audio, rendu hors-ligne** (`OfflineAudioContext`, analysé par
  Goertzel et par RMS) : une note à droite donne R/L = 1,44, à gauche
  0,48 ; près, le RMS vaut 0,036, loin 0,008 (loi de distance) ; l'air
  assombrit le lointain (partiel × 4,02 : 0,31 près, 0,13 loin) ; la
  fondamentale mène de 72 à 142× sur les quatre timbres ; une voix
  déplacée de droite à gauche renverse sa balance (d'abord 1,44 pour la
  droite, puis 1,77 pour la gauche) ; un glissé retune (261 Hz → 392
  Hz : 0,0247 → 0,0072) ; une voix relâchée s'éteint (compteur à 0,
  silence après la queue) ; le budget de dix voix tient — la onzième
  vole la plus ancienne.
- **Les gestes, Chromium headless** : un appui bref crée une onde à soi
  (et deux glyphes au pupitre : la note, son repos) ; tenu 600 ms,
  l'onde reste en main ; un glissé vertical de 12 pas écrit 5 à 6 pas
  de phrase ; la tête de lumière suit le doigt.
- **La chorale** : premier fantôme à 3,4 s (archet, note selon sa
  hauteur, teinte selon sa bande) ; **la jonction** : appui sur l'onde
  d'un fantôme → une onde enfant liée à son parent, un fil visible ;
  **l'accord** : une troisième onde à 0,06 → un anneau, une barre au
  pupitre, « LE VIDE TIENT LA NOTE. » ; un fantôme rejoint une onde à
  soi (« UNE ONDE A REJOINT LA TIENNE. »).
- **L'oreille est l'œil** (espions posés sur `setListener` et
  `setDronePan`) : incliner la vue d'un radian fait tourner le devant
  (11 valeurs distinctes) ; l'œil à 0,4 A.L. du centre pousse le drone
  à −0,46 — le Gouffre est à gauche.
- **La main** : Échap ferme (l'onde tenue est relâchée) ; SON coupe
  (l'onde se dessine, sans voix) ; un second doigt relâche la note ;
  une note tenue 7 s reste sur la partition et s'efface 2,2 s après le
  relâchement.
- **Longue durée** (30 appuis en 15 s, puis 5 s de silence) : 3 voix au
  plus, plus aucune voix de fantôme qui traîne, 60 fps, aucune erreur
  console. Ce test a trouvé deux bugs, tous deux corrigés : les voix
  des fantômes ne s'arrêtaient jamais (elles sonnaient jusqu'au vol),
  et une note tenue au-delà de 6 s quittait l'écran pendant qu'elle
  sonnait encore.
- **La pluie** (71 appuis en 13 s) : 24 ondes au plus, 4 voix, 60 fps
  avec le bloom, 78 appels de dessin ; six secondes plus tard, 3 ondes
  et aucune voix.
- **Mobile** (390×844 à 2×, émulation tactile) : la barre tient dans
  l'écran (de 16 à 374 px), ni la tête ni le pupitre ne débordent, les
  postures s'effacent ; toucher joue, un glissé écrit une phrase.
- **« réduire les animations »** : le ciel était gelé (deux empreintes
  identiques — corrigé le 29/12) ; une note posée est immobile
  (empreintes identiques à 700 ms d'écart — ni anneau, ni flare, ni
  fondu).
- `node --check` sur les vingt-deux modules ; `tsc --checkJs` sans
  identifiant indéfini ; parité 102 valeurs, 0 dérive.

Non vérifié : des oreilles (le rendu est mesuré, pas écouté), un casque
réel (le HRTF est celui du navigateur), un vrai téléphone, Safari/iOS
(un `PannerNode` HRTF y coûte plus cher), et le réseau — les autres
mains sont des fantômes jusqu'à la vague backend.

### La couche statistiques — vérifiée le 29/12, même navigateur

- **Le parcours entier, sur un profil vierge** : le Seuil se montre, la
  braise compte zéro poussière ; la porte franchie, l'Aube porte le
  pacte (`kenos.onboarded` écrit), un toucher sur le fond ne la ferme
  pas, « J'ACCEPTE — JE RENTRE » l'efface (`kenos.aube_pact` = `pact-1`)
  sans écrire de visite — il n'y avait pas de nouvelle.
- **Les quatre points d'écriture** : un écho lancé → `totalEchosSent` 1
  et `lastEchoSentAt` ; une étoile tenue 3 s → `readCount` 1,
  `stardust` 1, une poussière sur le nœud (chaleur 0,400) ; une trace
  envoyée → `totalTracesLeft` 1 ; le signal qui arrive 12 à 30 s plus
  tard → `totalReceptionsReceived` 1, `stardust` 2 (chaleur 0,450), la
  pastille allumée.
- **L'impact** : les quatre compteurs à 1 dans leurs couleurs, la phrase
  « Un écho a trouvé une présence, puis le silence. » ; ouvert par la
  porte, par le nœud, fermé par Échap.
- **Le retour** : au rechargement, pas de Seuil (aucun flash) et l'Aube
  dit « Pendant ton absence, un de tes échos a touché un inconnu. / Le
  silence a porté tes mots plus loin que tu ne sais. » ; un toucher
  écrit la visite (`seenReceptions` 1, `lastVisitAt`) ; au rechargement
  suivant, l'Aube se tait — le premier geste réveille le son.
- **L'extinction** : « Rester encore » ne touche à rien ; « Éteindre ce
  corps » vide le stockage (plus aucune clé), le Seuil revient, le
  registre est à zéro.
- **Les voix, hors navigateur** : une page corrompue, négative ou
  fractionnaire repart à zéro ; les cinq phrases de résonance dans
  l'ordre du produit ; la poussière seule ne rouvre plus l'Aube ; la
  ligne du premier envoi ne porte plus de nombre.
- **Mobile** (390×844 à 2×) : le pacte tient sans défilement, l'impact
  défile dans la place que lui laissent les postures, le nœud grimpe
  au-dessus du pupitre quand la Symphonie est ouverte — aucun
  chevauchement.
- **« réduire les animations »** : les lignes de l'Aube viennent d'un
  bloc, la braise et les poussières ne bougent plus (`animation: none`).
- Les autres portes répondent (ONDES, CARTE, IMPACT, SON) ; 60 fps,
  36 appels de dessin, aucune erreur console.
- `node --check` sur les vingt-trois modules ; `tsc --checkJs` sans
  identifiant indéfini.

Ce que ce test a trouvé, corrigé : un écouteur « premier geste » posé
sur la fenêtre fermait le Seuil au premier toucher, avant que son bouton
n'entende le clic — il n'est plus posé que lorsqu'il n'y a pas de porte.

### Les corrections de parité — vérifiées le 29/12, même navigateur

L'audit du plan contre le code (`docs/PORT_WEB_V4.md`, §3 et §4) a
trouvé cinq écarts du POC à la loi du produit. Corrigés, puis passés au
harnais sur un profil vierge, cache vidé :

- **Le ciel calme, jamais figé** (V3.73, `map_screen.dart`) : sous
  « réduire les animations », l'horloge du ciel avance de 0,20 s par
  seconde réelle (1,00 en normal) ; un écho a bougé entre deux mesures,
  deux empreintes du canvas à 1,2 s d'écart diffèrent ; 60 fps.
- **La tenue suit son étoile** (`mindful_hold_star.dart`) : à 30 px du
  centre actuel, la tenue tient (anneau allumé) ; à 60 px, elle lâche
  (anneau éteint, phase vide) ; un doigt qui reste à 14 px achève la
  lecture (`readCount` 1).
- **Le Miroir sans intention** (`mirror_screen.dart`,
  `SealEcho.canSend`) : page vide ou blanche, la porte est fermée et
  pâle ; du texte l'ouvre ; sans intention choisie, l'écho part teal
  (APAISER), `totalEchosSent` 1.
- **Les deux portes du signal** (`reception_sheet.dart`) : l'étoile
  pulse, la tenue ouvre la feuille — le signal attend encore
  (`waitingSignals` 1) ; PLUS TARD la referme, l'étoile pulse encore et
  la feuille se rouvre ; BRÛLER LE SIGNAL la referme pour de bon (plus
  aucun signal, l'étoile ne pulse plus) ; la feuille n'est plus
  clicable sur tout son corps.
- **Les filantes** (`map_screen.dart`) : 9 en 169 s, la première à
  8,4 s, des écarts de 9,0 à 20,8 s.
- **Mobile** (390×844 à 2×) : la feuille du signal tient (233 → 692
  px), porte de 38 px, PLUS TARD sur deux lignes.
- Les autres portes répondent (CARTE, IMPACT, ONDES — un appui joue une
  onde —, SON) ; 60 fps, aucune erreur console.
- `node --check` sur les vingt-trois modules ; `tsc --checkJs` sans
  identifiant indéfini ; parité 102 valeurs, 0 dérive.

Ce que ce test a trouvé, corrigé : l'horloge calme comptait en
millisecondes fractionnaires, et `ridesAMoon` (BigInt, comme Dart) les
refuse — plus aucun lancement ne passait. L'horloge compte en
millisecondes entières, comme `Date.now()` avant elle.

Non vérifié : un vrai doigt sur un vrai téléphone pour la tenue, et
l'oreille.

### La main — vérifiée le 29/12, même navigateur

- **Les états, lus au DOM** (`#cursor`) : vide → `is-void`, 26 px ;
  pressé sur le vide → `is-drag`, 34 px ; sur une étoile à portée →
  `is-star`, anneau de 43,6 px pour une portée de 19,8, la teinte du
  halo de l'écho ; sur une étoile hors de portée → `is-far`, pointillés ;
  sur la porte du Seuil et sur une porte du HUD → `is-act` ; sur la page
  vide du Miroir (porte fermée) → l'état du vide ; dans le champ du
  Miroir → `is-text`, opacité 0 et `cursor: text` rendu.
- **La tenue** : souris réelle posée sur l'étoile → `is-star` ; appui →
  `is-hold`, opacité 0 ; la lecture s'ouvre (`readCount` 1).
- **Le mobilier** : au Seuil (`is-seuil`) et à l'Aube (`is-aube`), HUD,
  portes, nœud et conseil à 0 ; entré, tous à 1.
- **La CARTE** : `is-map`, le conseil à 0 ; la légende (256 → 576 px)
  ne chevauche ni le hublot ni le nœud d'origine.
- 56 à 60 fps, aucune erreur console.

Non vérifié : le ressenti du retard de l'anneau à la main (mesuré, pas
éprouvé), un vrai téléphone à pointeur fin hybride.

### Le Miroir complet — vérifié le 29/12, même navigateur

- **La porte, hors navigateur** (`src/excerpt.js` appelé dans la page) :
  URL Spotify avec queue de traçage, chemin `intl-fr`, URI → la chanson ;
  `youtu.be?t=90` → 90 s ; `watch?v=…&list=…&t=1m30s` → 90 s ;
  `m.youtube.com/watch?…&t=1h2m3s` → 3 723 s ; un album, `javascript:`,
  un vide, un identifiant de 23 caractères → rien ; la référence 90 000 s
  n'est pas une porte ; l'URL rebâtie et l'hôte affiché (`youtube.com ·
  1:30`).
- **Les gardes, hors navigateur** : « Je veux me tuer ce soir » →
  détresse ; « un violent orage », « la mer était violente », « du
  violon », deux lettres → rien ; « il me frappe » → violences ;
  « déprimée », « j'ai envie d'en finir » à l'apostrophe typographique →
  détresse ; « il m'a violée » → agression ; « abusé du café » →
  agression (le produit fait de même : l'offre n'est pas une porte) ;
  téléphone français, international, courriel → l'anonymat ; « +100 % » et
  un texte nu → non.
- **La page** (1280×800) : deux colonnes (502 / 410 px), feuille de
  1 020 px, teal choisie d'abord et son indice, porte fermée sur une
  page vide, le conseil du ciel masqué pendant le Miroir.
- **La porte, à la main** : « CE LIEN N'EST NI SPOTIFY NI YOUTUBE. » sur
  un lien Soundcloud, puis le mot s'efface (2,6 s) ; `youtu.be…?t=90` →
  `EXTRAIT VIDÉO · youtube.com · 1:30`, la porte du scellement s'ouvre
  sans texte ; Échap ferme le dialogue vide et laisse le Miroir ; un
  dialogue rouvert 80 ms après l'ouverture reste ouvert (une course avec
  le rideau du dialogue d'avant, trouvée et corrigée).
- **L'origine**, les deux rives interceptées par le harnais (aucune
  requête réelle) : « PARTI DE FRANCE · HAUTS-DE-FRANCE · CALAIS —
  TOUCHER POUR RETIRER » ; un tap retire ; un tap nomme encore (cache).
- **Les gardes, à la main** : « AVANT QUE ÇA DÉRIVE », les cinq lignes,
  SCELLER QUAND MÊME / REPRENDRE MA PENSÉE ; reprendre laisse tout en
  place et rien ne part ; la main se représente ; sceller lance.
  « TON ANONYMAT EST LE CONTRAT » sans lignes ; Échap reprend la pensée.
  Une pensée sans ombre ne demande rien.
- **L'image et le son, à la main** : un fichier image → `FRAGMENT VISUEL
  · lumiere.png · 1 KO` ; un encodeur qui répond deux mégaoctets → « CE
  FRAGMENT VISUEL EST TROP LOURD. » ; un micro
  de fortune (un ton par Web Audio) → « ✕ ARRÊTER », IMAGE et PORTE
  fermés pendant la prise ; à l'arrêt, `FRAGMENT SONORE · 24 KO`, ÉCOUTER →
  ARRÊTER → ÉCOUTER.
- **Chez le lecteur** : à 0,8 s la pièce est « SIGNAL BROUILLÉ… », à
  3,8 s elle est claire — « EXTRAIT MUSICAL », « La porte s'ouvre hors du
  vide — elle ne reviendra pas. », OUVRIR LA PORTE ; « PARTI DE FRANCE ·
  HAUTS-DE-FRANCE · CALAIS » dans la ligne du voyage ; l'image voilée
  passe de 0,69 à 0,23 puis 0,00 (le flou s'amincit) ; le fragment se
  joue (▷ → □) et se tait ; au destin il ne reste que la porte ; une
  lecture après un destin n'est plus en italique (une régression
  trouvée et corrigée : le texte de la pensée avait disparu de la
  feuille).
- **Le soin du lecteur** : « Si ces mots pèsent — un soutien existe » sur
  une pensée qui porte deux thèmes ; la ligne ouvre les cinq lignes
  derrière une seule porte ; fermée, la fenêtre de lecture a rendu le
  temps d'écoute (compteur 9 → 7 → 9).
- **Mobile** (390×844) : une colonne, la feuille tient entre 37 et
  692 px et défile quand il le faut ; porte et origine scellées sans
  texte.
- 58 à 60 fps, aucune erreur console.

Non vérifié : un vrai micro (l'enregistrement a été conduit par un flux
Web Audio), une vraie galerie, le lien réel ouvert chez Spotify ou
YouTube, et la CSP du port (dérive 15 : `connect-src` devra nommer les
deux rives).

### Les constellations — vérifiées le 29/12, même navigateur

- **La parité, d'abord** : la sonde compare désormais la figure (six
  ids × trois mesures — 204 valeurs) et les phrases de notes (cas
  valides, bornes, payloads invalides) — 324 valeurs, 0 dérive.
- **Le seuil, sur un profil vierge** : Seuil → Aube (le pacte) → le
  guide « LES CONSTELLATIONS » → le ciel ; `kenos.corpse_guide` posée,
  le guide ne revient plus.
- **Cinq anneaux au chargement**, tous à l'écran dans les deux postures,
  aucune erreur console ; « 5 CONSTELLATIONS » sur la ligne du HUD,
  repliée à 390 px.
- **Semer un poème** : « LIGNE 1 SUR 7 », l'anneau vierge dit qu'il est
  planté, « L'ÉTHER L'OUBLIERA DANS 7 J » ; la ligne donnée → « LIGNE
  DONNÉE — LE POÈME GRANDIT. », `constellationsTouched` 1, six anneaux,
  la main notée contributive ; le reprendre → « TA LIGNE EST DÉJÀ DANS
  CE CORPS. », pas de feuille.
- **Un vrai appui** (souris) sur le poème à moitié écrit : ●●●○○○,
  « LIGNE 4 SUR 6 », « … DANS 4 J », « j'y allume une fenêtre pour
  personne » en précédente — sans tenue armée.
- **Les gardes du semis** : cinq anneaux ouverts → « TA MAIN TIENT DÉJÀ
  CINQ POÈMES OUVERTS. » ; un second semis à moins de deux minutes → « LE
  CIEL SOUFFLE — DEUX MINUTES ENTRE DEUX ANNEAUX. » ; la feuille reste.
- **La chanson** : quatre touchers sur le pad → quatre points dans leur
  bande, le fil les joint (un oubli de `viewBox` trouvé et corrigé) ; un
  neuvième ignoré ; « PHRASE DONNÉE — LA CHANSON GRANDIT. », payload
  `{"n":[3,7,12,16],…}` du grave à l'aigu, le rythme mesuré.
- **Les gardes de la ligne** : un mail → « TON ANONYMAT EST LE CONTRAT »
  (le corps de la ligne, « Donner quand même » / « Reprendre ma ligne »),
  la ligne reste au champ ; « j'ai envie de mourir » → l'instant de soin
  et ses cinq lignes ; « donner quand même » donne.
- **La lecture** : « CONSTELLATION REFERMÉE », quatre lignes émergent en
  2,4 s (la dernière d'abord — la loi du produit), « UN POÈME
  D'ÉTRANGERS — IL RESTE, REFERMÉ » ; garder → « GARDÉ DANS TON CIEL »,
  l'anneau passe braise au ciel (trait 0,6) ; « CHANSON REFERMÉE » :
  PHRASE 1/4 → 4/4, la station qui chante, puis « LA FIGURE CHANTE —
  CHAQUE PHRASE À SA STATION » (un double délai de 700 ms trouvé et
  corrigé).
- **La fermeture de ma main** : ma ligne referme le poème → « LIGNE
  DONNÉE — LA CONSTELLATION S'EST REFERMÉE. », puis le souffle « UN POÈME
  DE TA MAIN S'EST REFERMÉ » ; `closureTold` posé ; l'anneau est indigo,
  son orbite braise ; relu entier.
- **Les fantômes** : trois lignes en 93 s, jamais sur l'anneau semé
  depuis moins de 45 s (puis oui).
- **Mobile** (390×844 à 2×, toucher) : la porte fait 55 à 70 px ; un
  toucher sur un anneau refermé l'ouvre ; le pad répond au doigt.
- **« réduire les animations »** : les lignes viennent d'un bloc, la
  chanson joue pareil. **Échap** ferme la feuille d'un anneau (et sa
  chanson) ; la porte CONSTELLATION la reprend ; pendant qu'elle parle,
  un glisser ne voyage pas.
- `node --check` sur les trente-deux modules ; `tsc --checkJs` sans
  erreur nouvelle.

Non vérifié : le son à l'oreille (la phrase a été jouée sur un
`AudioContext` `running`, en headless), la purge à sept jours (non
déclenchable en une session), un anneau refermé ailleurs pendant qu'une
feuille est ouverte (les fantômes n'écrivent jamais sur une feuille
tenue).

### La modération et le soin — vérifiée le 29/12, même navigateur

- **La trace et ses gardes** : « As-tu été touché ? » → un numéro de
  téléphone → « TON ANONYMAT EST LE CONTRAT », le corps de la trace,
  « Laisser quand même » / « Reprendre ma ligne » ; reprendre garde la
  ligne au champ et la phase ; l'envoi redemande ; « j'ai envie de
  mourir ce soir » → « AVANT QUE ÇA DÉRIVE », les cinq lignes, « Laisser
  la trace » / « Reprendre ma ligne » ; reprendre, renvoyer, laisser →
  « trace larguée dans le vide », le registre compte.
- **La porte de l'auteur, par le vrai chemin** : cinq lancements à la
  cadence de 20 s ; le cinquième reçoit la ligne lourde — la feuille du
  signal montre « Si ces mots pèsent — un soutien existe » ; la porte
  ouvre le moment de soin (titre d'alors : « SI CES MOTS PÈSENT — UN
  SOUTIEN EXISTE » ; depuis le soir du 29/12 : « AVANT QUE ÇA DÉRIVE »,
  comme le produit), les cinq lignes, une
  seule porte, « Revenir au vide » ; la feuille du signal reste. Le
  premier lancement, trace légère : pas de porte.
- **Signaler l'écho** : sous la lecture, « Signaler » → « SIGNALER
  L'ÉCHO », quatre motifs, Annuler ; un motif → « SIGNALEMENT TRANSMIS. »,
  puis « CET ÉCHO A DÉJÀ ÉTÉ SIGNALÉ. »
- **Signaler ce poème** : « CONSTELLATION REFERMÉE », « Signaler ce
  poème » → « SIGNALER CE POÈME » ; un motif → « SIGNALEMENT TRANSMIS AU
  GARDIEN. » ; Annuler ne dit rien ; un second motif → « TU AS DÉJÀ
  SIGNALÉ CE POÈME. » ; Échap ferme la lecture.
- **La fenêtre attend** : le signalement ouvert 11,5 s sur un brûlis de
  10 s — le compte à rebours figé, la lecture vivante ; à la fermeture,
  le temps lui est rendu.
- **Mobile** (390×844 à 2×, toucher) : la porte de l'auteur (296 × 47
  px), « Signaler ce poème » (149 × 36), le dialogue et ses quatre
  motifs (38 px chacun) tiennent dans l'écran ; le signalement passe au
  doigt. Les mains discrètes grandissent ainsi sur écran tactile, sans
  gagner un pixel d'encre.
- `node --check` sur les trente-trois modules ; `tsc --checkJs` sans
  erreur nouvelle ; la parité reste à 324 valeurs, 0 dérive.

Non vérifié : « Signaler ce poème » caché sur une relique du
reliquaire (aucun anneau du ciel de démo n'a encore disparu de l'éther).

### La quatrième passe — vérifiée le 29/12 au soir, même navigateur

- **Les scellés** : un lancement, un rechargement — même id, étoile
  propre illisible (`text` nul), même place ; 52 lignes rangées à la
  main, restaurées, les deux malformées jetées ; un 51ᵉ lancement pousse
  la plus ancienne dehors ; « Éteindre ce corps » retire la clé.
- **Le HUD**, à 1440×900 : `120 ÉCHOS — DÉMO` puis `DÉRIVE 0.00 A.L. ·
  LE GOUFFRE · 5 CONSTELLATIONS · 12 VESTIGES · V4` (le souffle se tait,
  une lumière étant dans le champ) ; la rangée SON ─ ON · ONDES ·
  IMPACT · CARTE · RECALIBRER ; le galet ÉCRIRE plié à ×1,0 (plancher
  1,0), déplié par son appui, replié par un pincement de 0,1, dressé
  passé le pli (×1,3), absent sous le Miroir et revenu à sa fermeture.
  Les trois formes du souffle et son silence, sur la loi seule ; les
  cinq formes de la ligne une.
- **Le HUD**, à 390×844 : les comptes repliés, les lignes et la rangée
  se replient en deux lignes chacune ; le galet à 619–684, les portes
  dressées 584–684, le nœud d'origine et les postures en dessous —
  rien ne chevauche.
- **La plaque** : un vrai clic sur le disque de la Lune → sa plaque
  (40 échos orbitent), VOYAGER VERS ferme et voyage (0,5 → 0,236) ; un
  doigt sur Titan → « RIEN N'ORBITE ICI — PAS ENCORE. » ; un appui dans
  le vide à portée d'un monde rouvre la plaque ; Échap et REVENIR AU
  VIDE la ferment ; un appui dans le vide seul n'ouvre rien.
- **Le clavier** : vingt-quatre arrêts, aucun propre, tous à l'écran ;
  l'arrêt focus tenu par ESPACE jusqu'à la lecture ; un arrêt hors du
  champ refusé avec son murmure.
- **Le gouffre** : le trou noir hors cadre (NDC −1,77 / 2,40), une
  lecture posée puis une trace passée → « LE GOUFFRE S'EST NOURRI. »,
  la chute est nourrie.
- `node --check` sur les trente-sept modules ; `tsc --checkJs` sans
  erreur ; la parité passe à 336 valeurs, 0 dérive.

Non vérifié : le murmure dans le gesture réel d'un doigt (il a été
joué au clavier), l'ordre de Tab lu à l'oreille d'un lecteur d'écran.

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
   « réduire les animations » ; le ciel se calme au cinquième sans se
   figer (V3.73), les transitions sont instantanées, l'inertie
   s'arrête ; cibles de 44 px sur les boutons ; intentions en
   radiogroup.
7. **MVP vs Roadmap** — tout ce qui n'est pas dans le Scope.

## DoD et stop condition

- **DoD (atteint le 28/12/2026)** : le ciel de démo tourne en three.js
  avec les lois du produit, sans y toucher ; la parité est prouvée ; la
  boucle du produit est entière, simulée et fidèle phase par phase ;
  « réduire les animations » est tenu ; 60 fps sur les deux visées ;
  `flutter analyze` à 0.
- **Stop condition** : le jugement d'Hugo sur les quatre questions.
  - **Rendu le 29/12/2026 — porte (a), et plus loin qu'un client :**
    la version three.js **remplace** l'app Flutter, en reprenant
    l'ensemble des fonctionnalités et en les optimisant. Ce ciel est la
    base du nouveau client ; le plan, la liste de parité et les dérives
    à trancher vivent dans `docs/PORT_WEB_V4.md`. L'arbre Flutter reste
    en prod jusqu'à la bascule.
  - (b) three.js greffé dans le Flutter web (`HtmlElementView`, web
    seulement, deux cieux à vie) : écartée.

## Notes

- Les halos et les lissés sont réglés à l'œil ; les tailles, elles,
  suivent la loi du peintre Flutter **en pixels CSS** depuis le ciel V4
  (`coreRadius 4,5 + 7·z`, `displayScale`, retrait selon la distance,
  rayons portés : trou 0,10, mondes 0,028, errants 0,010).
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
  PLUS », « Le ciel souffle
  — N s », les portes « Sceller & lancer » et « Renoncer », les notes
  des lectures (« IL RESTE, REFERMÉ — RE-LISIBLE ») et la mesure du
  signal (A.L. parcourues).
- Les couleurs se mélangent comme sur un canvas 2D (aucun espace
  linéaire) : la loi du ciel Flutter, gardée.
- `window.__sky3d` expose le compteur de frames, l'œil, le ciel, le son,
  le rituel, la Symphonie, le registre (`ledger`), le dépôt des
  constellations (`corpses`) et ses feuilles (`corpse`), le dialogue des
  gardes (`guards`), la mémoire des scellés (`sealed`) pour le jugement —
  les arrêts du clavier sont `.star-key[data-index]` —
  rien ne quitte la page ; le registre seul reste sur l'appareil
  (`localStorage`, les clés du produit — `kenos.user_stats`,
  `kenos.aube_pact`, `kenos.onboarded`, `kenos.artifact_memory`,
  `kenos.corpse_guide`), et « Éteindre ce corps » efface tout.
- La chorale de fantômes tient dans `CHOIR` (`src/symphony.js`) : une
  simulation de l'éther, pas une feature. Au port, elle cède la place au
  canal temps réel — ce que le backend doit apporter est noté dans
  `docs/PORT_WEB_V4.md`.
