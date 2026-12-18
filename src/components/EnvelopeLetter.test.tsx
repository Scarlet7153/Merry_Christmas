import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import {
  ENVELOPE_TIMELINE_CONFIG,
  EnvelopeLetter,
  computeLetterFlightMetrics,
} from './EnvelopeLetter';

describe('EnvelopeLetter 6-step 3D timeline & state machine', () => {
  it('renders standalone props title/content with accessible open button and lock state', async () => {
    const user = userEvent.setup();
    const phases: string[] = [];

    render(
      <EnvelopeLetter
        title="Thư Gửi Bạn"
        content="Chúc bạn một mùa Giáng Sinh bình an và ngập tràn tiếng cười."
        coverTitle="Holiday Letter"
        onPhaseChange={(phase) => phases.push(phase)}
      />
    );

    const openBtn = screen.getByRole('button', { name: 'Mở thư' });
    expect(openBtn).toHaveAttribute('tabindex', '0');
    expect(openBtn).not.toBeDisabled();

    await user.click(openBtn);
    expect(phases[0]).toBe('opening');
    // Prevents overlapping clicks while timeline is running
    expect(openBtn).toBeDisabled();
    expect(openBtn).toHaveAttribute('tabindex', '-1');

    expect(screen.getByRole('heading', { name: 'Thư Gửi Bạn' })).toBeInTheDocument();
    expect(
      screen.getByText('Chúc bạn một mùa Giáng Sinh bình an và ngập tràn tiếng cười.')
    ).toBeInTheDocument();
  });

  it('computes viewport-safe responsive scale for mobile 360px and desktop screens', () => {
    expect(ENVELOPE_TIMELINE_CONFIG.flapDuration).toBe(0.6);
    expect(ENVELOPE_TIMELINE_CONFIG.slideStart).toBe(0.5);
    expect(ENVELOPE_TIMELINE_CONFIG.flyStart).toBe(1.4);
    expect(ENVELOPE_TIMELINE_CONFIG.unfoldStart).toBe(2.2);

    const mobile = computeLetterFlightMetrics(
      { left: 30, top: 200, width: 280, height: 170 },
      360,
      640
    );
    expect(mobile.targetScale).toBeGreaterThanOrEqual(1);
    expect(mobile.targetScale).toBeLessThanOrEqual(1.2);

    const desktop = computeLetterFlightMetrics(
      { left: 200, top: 300, width: 310, height: 190 },
      1440,
      900
    );
    expect(desktop.targetScale).toBeGreaterThan(1.4);
    expect(desktop.targetScale).toBeLessThanOrEqual(1.62);
  });
});
