// The Observatory's words, as the Dart writes them
// (lib/features/observatory/presentation — observatory_screen.dart,
// guardian_gate_sheet.dart, vestige_module_screen.dart, ledger_csv.dart).
// French only, by law: the guardian's screens never wore the voice. The
// port's own sentences — the ones the Dart never said — are marked so
// below. Every word goes in by textContent.

// The threshold (guardian_gate_sheet.dart) and the screen's phases
// (observatory_screen.dart).
export const OBSERVATORY_WORDS = Object.freeze({
  title: "L'OBSERVATOIRE",
  epigraph: "L'astronome ne lit aucun message.\nIl compte les étoiles.",
  eclats: 'LES ÉCLATS',
  refresh: 'RAFRAÎCHIR',
  close: 'Fermer',
  loading: 'CHARGEMENT…',
  skyWithdraws: 'LE CIEL SE DÉROBE',
  crossAgain: 'FRANCHIR À NOUVEAU',
  silent: "L'ÉTHER EST ENCORE SILENCIEUX",
  search: 'RECHERCHER',
  gateTitle: 'LE SEUIL DU GARDIEN',
  gateAria: "Seuil du gardien de l'observatoire",
  emailLabel: 'COURRIEL DU GARDIEN',
  emailHint: 'gardien@…',
  passwordLabel: 'MOT DE PASSE',
  passwordHint: 'le long secret',
  cross: 'FRANCHIR LE SEUIL',
  busy: '…',
  refused: 'LE SEUIL REFUSE CES MOTS.',
  unreachable: 'LE SEUIL EST INTROUVABLE — LE CIEL SE DÉROBE.',
  closeThreshold: 'FERMER LE SEUIL',
});

// The nine panels (observatory_screen.dart, _ledger).
export const LEDGER_WORDS = Object.freeze({
  state: "L'ÉTAT DU CIEL",
  spectrum: (days: number): string => `LE SPECTRE — ${days} JOURS`,
  grid: 'LA GRILLE DES SECTEURS',
  gridNote: "Chaque cellule : la densité d'un secteur du ciel.",
  moon: 'LA LUNE CONTRE LA LUNE',
  moonNote: 'Trente jours contre les trente précédents.',
  census: "L'ÂGE DE LA DÉRIVE",
  forms: 'LES FORMES À LA DÉRIVE',
  reports: 'LES SIGNALEMENTS',
  noSignal: 'Aucun signal — le ciel est tranquille.',
  reportsNote:
    'Le gardien lit le poème dans le ciel public, à la position donnée — jamais ici. Retrancher est un geste humain.',
  derived: 'CE QUE LES FORMES DISENT',
  nothingOfAnyone: 'Ces formes ne disent rien de personne.',
  archive: 'ARCHIVER LE REGISTRE',
  archived: 'LE REGISTRE EST ARCHIVÉ.',
  copied: 'LE REGISTRE EST COPIÉ — IL VIT DANS TON PRESSE-PAPIERS.',
  see: 'VOIR DANS LE CIEL',
  retract: 'RETRANCHER',
  retractTitle: 'RENVOYER CE POÈME AU VIDE ?',
  retractBody:
    "Il quittera l'éther, ses lignes et ses signaux avec lui. Aucun compteur ne décide — ton œil seul a lu.",
  // The Dart's typo (VIVER), corrected.
  letLive: 'LE LAISSER VIVRE',
  retractFailed: 'LE CIEL SE DÉROBE — RETRANCHER À NOUVEAU.',
});

// The sower (vestige_module_screen.dart).
export const SOWER_WORDS = Object.freeze({
  title: "LE SEMEUR D'ÉCLATS",
  reread: (count: number): string => `À RELIRE — ${count}`,
  verified:
    "Vérifiés deux fois par le semeur. Rien n'est public avant ton geste — publier fait entrer l'éclat dans le ciel français, pour toujours.",
  // The same sentence without its promise: said when the harvest's
  // verification is not known to be true.
  unverified:
    "Rien n'est public avant ton geste — publier fait entrer l'éclat dans le ciel français, pour toujours.",
  noProposals: "Aucun éclat en attente — le ciel attend une moisson.",
  publishAll: 'TOUT PUBLIER',
  publish: 'PUBLIER DANS LE CIEL',
  discard: 'ÉCARTER',
  sow: 'SEMER — DEMANDER UNE MOISSON',
  sowButton: (count: number): string => `SEMER ${count} ÉCLATS`,
  themeHint: "thème — ex. étymologies grecques, l'océan de nuit",
  themeAria: 'Le thème de la moisson',
  // The theme the Dart hands the engine when the field is empty.
  defaultTheme: 'astronomie, étymologies, micro-histoires',
  library: (count: number): string => `LA BIBLIOTHÈQUE — ${count}`,
  libraryNote:
    "Ce que le ciel sert aux voyageurs. Retirer ne détruit pas : l'éclat quitte le ciel, la culture reste.",
  libraryEmpty: 'La bibliothèque est vide — publie un premier éclat.',
  retired: ' · RETIRÉ',
  retire: 'RETIRER DU CIEL',
  restore: 'REMETTRE AU CIEL',
  eclatFailed: "LE CIEL SE DÉROBE — L'ÉCLAT ATTEND ENCORE.",
  // The phase's own word, and the one every other failure says.
  skyWithdraws: 'LE CIEL SE DÉROBE.',
});

// What a sowing pass came back with (vestige_module_screen.dart, _sow).
export const SOW_WORDS = Object.freeze({
  passing: 'LE SEMEUR PASSE…',
  sown: (count: number): string => `${count} ÉCLATS ATTENDENT TA LECTURE.`,
  unconfigured: "LA CLÉ N'EST PAS SÉMÉE — AJOUTE VESTIGE_AI_KEY AUX SECRETS.",
  forbidden: "LE SEUIL N'Y VOIT PAS DE GARDIEN.",
  empty: 'LE SEMEUR N\'A RIEN TROUVÉ — CHANGE LE THÈME.',
  demo: 'DÉMO : UN ÉCLAT EN CONSERVE ATTEND TA LECTURE.',
  ai: "LE SEMEUR A TRÉBUCHÉ — L'IA N'A PAS RÉPONDU.",
  rpc: "L'ÉTHER A REFUSÉ LES PROPOSITIONS.",
  refused: 'LE CIEL A REFUSÉ LA MOISSON.',
});

// The port's own sentences — the Dart never said them. Each answers a
// drift of the plan (docs/PORT_WEB_V4.md §10.3).
export const PORT_WORDS = Object.freeze({
  // S7: the ether keeps no list of echo reports — only their count.
  echoReportsHonest: "L'éther ne garde aucune liste des signalements d'écho — seulement leur nombre.",
  // S7: the seven counters the bars never drew, summed over the window.
  measures: (days: number): string => `LES MESURES — ${days} JOURS`,
  measuresNote: 'Sept compteurs que les barres ne dessinent pas, sommés sur la fenêtre.',
  // A revoked rank (KENOS_FORBIDDEN): the threshold, and why.
  revoked: "LE SEUIL N'Y VOIT PAS DE GARDIEN.",
  // A lost session (KENOS_UNAUTHENTICATED): the Dart's own two words.
  sessionLost: 'LE CIEL SE DÉROBE — FRANCHIR À NOUVEAU.',
});
