import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { LowerWonderlandBackdrop } from './LowerWonderlandBackdrop';
import { SnowGarlandDivider } from './SnowGarlandDivider';

describe('LowerWonderlandBackdrop & SnowGarlandDivider', () => {
  it('renders layered non-interactive alpine, spotlight, and constellation backdrop elements', () => {
    const { container } = render(<LowerWonderlandBackdrop />);
    const root = container.firstElementChild as HTMLElement | null;

    expect(root).not.toBeNull();
    expect(root).toHaveAttribute('aria-hidden', 'true');
    expect(root).toHaveClass('pointer-events-none');
    expect(container.querySelectorAll('svg').length).toBeGreaterThanOrEqual(4);
  });

  it('supports distinct aurora, crimson, and gold divider color moods', () => {
    const { container: cAurora } = render(<SnowGarlandDivider tone="aurora" showLights />);
    const { container: cCrimson } = render(<SnowGarlandDivider tone="crimson" showLights />);
    const { container: cGold } = render(<SnowGarlandDivider tone="gold" showLights={false} />);

    expect(cAurora.firstElementChild).toHaveAttribute('aria-hidden', 'true');
    expect(cCrimson.querySelectorAll('ellipse').length).toBeGreaterThan(0);
    expect(cCrimson.querySelectorAll('radialGradient').length).toBe(4);
    expect(cGold.querySelectorAll('ellipse').length).toBe(0);
  });
});
