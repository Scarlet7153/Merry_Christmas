import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ChristmasCountdown } from './ChristmasCountdown';

describe('ChristmasCountdown', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('displays Days, Hours, Minutes, Seconds and updates every second in real time', () => {
    vi.setSystemTime(new Date(2026, 11, 24, 23, 59, 55));
    render(<ChristmasCountdown />);

    expect(screen.getByText('Days')).toBeInTheDocument();
    expect(screen.getByText('Hours')).toBeInTheDocument();
    expect(screen.getByText('Minutes')).toBeInTheDocument();
    expect(screen.getByText('Seconds')).toBeInTheDocument();
    expect(screen.getByText('05')).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(1000);
    });

    expect(screen.getByText('04')).toBeInTheDocument();
  });

  it('shows Christmas Day celebratory status on Dec 25', () => {
    vi.setSystemTime(new Date(2026, 11, 25, 10, 30, 0));
    render(<ChristmasCountdown />);

    expect(screen.getByText(/THE MAGIC IS HERE/i)).toBeInTheDocument();
  });
});
