import { describe, expect, it } from 'vitest';
import { pulse, type KenosPulse, type Vibrate } from './haptics';

function spy(): { asked: (number | number[])[]; vibrate: Vibrate } {
  const asked: (number | number[])[] = [];
  return {
    asked,
    vibrate: (pattern) => {
      asked.push(pattern);
      return true;
    },
  };
}

const ESSENTIAL: readonly KenosPulse[] = ['holdStart', 'holdComplete', 'reveal', 'burn', 'intercepted', 'signal', 'seal', 'launch'];
const DECORATIVE: readonly KenosPulse[] = ['holdBeat', 'themePick', 'waveEmit'];

describe('the haptic vocabulary', () => {
  it('eleven pulses, one meaning each', () => {
    expect([...ESSENTIAL, ...DECORATIVE]).toHaveLength(11);
  });

  it('the essential pulses survive a reduced motion', () => {
    for (const name of ESSENTIAL) {
      const hand = spy();
      pulse(name, true, hand.vibrate);
      expect(hand.asked, name).toHaveLength(1);
    }
  });

  it('the decorative and repetitive ones stop', () => {
    for (const name of DECORATIVE) {
      const hand = spy();
      pulse(name, true, hand.vibrate);
      expect(hand.asked, name).toHaveLength(0);
    }
  });

  it('without the reduction, every pulse is asked', () => {
    for (const name of [...ESSENTIAL, ...DECORATIVE]) {
      const hand = spy();
      pulse(name, false, hand.vibrate);
      expect(hand.asked, name).toHaveLength(1);
    }
  });

  it('mourning and launch carry their second tap', () => {
    const mourning = spy();
    pulse('burn', false, mourning.vibrate);
    expect(mourning.asked[0]).toEqual([40, 200, 10]);
    const mourningCalm = spy();
    pulse('burn', true, mourningCalm.vibrate);
    expect(mourningCalm.asked[0]).toBe(40);

    const launch = spy();
    pulse('launch', false, launch.vibrate);
    expect(launch.asked[0]).toEqual([10, 140, 18]);
    const launchCalm = spy();
    pulse('launch', true, launchCalm.vibrate);
    expect(launchCalm.asked[0]).toBe(10);
  });
});
