# KENOS — la v1 « écrivains et poètes »

> Décision d'Hugo posée le 2026-12-15, consignée telle quelle le même
> jour : avant tout envoi de recrutement, améliorer le produit pour la
> cible écrivains/poètes, sur trois axes. Le texte qui suit est le sien —
> on le corrige à la source, on ne le paraphrase pas. La loi qu'il doit
> respecter vit dans [`CLAUDE.md`](../CLAUDE.md) (lexique du ciel) ; le
> vécu, au [`MILESTONE_LOG.md`](../MILESTONE_LOG.md).

Tension de fond : un écrivain cherche des lecteurs et une reconnaissance ;
Kenos offre un seul lecteur, anonyme, sans retour. La v1 ne trahit pas le
geste, elle donne à cette cible ce que son monde attend : une forme qui
oblige, un retour d'écrivain, une œuvre qui survit sans noms.

## 1. La contrainte — la porte d'entrée des écrivains

- Existe déjà : poème du lundi, constellations (cadavre exquis, salon par
  lien), limite 280 caractères, intentions (apaiser/confier/éclairer).
- Changement minimal :
  - Le lundi devient un rendez-vous d'écriture nommé : le poème de la
    semaine propose trois gestes — continuer un vers, répondre au poème,
    déposer librement. Le prompt est daté, archivé, rejouable pendant la
    lune.
  - La constellation passe en première ligne pour cette cible : c'est le
    geste d'atelier, il doit se voir avant les territoires.
  - Un mode atelier par lien (le salon existant) présenté comme tel aux
    animateurs : un anneau par groupe, refermé en artefact.
- Risque : transformer Kenos en plateforme de défis. Garde-fou : une seule
  contrainte par semaine, pas de classement, pas de gagnant.
- Mesure cohorte : part des dépôts du lundi liés au prompt,
  constellations ouvertes et refermées.

## 2. Le retour — la trace d'écrivain

- Existe déjà : réceptions (durée de dérive, distance), trace d'une ligne
  140 caractères dans les 10 minutes, silence possible.
- Changement minimal :
  - Mettre la réception dans la promesse, dès la vitrine : « tu sauras
    qu'on t'a lu ». Aujourd'hui la vitrine et le formulaire disent « aucun
    retour » : c'est la contradiction à corriger en premier, c'est de la
    copie, pas du code.
  - Guider la trace sans la forcer : trois amorces au choix du lecteur —
    l'image qui m'est restée / le vers qui résonne / je te laisse mon
    silence. Pas de critique, pas de note, pas de fil.
  - Montrer à l'auteur un état d'attente honnête : son étoile pulse, et le
    délai médian de lecture de la cohorte est dit, pas caché.
- Risque : réintroduire la validation. Garde-fou : une seule trace, pas de
  réponse possible, pas de compteur public.
- Mesure cohorte : part d'échos lus sous 48 h, part de traces laissées,
  retour le lundi suivant des auteurs ayant reçu une trace vs les autres.

## 3. La trace qui reste — l'anthologie de la lune

- Existe déjà : constellations refermées lisibles une lune, reliquaire
  personnel (7 objets), vestiges relisibles, liste des poèmes passés sur la
  vitrine.
- Changement minimal :
  - Une page publique « la lune de janvier » : les artefacts refermés du
    mois, les poèmes semés, les dates — aucun nom, aucun écho intime,
    seulement ce qui était fait pour durer.
  - Le reliquaire devient racontable : « ce que tu as lu laisse une
    cicatrice de sept jours » est déjà écrit sur la vitrine, il doit se
    voir dans l'app au moment du burn.
  - À la fin de la cohorte, un artefact collectif de clôture : la
    constellation des quatre lundis, offerte aux participants comme preuve
    du passage.
- Risque : créer une archive qui contredit l'éphémère. Garde-fou : seuls
  les artefacts collectifs et les poèmes du domaine public durent ;
  l'intime brûle toujours.
- Mesure cohorte : artefacts consultés, reliquaires remplis, part des
  participants présents à la clôture.

## Où elle en est — posé le 2026-12-15 par l'agent (pas la parole d'Hugo)

Trois points touchent une loi écrite du dépôt ; ils attendent l'arbitrage
d'Hugo avant toute construction :

1. **La trace qui reste** (axe 3). Arbitrage du 2026-09-16 — V3.54 « les
   lunes passées », migration `20260917100000_past_moons.sql` : l'éther
   oublie même ses plus beaux poèmes ; la vitrine nomme les poètes et les
   lundis, jamais les poèmes. Un artefact vit une lune, collectif ou non.
   Ce qui dure déjà : le reliquaire — local, sept objets, au-delà de la
   lune.
2. **La constellation des quatre lundis** (axe 3). Un anneau ouvert plus
   de 7 jours retourne au vide ; il ferme à 4–7 lignes, une par main.
3. **Le délai médian de lecture** (axe 2). Il suppose assez de lectures
   pour être dit sans mentir par omission — la plupart des échos ne sont
   jamais lus.

Deux mesures ne se prennent pas telles quelles : « reliquaires remplis »
(local par loi — aucun octet ne quitte l'appareil) et « dépôts liés au
prompt » (marquer un écho intime, c'est des métadonnées sur un acte
intime). Le « prompt daté, archivé » n'a pas de place dans le backlog du
lundi (poète, titre, nature, 4–7 vers, date de sortie) : une v0 sans
schéma porte l'invitation aux trois gestes.

Premier chantier livré sous cette décision : la promesse dit vrai (règle
01 du Seuil et de la vitrine, souffle du Miroir, « gratuit » dans le hero —
FR et EN).
