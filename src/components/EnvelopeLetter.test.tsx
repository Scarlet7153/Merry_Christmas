import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import gsap from 'gsap';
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

    const { container } = render(
      <EnvelopeLetter
        title="Thư Gửi Bạn"
        content="Chúc bạn một mùa Giáng Sinh bình an và ngập tràn tiếng cười."
        coverTitle="Holiday Letter"
        onPhaseChange={(phase) => phases.push(phase)}
      />
    );

    // Front V-pocket must never carry a full rectangle border (would draw a horizontal bar across the emerging letter)
    const frontPocket = container.querySelector('[data-envelope-front="true"]');
    expect(frontPocket).not.toBeNull();
    expect(frontPocket?.className).not.toMatch(/\bborder\b/);

    // Stocking front cuff & knitted sock wrap the lower portion of the tucked envelope
    const stockingFront = container.querySelector('[data-stocking-front="true"]');
    expect(stockingFront).not.toBeNull();

    // Original 320x220 envelope preserves its aspect ratio while sitting rotated -90deg inside the stocking
    const envelopeStage = container.querySelector('[data-envelope-stage="true"]') as HTMLElement | null;
    expect(envelopeStage).not.toBeNull();
    expect(envelopeStage?.className).toContain('aspect-[320/220]');
    expect(envelopeStage?.style.transform).toContain('rotate(-90deg)');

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

  it('keeps portal visible while closing and drops inline letter z-index before re-entering the V-pocket', async () => {
    const user = userEvent.setup();
    const phases: string[] = [];

    render(
      <EnvelopeLetter
        title="Giáng Sinh An Lành"
        content="Lời chúc ấm áp đêm Noel."
        onPhaseChange={(phase) => phases.push(phase)}
      />
    );

    const openBtn = screen.getByRole('button', { name: 'Mở thư' });
    await user.click(openBtn);

    // Fast-forward active GSAP timelines to completion so state transitions cleanly to 'opened'
    await act(async () => {
      gsap.globalTimeline.getChildren(false, false, true).forEach((tl) => tl.progress(1));
    });

    expect(phases).toContain('opened');

    const closeBtn = screen.getByRole('button', { name: 'Đóng bức thư' });
    await user.click(closeBtn);

    expect(phases).toContain('closing');
    const dialog = screen.getByRole('dialog', { name: /Giáng Sinh An Lành/i, hidden: true });
    const overlay = dialog.parentElement;
    expect(overlay?.className).not.toContain('invisible');
    expect(overlay?.className).toContain('pointer-events-none');
  });

  it('computes viewport-safe responsive scale for mobile 360px and desktop screens', () => {
    expect(ENVELOPE_TIMELINE_CONFIG.extractDuration).toBe(0.56);
    expect(ENVELOPE_TIMELINE_CONFIG.flapDuration).toBe(0.6);
    expect(ENVELOPE_TIMELINE_CONFIG.slideStart).toBe(0.5);
    expect(ENVELOPE_TIMELINE_CONFIG.flyStart).toBe(1.4);
    expect(ENVELOPE_TIMELINE_CONFIG.unfoldStart).toBe(2.2);

    const mobile = computeLetterFlightMetrics(
      { left: 30, top: 200, width: 280, height: 170 },
      360,
      640
    );
    expect(mobile.targetScale).toBe(1);

    const desktop = computeLetterFlightMetrics(
      { left: 200, top: 300, width: 310, height: 190 },
      1440,
      900
    );
    expect(desktop.targetScale).toBeCloseTo(1.18, 2);
    expect(desktop.startScale).toBeGreaterThanOrEqual(0.55);
  });
});
