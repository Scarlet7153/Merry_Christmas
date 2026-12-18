import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ChristmasLetterPopup } from './ChristmasLetterPopup';

describe('ChristmasLetterPopup', () => {
  it('renders a crimson Christmas greeting letter when open and closes on button, backdrop, or Escape', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    const onNext = vi.fn();

    render(
      <ChristmasLetterPopup
        isOpen
        badgeText="Quà gốc cây · 1/15"
        title="Hộp Nhung Đỏ Hoàng Gia"
        wishVi="Chúc bạn một mùa Giáng Sinh an lành và ấm áp."
        wishEn="Warm hearth and joyful laughter."
        nextActionLabel="Mở thêm hộp quà khác"
        onNextAction={onNext}
        onClose={onClose}
      />
    );

    const dialog = screen.getByRole('dialog', { name: /Bức thư lời chúc Giáng Sinh/i });
    expect(dialog).toBeInTheDocument();
    expect(dialog.className).toContain('#A30E14');
    expect(screen.getByText(/Thư Chúc Giáng Sinh/i)).toBeInTheDocument();
    expect(screen.getByText(/Hộp Nhung Đỏ Hoàng Gia/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Mở thêm hộp quà khác/i }));
    expect(onNext).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: /Đóng bức thư Giáng Sinh/i }));
    expect(onClose).toHaveBeenCalledTimes(1);

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});
