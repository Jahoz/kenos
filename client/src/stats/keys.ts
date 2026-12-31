// The keys a body keeps on its device — named once, erased together.
//
// The product's eleven (local_echo_store.dart's eraseAll, plus
// salon_anchor_store.dart's own): the crossing of the Seuil, the demo's
// anonymous id, the sealed stars, the demo's signals, the three guide
// veils, the ledger, the read scars, the pact, the salon anchors. The
// port adds three of its own: the memory of artifacts — erased with the
// body since dérive 6 (the Dart forgot it, against CLAUDE.md's promise
// that everything goes) —, the signals this device already counted, and
// the first sky's tutorial (state/tutorial.ts, 31/12): a body learns the
// sky once; erased with the body, the next one learns again.
//
// Nothing else is a body's: the shell's two keys (`kenos.install.*`,
// app/shell.ts) outlive a body on purpose — the bar was dismissed for
// this screen, not for this stranger.

export const ONBOARDED_KEY = 'kenos.onboarded';
export const UID_KEY = 'kenos.uid';
export const SEALED_KEY = 'kenos.sealed_echoes';
export const RECEPTIONS_KEY = 'kenos.receptions';
export const FREQ_GUIDE_KEY = 'kenos.freq_guide';
export const CORPSE_GUIDE_KEY = 'kenos.corpse_guide';
export const EYE_GUIDE_KEY = 'kenos.eye_guide';
export const STATS_KEY = 'kenos.user_stats';
export const READ_SCARS_KEY = 'kenos.read_scars';
export const PACT_KEY = 'kenos.aube_pact';
export const SALON_ANCHORS_KEY = 'kenos.salon_anchors';
// artifact_memory.dart and local_echo_store.dart: what the Exquisite
// Corpse keeps on the device — erased with the body (dérive 6).
export const ARTIFACT_MEMORY_KEY = 'kenos.artifact_memory';
// The port's own: the signals this device already received. A signal
// left for later comes back at every load — it pulses again, it is not
// received twice. Erased with the body.
export const COUNTED_KEY = 'kenos.counted_signals';
// The port's own, the third: the first sky's tutorial, seen once by a body.
export const TUTORIAL_KEY = 'kenos.tutorial';

/** Every key « ÉTEINDRE CE CORPS » takes — the single list the whole client erases by. Erasing an absent key does nothing. */
export const BODY_KEYS: readonly string[] = Object.freeze([
  ONBOARDED_KEY,
  UID_KEY,
  SEALED_KEY,
  RECEPTIONS_KEY,
  FREQ_GUIDE_KEY,
  CORPSE_GUIDE_KEY,
  EYE_GUIDE_KEY,
  STATS_KEY,
  READ_SCARS_KEY,
  PACT_KEY,
  SALON_ANCHORS_KEY,
  // The port's three.
  ARTIFACT_MEMORY_KEY,
  COUNTED_KEY,
  TUTORIAL_KEY,
]);
