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
    shakeCount,
    onContextLost,
  }: {
    selectedGlobeId: string;
    shakeCount: number;
    onContextLost?: () => void;
  }) => (
    <div
      data-testid="snow-globe-3d"
      data-selected={selectedGlobeId}
      data-shake={shakeCount}
    >
      <button type="button" onClick={() => onContextLost?.()}>
        Lose Globe Context
      </button>
    </div>
  ),
}));

describe('SnowGlobesShowcase', () => {
  it('renders 3 crystal snow globe worlds, switches selection, shakes snow, and falls back on context loss', async () => {
    const user = userEvent.setup();
    render(<SnowGlobesShowcase />);

    expect(
      screen.getByRole('heading', { name: /ENCHANTED CRYSTAL SNOW GLOBES/i })
    ).toBeInTheDocument();

    const scene = await screen.findByTestId('snow-globe-3d');
    expect(scene).toHaveAttribute('data-selected', 'globe-castle');

    const villageBtn = screen.getByRole('button', { name: /Ngôi Làng Đêm Tuyết/i });
    await user.click(villageBtn);
    expect(scene).toHaveAttribute('data-selected', 'globe-village');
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
