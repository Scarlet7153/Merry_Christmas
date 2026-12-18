import type { CountdownState } from '../types/christmas';

const MS_PER_SECOND = 1000;
const MS_PER_MINUTE = MS_PER_SECOND * 60;
const MS_PER_HOUR = MS_PER_MINUTE * 60;
const MS_PER_DAY = MS_PER_HOUR * 24;

/**
 * Computes the remaining time until the next Christmas Day (Dec 25 00:00:00 local).
 * Throughout Dec 25 itself, marks `isChristmasDay: true` with zeroed counters.
 */
export function getChristmasCountdown(now: Date = new Date()): CountdownState {
  const year = now.getFullYear();
  const month = now.getMonth();
  const day = now.getDate();

  if (month === 11 && day === 25) {
    return {
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      isChristmasDay: true,
      targetYear: year,
    };
  }

  const targetYear = month === 11 && day > 25 ? year + 1 : year;
  const target = new Date(targetYear, 11, 25, 0, 0, 0, 0);
  const diff = Math.max(0, target.getTime() - now.getTime());

  const days = Math.floor(diff / MS_PER_DAY);
  const hours = Math.floor((diff % MS_PER_DAY) / MS_PER_HOUR);
  const minutes = Math.floor((diff % MS_PER_HOUR) / MS_PER_MINUTE);
  const seconds = Math.floor((diff % MS_PER_MINUTE) / MS_PER_SECOND);

  return {
    days,
    hours,
    minutes,
    seconds,
    isChristmasDay: false,
    targetYear,
  };
}
