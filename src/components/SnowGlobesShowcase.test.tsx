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
    shakeCount,
    autoRotate,
    onContextLost,
  }: {
    selectedGlobeId: string;
    focusTick?: number;
    shakeCount: number;
    autoRotate?: boolean;
    onContextLost?: () => void;
  }) => (
    <div
      data-testid="snow-globe-3d"
      data-selected={selectedGlobeId}
      data-focus-tick={focusTick ?? 0}
      data-shake={shakeCount}
      data-auto-rotate={String(Boolean(autoRotate))}
    >
      <button type="button" onClick={() => onContextLost?.()}>
        Lose Globe Context
      </button>
    </div>
  ),
}));

describe('SnowGlobesShowcase', () => {
  it('renders unified 360° snow globe, switches viewpoints, toggles auto-rotate, shakes snow, and falls back on context loss', async () => {
    const user = userEvent.setup();
    render(<SnowGlobesShowcase />);

    expect(
      screen.getByRole('heading', { name: /ENCHANTED CRYSTAL SNOW GLOBE/i })
    ).toBeInTheDocument();

    const scene = await screen.findByTestId('snow-globe-3d');
    expect(scene).toHaveAttribute('data-selected', 'globe-castle');
    expect(scene).toHaveAttribute('data-auto-rotate', 'false');

    const rotateBtn = screen.getByRole('button', { name: /Xoay 360°/i });
    await user.click(rotateBtn);
    expect(scene).toHaveAttribute('data-auto-rotate', 'true');

    const villageBtn = screen.getByRole('button', { name: /Ngôi Làng Đêm Tuyết/i });
    await user.click(villageBtn);
    expect(scene).toHaveAttribute('data-selected', 'globe-village');
    expect(scene).toHaveAttribute('data-auto-rotate', 'false');
    expect(Number(scene.getAttribute('data-focus-tick'))).toBeGreaterThan(0);
    expect(
      await screen.findByText(/Warm hearthlight glowing softly beneath midnight snow/i)
    ).toBeInTheDocument();

    const shakeBtn = screen.getByRole('button', { name: /Lắc quả cầu tuyết/i });
    await user.click(shakeBtn);
    expect(Number(scene.getAttribute('data-shake'))).toBeGreaterThan(0);

    await user.click(screen.getByRole('button', { name: /Lose Globe Context/i }));
    expect(screen.queryByTestId('snow-globe-3d')).not.toBeInTheDocument();
  });
});
