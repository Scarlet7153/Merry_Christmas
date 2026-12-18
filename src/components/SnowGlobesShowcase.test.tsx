import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { SnowGlobesShowcase } from './SnowGlobesShowcase';

vi.mock('./WebGLErrorBoundary', async () => {
  const actual = await vi.importActual<typeof import('./WebGLErrorBoundary')>(
    './WebGLErrorBoundary'
  );
  return {
    ...actual,
    supportsWebGL: () => true,
  };
});

vi.mock('./three/SnowGlobeScene3D', () => ({
  SnowGlobeScene3D: ({
    selectedGlobeId,
    focusTick,
    autoRotate,
    onSelectGlobe,
    onContextLost,
  }: {
    selectedGlobeId: string;
    focusTick?: number;
    autoRotate?: boolean;
    onSelectGlobe: (id: string) => void;
    onContextLost?: () => void;
  }) => (
    <div
      data-testid="snow-globe-3d"
      data-selected={selectedGlobeId}
      data-focus-tick={focusTick ?? 0}
      data-auto-rotate={String(Boolean(autoRotate))}
    >
      <button type="button" onClick={() => onSelectGlobe('globe-village')}>
        Select Village Sector
      </button>
      <button type="button" onClick={() => onContextLost?.()}>
        Lose Globe Context
      </button>
    </div>
  ),
}));

describe('SnowGlobesShowcase', () => {
  it('renders unified 360° snow globe cleanly without bottom bar or narrative card, tracks 3D sector selection, and falls back on context loss', async () => {
    const user = userEvent.setup();
    render(<SnowGlobesShowcase />);

    expect(
      screen.getByRole('heading', { name: /ENCHANTED CRYSTAL SNOW GLOBE/i })
    ).toBeInTheDocument();

    expect(screen.queryByRole('button', { name: /Lắc quả cầu tuyết/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Xoay 360°/i })).not.toBeInTheDocument();
    expect(
      screen.queryByText(/Where winter castles whisper old fairy tales in golden light/i)
    ).not.toBeInTheDocument();

    const scene = await screen.findByTestId('snow-globe-3d');
    expect(scene).toHaveAttribute('data-selected', 'globe-castle');
    expect(scene).toHaveAttribute('data-auto-rotate', 'true');

    await user.click(screen.getByRole('button', { name: /Select Village Sector/i }));
    expect(scene).toHaveAttribute('data-selected', 'globe-village');
    expect(Number(scene.getAttribute('data-focus-tick'))).toBeGreaterThan(0);

    await user.click(screen.getByRole('button', { name: /Lose Globe Context/i }));
    expect(screen.queryByTestId('snow-globe-3d')).not.toBeInTheDocument();
  });
});
