import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { MysteryGifts } from './MysteryGifts';

vi.mock('./three/GiftBoxScene3D', () => ({
  GiftBoxScene3D: ({
    openedIds,
    onSelectGift,
  }: {
    openedIds: string[];
    onSelectGift: (id: string) => void;
  }) => (
    <div data-testid="gift-3d-stage" data-opened-count={openedIds.length}>
      <button type="button" onClick={() => onSelectGift('gift-crimson')}>
        3D Box Mock Trigger
      </button>
    </div>
  ),
}));

describe('MysteryGifts', () => {
  it('opens distinct mystery gift boxes idempotently and resets on re-wrap', async () => {
    const user = userEvent.setup();
    render(<MysteryGifts />);

    expect(screen.getByText(/Đã mở 0 \/ 4 hộp quà/i)).toBeInTheDocument();

    const trigger1 = screen.getByRole('button', { name: /Hộp Quà Nhung Đỏ/i });
    await user.click(trigger1);

    expect(screen.getByText(/Đã mở 1 \/ 4 hộp quà/i)).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent(/Bình An & Hạnh Phúc/i);
    expect(screen.getByRole('dialog', { name: /Bức thư lời chúc Giáng Sinh/i })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Đóng bức thư Giáng Sinh/i }));

    // Re-clicking already unwrapped gift keeps count at 1
    await user.click(trigger1);
    expect(screen.getByText(/Đã mở 1 \/ 4 hộp quà/i)).toBeInTheDocument();

    const trigger2 = screen.getByRole('button', { name: /Hộp Quà Lục Bảo/i });
    await user.click(trigger2);
    expect(screen.getByText(/Đã mở 2 \/ 4 hộp quà/i)).toBeInTheDocument();

    const resetBtn = screen.getByRole('button', { name: /Gói lại quà/i });
    await user.click(resetBtn);
    expect(screen.getByText(/Đã mở 0 \/ 4 hộp quà/i)).toBeInTheDocument();
  });
});
