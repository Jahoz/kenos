// The signal's two measures (reception.dart): the distance a thought
// travelled — kilometres, then astronomical units, in the machine's French
// typography — and the drift in hours and minutes. Pinned against the
// Dart's own law: drift_seconds × 299792.458, UA from 1e8 km.
import { describe, expect, it } from 'vitest';
import { distanceLabel, frenchNumber, receptionDriftLabel } from './reception-words';

describe('the distance a thought travelled', () => {
  it('is kilometres under a hundred million — whole, parted by thousands', () => {
    expect(distanceLabel(0)).toBe('0 KM');
    expect(distanceLabel(1)).toBe('299\u202F792 KM');
    expect(distanceLabel(60)).toBe('17\u202F987\u202F547 KM');
    // The last kilometre before the scale turns (99 830 888.514 km rounds up).
    expect(distanceLabel(333)).toBe('99\u202F830\u202F889 KM');
  });

  it('is astronomical units from a hundred million kilometres — the poetic scale', () => {
    // 334 s × c = 100 130 681 km ≈ 0.67 UA: the turn, with one decimal under a hundred.
    expect(distanceLabel(334)).toBe('0.7 UA');
    expect(distanceLabel(3600)).toBe('7.2 UA');
    // From a hundred units: whole, parted by thousands.
    expect(distanceLabel(50000)).toBe('100 UA');
    expect(distanceLabel(30 * 86400)).toBe('5\u202F194 UA');
  });

  it('formats as the Dart does: whole from a hundred, one decimal otherwise, never two', () => {
    expect(frenchNumber(0)).toBe('0');
    expect(frenchNumber(7.2148)).toBe('7.2');
    // Under a hundred the decimal stays, even when it rounds up to a hundred.
    expect(frenchNumber(99.96)).toBe('100.0');
    expect(frenchNumber(187.3)).toBe('187');
    expect(frenchNumber(4213)).toBe('4\u202F213');
    expect(frenchNumber(1079252848.8)).toBe('1\u202F079\u202F252\u202F849');
  });
});

describe('the drift of a signal', () => {
  it('reads in hours and minutes — the ether counts no days here', () => {
    expect(receptionDriftLabel(0)).toBe('0 MIN');
    expect(receptionDriftLabel(14 * 60)).toBe('14 MIN');
    expect(receptionDriftLabel(3600)).toBe('1 H 00 MIN');
    expect(receptionDriftLabel(26 * 3600 + 14 * 60)).toBe('26 H 14 MIN');
    expect(receptionDriftLabel(30 * 86400 + 5 * 3600 + 7 * 60)).toBe('725 H 07 MIN');
  });
});
