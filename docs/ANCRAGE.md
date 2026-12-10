# KENOS — l'ancre du dossier

> L'ancre de départ du dossier, posée le 2026-12-10 (chantier 30e52860,
> tâche 58d13a49). Elle dit à qui Kenos sert et ce qu'il fait, puis tend
> les fils vers le corpus : le moyeu que le studio relit avant tout
> confiage. Rien ici n'est nouveau — tout est déjà dit dans le dépôt ;
> ce fichier tient les fils ensemble, rien d'autre. Il bouge si
> l'intention bouge ; le journal vit ailleurs
> ([`MILESTONE_LOG.md`](../MILESTONE_LOG.md)).

## À qui Kenos sert

À deux gestes humains, pas à un public à engager :

- **Se décharger** — formuler une pensée qu'on ne dit nulle part (aveu,
  doute, peur, gratitude), la sceller, la lâcher dans un éther anonyme.
  Elle sera lue une seule fois au monde, par une seule personne, puis
  se dissoudra. Sans profil, sans like, sans trace sociale : la
  décharge, pas la performance.
- **Être le témoin** — tenir l'étoile d'un inconnu trois secondes pour
  recevoir sa confidence, et seulement la recevoir. Après la brûlure,
  une trace d'une ligne peut remonter vers l'auteur ; le silence est
  aussi une réponse.

La friction est le produit : appui de 3 s, fenêtre de lecture de 10 s,
lecture unique. Rien ici ne se consomme frénétiquement — c'est voulu.

## Ce que Kenos fait

- **L'éther** — une carte cosmique à parallaxe (le Voyage), pas un feed.
  Les échos des autres y sont des étoiles ; les siens dérivent scellés —
  même leur auteur ne les relit plus.
- **L'écho** — confidence chiffrée sur l'appareil (AES-256-GCM, clé
  éphémère : l'Ether Seal — un dump de la base ne contient que du
  chiffré). Lecture atomique (`FOR UPDATE SKIP LOCKED`) : deux humains
  sur la même étoile à la même seconde, un seul gagne.
- **La trace** — la seule réponse possible : une ligne, ≤ 140 caractères,
  one-shot, fenêtre de 10 min après lecture. Voir = brûler, chez
  l'auteur aussi. Pas de fil, pas de réponse à la réponse.
- **Le ciel curatorisé** — anneaux (cadavres exquis à l'aveugle, nés
  salons derrière une porte), artefacts (poèmes du domaine public,
  crédités, une lune), vestiges (éclats de culture permanents,
  multilingues). Le lexique est loi : [`CLAUDE.md`](../CLAUDE.md).
- **Zéro identité** — auth anonyme silencieuse, aucun compte lisible.
  La Braise change d'appareil sans créer de compte ; l'ancien corps
  s'éteint pour toujours.
- **La garde** — la douleur n'est pas un délit : le soin vit sur
  l'appareil (garde douce), seule la trace est lue par l'éther (plancher
  illicite, jamais la censure du vécu), et le pacte de l'Aube se signe
  en entrant.

Les interdits canoniques — ROSE réservé à la destruction, le contenu
utilisateur jamais traduit, le client jamais en contact de la table
`echoes` — vivent dans [`CLAUDE.md`](../CLAUDE.md) et
[`AGENTS.md`](../AGENTS.md) : loi, pas coutume.

## Où relire

| Pour relire | Où |
|---|---|
| La loi — lexique du ciel, sécurité, commandes | [`CLAUDE.md`](../CLAUDE.md) |
| Le produit en une page — démo, branchement réel, qualité | [`README.md`](../README.md) |
| La vision d'origine (2026-08, archivée) | [`docs/MANIFESTE_V2.md`](MANIFESTE_V2.md) |
| La feuille de route vivante — tensions, incréments | [`docs/ROADMAP_V3.md`](ROADMAP_V3.md) |
| Le journal — fait, stop conditions | [`MILESTONE_LOG.md`](../MILESTONE_LOG.md) |
| Le modèle de menace, les frontières de l'Ether Seal | [`docs/SECURITY.md`](SECURITY.md) |
| Le graphe de providers, les ADR | [`docs/ARCHITECTURE.md`](ARCHITECTURE.md) |
| Le kit de lancement — semis, prod-check, diffusion | [`docs/LAUNCH_KIT.md`](LAUNCH_KIT.md) |

## État au jour de l'ancre (2026-12-10)

Le dossier naît au studio maintenant ; le produit, lui, vit déjà —
l'ancre dit l'état réel, pas le stade du dossier.

- **Lancé le 09/11** — semis du matin, prod-check du kit ; PWA sur
  kenos-lemon.vercel.app, prod monitorée verte au 29–30/11 (J+22 au
  journal).
- **Geste ouvert : la lettre Z/T/C** — Show HN / presse n'est pas
  parti ; la diffusion attend la décision d'Hugo (PEE-22 derrière elle).
- **Geste ouvert : l'animation persistante** — « Problème d'animation
  persiste sur kenos » (main du studio, 09/12) ; le balayage CCC-04
  ([`docs/ANIMATION_SWEEP_CCC-04.md`](ANIMATION_SWEEP_CCC-04.md)) n'avait
  pas reproduit le saut — le diagnostic reste à faire.

## Ce que cette ancre débloque

Les tâches suivantes se confient contre cette intention — à semer par
le coureur, la main tranche :

1. la décision sur la lettre Z/T/C, puis son geste de diffusion
   ([`docs/LAUNCH_KIT.md`](LAUNCH_KIT.md) §§ 4–6) ;
2. le diagnostic du saut d'animation persistant (CCC-04 a fermé ce
   qu'il pouvait fermer sans reproduction) ;
3. la suite de la feuille de route vivante
   ([`docs/ROADMAP_V3.md`](ROADMAP_V3.md)) — les incréments et tensions
   ouverts y vivent.
