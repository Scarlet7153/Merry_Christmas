import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ChristmasFinale } from './ChristmasFinale';

describe('ChristmasFinale', () => {
  it('renders verbatim finale wishes and fires firework/top actions', async () => {
    const user = userEvent.setup();
    const scrollSpy = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});

    render(<ChristmasFinale />);

    expect(
      screen.getByText(/WHEREVER YOU ARE, MAY THE MAGIC OF CHRISTMAS FIND YOU\./i)
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: /MERRY CHRISTMAS & HAPPY NEW YEAR!/i })
    ).toBeInTheDocument();

    const fireworkBtn = screen.getByRole('button', { name: /Thắp sáng pháo hoa vàng/i });
    await user.click(fireworkBtn);

    const backTopBtn = screen.getByRole('button', { name: /Trở về đỉnh cây thông/i });
    await user.click(backTopBtn);
    expect(scrollSpy).toHaveBeenCalled();

    scrollSpy.mockRestore();
  });
});
