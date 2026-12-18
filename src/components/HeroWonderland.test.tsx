import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { HeroWonderland } from './HeroWonderland';

vi.mock('./WebGLErrorBoundary', async () => {
  const actual = await vi.importActual<typeof import('./WebGLErrorBoundary')>(
    './WebGLErrorBoundary'
  );
  return {
    ...actual,
    supportsWebGL: () => true,
  };
});

vi.mock('./three/HeroScene3D', () => ({
  HeroScene3D: ({
    openedGiftIds = [],
    onToggleGift,
    onContextLost,
    onSceneReady,
  }: {
    openedGiftIds?: string[];
    onToggleGift?: (gift: {
      id: string;
      titleVi: string;
      wishVi: string;
      wishEn: string;
      accentHex: string;
      pos: [number, number, number];
      scale: [number, number, number];
      rot: number;
      boxColor: string;
      ribbonColor: string;
      isVelvet: boolean;
    }) => void;
    onContextLost?: () => void;
    onSceneReady?: () => void;
  }) => (
    <div data-testid="hero-3d-canvas" data-opened-count={openedGiftIds.length}>
      <button type="button" onClick={() => onSceneReady?.()}>
        Signal Scene Ready
      </button>
      <button
        type="button"
        onClick={() =>
          onToggleGift?.({
            id: 'tree-gift-royal-crimson',
            titleVi: 'Hộp Nhung Đỏ Hoàng Gia',
            wishVi: 'Chúc gia đình luôn quây quần bên ánh lửa ấm áp.',
            wishEn: 'Warm hearth and joyful laughter.',
            accentHex: '#F6E29D',
            pos: [-2.56, -2.26, 0.92],
            scale: [0.74, 0.58, 0.72],
            rot: 0.36,
            boxColor: '#8B0000',
            ribbonColor: '#D4AF37',
            isVelvet: true,
          })
        }
      >
        Click 3D Tree Gift
      </button>
      <button type="button" onClick={() => onContextLost?.()}>
        Trigger Context Lost
      </button>
    </div>
  ),
}));

describe('HeroWonderland', () => {
  it('renders required luxury Christmas copy and triggers CTA callback', async () => {
    const user = userEvent.setup();
    const onExploreClick = vi.fn();

    render(<HeroWonderland onExploreClick={onExploreClick} />);
    await user.click(screen.getByRole('button', { name: /Signal Scene Ready/i }));

    expect(screen.getByRole('heading', { name: /MERRY CHRISTMAS/i })).toBeInTheDocument();
    expect(
      screen.getByText(/May Your Christmas Be Filled With Magic, Love & Happiness/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Chúc bạn một mùa Giáng Sinh an lành, ấm áp và tràn ngập hạnh phúc\./i)
    ).toBeInTheDocument();

    const cta = screen.getByRole('button', { name: /OPEN YOUR CHRISTMAS GIFT/i });
    await user.click(cta);
    expect(onExploreClick).toHaveBeenCalledTimes(1);
  });

  it('opens interactive tree base gifts via 3D click or Hero button and displays gift blessing', async () => {
    const user = userEvent.setup();
    render(<HeroWonderland onExploreClick={vi.fn()} />);
    await user.click(screen.getByRole('button', { name: /Signal Scene Ready/i }));

    const openGiftBtn = screen.getByRole('button', { name: /Mở quà dưới gốc cây \(0\/15\)/i });
    await user.click(openGiftBtn);

    expect(screen.getByText(/Quà gốc cây · 1\/15/i)).toBeInTheDocument();
    expect(screen.getByText(/Hộp Nhung Đỏ Hoàng Gia/i)).toBeInTheDocument();
    expect(screen.getByTestId('hero-3d-canvas')).toHaveAttribute('data-opened-count', '1');

    // Closing the crimson letter automatically closes the opened 3D gift box
    await user.click(screen.getByRole('button', { name: /Đóng thông điệp hộp quà/i }));
    expect(screen.getByTestId('hero-3d-canvas')).toHaveAttribute('data-opened-count', '0');

    // Clicking a 3D gift box opens it, and clicking the same box toggles it closed cleanly
    await user.click(screen.getByRole('button', { name: /Click 3D Tree Gift/i }));
    expect(screen.getByTestId('hero-3d-canvas')).toHaveAttribute('data-opened-count', '1');
    await user.click(screen.getByRole('button', { name: /Click 3D Tree Gift/i }));
    expect(screen.getByTestId('hero-3d-canvas')).toHaveAttribute('data-opened-count', '0');
  });

  it('holds Hero text hidden until HeroScene3D signals first frame readiness', async () => {
    const user = userEvent.setup();
    const onExploreClick = vi.fn();
    render(<HeroWonderland onExploreClick={onExploreClick} />);

    const heading = screen.getByRole('heading', { name: /MERRY CHRISTMAS/i });
    expect(heading).toHaveStyle({ opacity: '0' });

    await user.click(screen.getByRole('button', { name: /Signal Scene Ready/i }));
    const cta = await screen.findByRole('button', { name: /OPEN YOUR CHRISTMAS GIFT/i });
    await user.click(cta);
    expect(onExploreClick).toHaveBeenCalledTimes(1);
  });

  it('swaps cleanly to fallback when WebGL context is lost at runtime', async () => {
    const user = userEvent.setup();
    render(<HeroWonderland onExploreClick={vi.fn()} />);

    expect(await screen.findByTestId('hero-3d-canvas')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Trigger Context Lost/i }));

    expect(screen.queryByTestId('hero-3d-canvas')).not.toBeInTheDocument();
  });
});
