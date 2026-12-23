import { describe, expect, it } from 'vitest';
import { resolveFullPageScrollTarget, type SectionRectSnapshot } from './useFullPageScroll';

describe('resolveFullPageScrollTarget', () => {
  const desktopSections: SectionRectSnapshot[] = [
    { id: 'hero', top: 0, bottom: 810, height: 810 },
    { id: 'countdown', top: 810, bottom: 1620, height: 810 },
    { id: 'snow-globes', top: 1620, bottom: 2430, height: 810 },
    { id: 'finale', top: 2430, bottom: 3240, height: 810 },
  ];

  it('advances cleanly one full page down and retreats cleanly one full page up', () => {
    expect(resolveFullPageScrollTarget(desktopSections, 0, 810, 1)).toEqual({
      targetIndex: 1,
      top: 810,
    });

    const scrolledAtCountdown = desktopSections.map((s) => ({
      ...s,
      top: s.top - 810,
      bottom: s.bottom - 810,
    }));
    expect(resolveFullPageScrollTarget(scrolledAtCountdown, 810, 810, 1)).toEqual({
      targetIndex: 2,
      top: 1620,
    });
    expect(resolveFullPageScrollTarget(scrolledAtCountdown, 810, 810, -1)).toEqual({
      targetIndex: 0,
      top: 0,
    });
  });

  it('returns null at top boundary scrolling up and bottom boundary scrolling down', () => {
    expect(resolveFullPageScrollTarget(desktopSections, 0, 810, -1)).toBeNull();

    const atFinale = desktopSections.map((s) => ({
      ...s,
      top: s.top - 2430,
      bottom: s.bottom - 2430,
    }));
    expect(resolveFullPageScrollTarget(atFinale, 2430, 810, 1)).toBeNull();
  });

  it('allows native scrolling inside oversized sections on short screens before paging', () => {
    const mobileTall: SectionRectSnapshot[] = [
      { id: 'hero', top: -810, bottom: 0, height: 810 },
      { id: 'countdown', top: 0, bottom: 960, height: 960 },
      { id: 'snow-globes', top: 960, bottom: 1770, height: 810 },
    ];

    // Still 150px below bottom fold -> let user scroll natively within section
    expect(resolveFullPageScrollTarget(mobileTall, 810, 810, 1)).toBeNull();

    // Once scrolled down to bottom of tall section -> next downward scroll advances to page 2
    const atBottomOfTall = mobileTall.map((s) => ({
      ...s,
      top: s.top - 150,
      bottom: s.bottom - 150,
    }));
    expect(resolveFullPageScrollTarget(atBottomOfTall, 960, 810, 1)).toEqual({
      targetIndex: 2,
      top: 1770,
    });

    // Scrolling up while scrolled 150px down inside tall section -> let user scroll back to section top first
    expect(resolveFullPageScrollTarget(atBottomOfTall, 960, 810, -1)).toBeNull();
  });
});
