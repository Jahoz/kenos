// The signal's two measures (reception.dart): the drift as the ether
// counts it, and the distance a thought travelled at the speed of the
// void — kilometres, then astronomical units when it gets huge. Machine
// typography, French formatting (the narrow non-breaking space between
// thousands). The sheet is French for everyone (reception_sheet.dart
// never calls the voice): these words are never translated.

/** reception.dart, distanceKm: drift_seconds × c, in kilometres. */
const LIGHT_KM_PER_SECOND = 299792.458;
/** reception.dart, distanceLabel: expressed in astronomical units from here. */
const AU_KM = 1.496e8;
/** reception.dart, _fr: from a hundred, the number is whole and parted by thousands. */
const WHOLE_FROM = 100;

/**
 * reception.dart, `_fr` — a number as the machine writes it: whole and
 * parted by thousands (the narrow non-breaking space, U+202F) from a
 * hundred; under it, no decimal when it is whole, one otherwise.
 */
export function frenchNumber(value: number): string {
  if (value >= WHOLE_FROM) {
    return Math.round(value).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '\u202F');
  }
  return Number.isInteger(value) ? value.toFixed(0) : value.toFixed(1);
}

/** Reception.distanceLabel — "187 UA" or "4 213 KM": the poetic distance of a drift. */
export function distanceLabel(driftSeconds: number): string {
  const km = driftSeconds * LIGHT_KM_PER_SECOND;
  if (km >= 1.0e8) return `${frenchNumber(km / AU_KM)} UA`;
  return `${frenchNumber(km)} KM`;
}

/** Reception.driftLabel — "26 H 14 MIN": the real, human drift time, hours and minutes. */
export function receptionDriftLabel(driftSeconds: number): string {
  const hours = Math.trunc(driftSeconds / 3600);
  const minutes = Math.trunc((driftSeconds % 3600) / 60);
  if (hours === 0) return `${minutes} MIN`;
  return `${hours} H ${String(minutes).padStart(2, '0')} MIN`;
}
