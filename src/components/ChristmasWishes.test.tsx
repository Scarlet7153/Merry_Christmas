import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { christmasAudio } from '../audio/christmasAudio';
import { ChristmasWishes } from './ChristmasWishes';
import {
  DEFAULT_HEARTH_SETTINGS,
  computeBulbVisualState,
} from './fireplace/fireplaceConfig';
import { exportFireplacePostcardPng } from './fireplace/exportFireplaceCard';

describe('ChristmasWishes ("Bên Lò Sưởi Ấm")', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('renders frameless fireplace scene with locked default settings, triggers crackle on view, and removes editable controls', async () => {
    const user = userEvent.setup();
    const crackleSpy = vi.spyOn(christmasAudio, 'setFireCrackle');
    const { container } = render(<ChristmasWishes />);

    expect(
      screen.getByRole('heading', { name: /A LITTLE CHRISTMAS MAGIC FOR YOU/i })
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        /Giáng Sinh không chỉ là ánh đèn lung linh hay những món quà xinh xắn\. Đó còn là thời khắc để yêu thương, sẻ chia và trân trọng những người quan trọng trong cuộc sống\./i
      )
    ).toBeInTheDocument();

    expect(container.querySelector('[data-fireplace-backdrop="true"]')).not.toBeNull();
    expect(container.querySelector('[data-hearth-dock="true"]')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Đuổi màu' })).toBeNull();
    expect(screen.queryByRole('button', { name: /Lưu thiệp PNG/i })).toBeNull();

    expect(container.querySelector('[data-neon-sign="true"]')).toHaveTextContent(
      'Giáng Sinh An Lành'
    );
    expect(container.querySelectorAll('[data-led-bulb="true"]')).toHaveLength(30);

    // IntersectionObserver mock in setup fires intersecting=true -> starts firewood crackling
    expect(crackleSpy).toHaveBeenCalledWith(DEFAULT_HEARTH_SETTINGS.fireIntensity, true);

    const stockings = screen.getAllByRole('button', { name: /Mở thiệp/i });
    expect(stockings).toHaveLength(4);

    // Hidden interior copy buttons must not sit in tab order while modal is closed
    const hiddenCopyButtons = screen.getAllByRole('button', {
      name: /Sao chép lời chúc/i,
      hidden: true,
    });
    expect(hiddenCopyButtons.every((btn) => btn.tabIndex === -1)).toBe(true);

    // Open first stocking -> opens parchment letter modal with Prev/Next & signature
    await user.click(stockings[0]);
    expect(screen.getByText(/Người Giữ Lò Sưởi/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Thư sau/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Thư trước/i })).toBeInTheDocument();

    const copyBtn = screen.getByRole('button', { name: /^Sao chép lời chúc$/i });
    expect(copyBtn.tabIndex).toBe(0);
  });

  it('copies wish text, navigates Prev/Next, celebrates on 4/4 opened letters, and closes cleanly', async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    });

    const { container } = render(<ChristmasWishes />);
    const openButtons = screen.getAllByRole('button', { name: /Mở thiệp/i });
    await user.click(openButtons[0]);

    const copyBtn = screen.getByRole('button', { name: /^Sao chép lời chúc$/i });
    await user.click(copyBtn);

    expect(writeText).toHaveBeenCalledTimes(1);
    expect(await screen.findByText(/Đã sao chép/i)).toBeInTheDocument();

    // Navigate through all remaining 3 letters via Next button -> triggers 4/4 celebration
    const nextBtn = screen.getByRole('button', { name: /Thư sau/i });
    await user.click(nextBtn);
    await user.click(nextBtn);
    await user.click(nextBtn);

    expect(await screen.findByText(/Bốn Lá Thư Đã Mở ✦/i)).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent(/Bốn lá thư Giáng Sinh đã mở trọn vẹn/i);
    expect(container.querySelectorAll('[data-stocking-opened-badge="true"]')).toHaveLength(4);

    // Close modal cleanly via close button
    await user.click(screen.getByRole('button', { name: /Đóng bức thư/i }));
    const overlay = screen.getByRole('dialog', { hidden: true }).parentElement;
    expect(overlay?.className).toContain('pointer-events-none');
  });

  it('computes 5 LED modes accurately and safely handles PNG export invocation', () => {
    for (const mode of ['chase', 'twinkle', 'wave', 'rainbow', 'warm'] as const) {
      const b = computeBulbVisualState(3, 30, 1.5, mode, 1.2, 1.1);
      expect(b.color.length).toBeGreaterThan(0);
      expect(b.opacity).toBeGreaterThan(0);
      expect(b.glowRadius).toBeGreaterThan(0);
    }

    // Ensures export function guards canvas cleanly in jsdom without throwing
    const result = exportFireplacePostcardPng(DEFAULT_HEARTH_SETTINGS, ['wish-red-velvet'], new Date(), false);
    expect(result === null || typeof result === 'string').toBe(true);
  });

  it('responds only on click/keyboard (not hover) without text popups, randomly showing hearts or angry claw scratches', async () => {
    const user = userEvent.setup();
    const purrSpy = vi.spyOn(christmasAudio, 'playCatPurr').mockImplementation(() => {});
    const angrySpy = vi.spyOn(christmasAudio, 'playCatAngry').mockImplementation(() => {});
    const randomSpy = vi.spyOn(Math, 'random');

    const { container } = render(<ChristmasWishes />);

    const cat = screen.getByRole('button', { name: /Chạm vào chú mèo bên lò sưởi/i });
    expect(cat).toHaveAttribute('data-cat-reaction', 'idle');
    expect(cat).toHaveAttribute('data-cat-purring', 'false');
    expect(cat).toHaveAttribute('data-cat-angry', 'false');
    expect(cat).toHaveAttribute('data-pet-count', '0');

    // Hovering must not trigger petting reaction or text chips
    await user.hover(cat);
    expect(cat).toHaveAttribute('data-cat-reaction', 'idle');
    expect(cat).toHaveAttribute('data-pet-count', '0');
    expect(purrSpy).not.toHaveBeenCalled();
    expect(angrySpy).not.toHaveBeenCalled();
    expect(screen.queryByText(/Vuốt ve bé mèo/i)).toBeNull();
    expect(screen.queryByText(/Meoww/i)).toBeNull();

    // Love outcome (random < 0.5): spawns SVG hearts & purr sound, zero text overlay
    randomSpy.mockReturnValue(0.2);
    await user.click(cat);
    expect(cat).toHaveAttribute('data-cat-reaction', 'love');
    expect(cat).toHaveAttribute('data-cat-purring', 'true');
    expect(cat).toHaveAttribute('data-cat-angry', 'false');
    expect(cat).toHaveAttribute('data-pet-count', '1');
    expect(purrSpy).toHaveBeenCalledWith('tap');
    expect(container.querySelectorAll('[data-cat-heart="true"]')).toHaveLength(5);
    expect(container.querySelector('[data-cat-scratch="true"]')).toBeNull();
    expect(screen.queryByText(/Meoww/i)).toBeNull();
    expect(screen.queryByText(/Purr/i)).toBeNull();

    // Angry outcome (random >= 0.5): angry expression + claw scratch marks + hiss SFX, zero text
    randomSpy.mockReturnValue(0.8);
    await user.keyboard('{Enter}');
    expect(cat).toHaveAttribute('data-cat-reaction', 'angry');
    expect(cat).toHaveAttribute('data-cat-angry', 'true');
    expect(cat).toHaveAttribute('data-cat-purring', 'false');
    expect(cat).toHaveAttribute('data-pet-count', '2');
    expect(angrySpy).toHaveBeenCalledTimes(1);
    expect(container.querySelector('[data-cat-scratch="true"]')).not.toBeNull();
    expect(container.querySelectorAll('[data-cat-heart="true"]')).toHaveLength(0);
  });
});
