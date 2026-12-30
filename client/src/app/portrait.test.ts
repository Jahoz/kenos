// The portrait guard against the product's (portrait_guard.dart,
// app_layout.dart: phoneLandscapeMaxHeight = 480).
import { describe, expect, it } from 'vitest';
import { PHONE_LANDSCAPE_MAX_HEIGHT, lyingFlat } from './portrait';

describe('the portrait guard', () => {
  it('the line is where the product drew it — 480', () => {
    expect(PHONE_LANDSCAPE_MAX_HEIGHT).toBe(480);
  });

  it('a phone held upright is welcome', () => {
    expect(lyingFlat(390, 844)).toBe(false);
    expect(lyingFlat(412, 915)).toBe(false);
  });

  it('a tablet or a desktop in landscape is welcome — the ether is not a phone', () => {
    expect(lyingFlat(1024, 768)).toBe(false);
    expect(lyingFlat(1280, 800)).toBe(false);
    expect(lyingFlat(1920, 1080)).toBe(false);
    // A tall landscape window, at the line and past it.
    expect(lyingFlat(844, 480)).toBe(false);
    expect(lyingFlat(900, 500)).toBe(false);
  });

  it('a held phone lying flat meets the veil', () => {
    expect(lyingFlat(844, 390)).toBe(true);
    expect(lyingFlat(915, 412)).toBe(true);
    expect(lyingFlat(844, 479)).toBe(true);
  });

  it('a square window is neither — a window, not a posture', () => {
    expect(lyingFlat(600, 600)).toBe(false);
    expect(lyingFlat(400, 400)).toBe(false);
  });
});
