import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ChristmasWishes } from './ChristmasWishes';

describe('ChristmasWishes', () => {
  it('renders verbatim heading, Vietnamese intro, and 4 luxury 3D wish cards', async () => {
    const user = userEvent.setup();
    render(<ChristmasWishes />);

    expect(
      screen.getByRole('heading', { name: /A LITTLE CHRISTMAS MAGIC FOR YOU/i })
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        /Giáng Sinh không chỉ là ánh đèn lung linh hay những món quà xinh xắn\. Đó còn là thời khắc để yêu thương, sẻ chia và trân trọng những người quan trọng trong cuộc sống\./i
      )
    ).toBeInTheDocument();

    const cards = screen.getAllByRole('button', { name: /Mở thiệp|Open card/i });
    expect(cards).toHaveLength(4);

    // Hidden interior copy buttons must not sit in tab order while closed
    const hiddenCopyButtons = screen.getAllByRole('button', {
      name: /Sao chép lời chúc|Copy wish/i,
      hidden: true,
    });
    expect(hiddenCopyButtons.every((btn) => btn.tabIndex === -1)).toBe(true);

    await user.click(cards[0]);
    const copyBtns = screen.getAllByRole('button', { name: /Sao chép lời chúc|Copy wish/i });
    expect(copyBtns.length).toBeGreaterThan(0);
    expect(copyBtns[0].tabIndex).toBe(0);
    expect(cards[0].tabIndex).toBe(-1);
  });

  it('copies wish text and shows confirmation state', async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    });

    render(<ChristmasWishes />);
    const openButtons = screen.getAllByRole('button', { name: /Mở thiệp|Open card/i });
    await user.click(openButtons[0]);

    const copyBtn = screen.getByRole('button', { name: /Sao chép lời chúc|Copy wish/i });
    await user.click(copyBtn);

    expect(writeText).toHaveBeenCalledTimes(1);
    expect(await screen.findByText(/Đã sao chép/i)).toBeInTheDocument();
  });
});
