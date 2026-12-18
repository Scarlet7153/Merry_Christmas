import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ChristmasLetterPopup } from './ChristmasLetterPopup';

describe('ChristmasLetterPopup', () => {
  it('renders only close actions inside the crimson Christmas letter and closes on button or Escape', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();

    render(
      <ChristmasLetterPopup
        isOpen
        badgeText="Quà gốc cây · 1/15"
        title="Hộp Nhung Đỏ Hoàng Gia"
        wishVi="Chúc bạn một mùa Giáng Sinh an lành và ấm áp."
        wishEn="Warm hearth and joyful laughter."
        onClose={onClose}
      />
    );

    const dialog = screen.getByRole('dialog', { name: /Bức thư lời chúc Giáng Sinh/i });
    expect(dialog).toBeInTheDocument();
    expect(dialog.className).toContain('#A30E14');
    expect(screen.getByText(/Thư Chúc Giáng Sinh/i)).toBeInTheDocument();
    expect(screen.getByText(/Hộp Nhung Đỏ Hoàng Gia/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Gói/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Mở thêm|tiếp theo/i })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /^Đóng thư$/i }));
    expect(onClose).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: /Đóng bức thư Giáng Sinh/i }));
    expect(onClose).toHaveBeenCalledTimes(2);

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(3);
  });
});
