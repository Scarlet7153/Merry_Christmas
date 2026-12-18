import { describe, expect, it } from 'vitest';
import { getChristmasCountdown } from './countdown';

describe('getChristmasCountdown', () => {
  it('computes exact remaining days, hours, minutes, seconds before Dec 25', () => {
    const now = new Date(2026, 11, 18, 0, 0, 0); // Dec 18, 2026 00:00:00 local
    const state = getChristmasCountdown(now);

    expect(state).toEqual({
      days: 7,
      hours: 0,
      minutes: 0,
      seconds: 0,
      isChristmasDay: false,
      targetYear: 2026,
    });
  });

  it('computes 1 second remaining right before midnight on Christmas Eve', () => {
    const now = new Date(2026, 11, 24, 23, 59, 59);
    const state = getChristmasCountdown(now);

    expect(state).toEqual({
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 1,
      isChristmasDay: false,
      targetYear: 2026,
    });
  });

  it('marks Christmas Day as active throughout Dec 25', () => {
    const morning = new Date(2026, 11, 25, 0, 0, 1);
    const night = new Date(2026, 11, 25, 23, 59, 59);

    expect(getChristmasCountdown(morning)).toEqual({
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      isChristmasDay: true,
      targetYear: 2026,
    });

    expect(getChristmasCountdown(night)).toEqual({
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      isChristmasDay: true,
      targetYear: 2026,
    });
  });

  it('rolls over to next year Christmas starting Dec 26', () => {
    const now = new Date(2026, 11, 26, 0, 0, 0);
    const state = getChristmasCountdown(now);

    expect(state.isChristmasDay).toBe(false);
    expect(state.targetYear).toBe(2027);
    expect(state.days).toBe(364);
  });
});
