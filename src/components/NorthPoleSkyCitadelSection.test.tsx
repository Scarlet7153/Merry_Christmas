import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { NorthPoleSkyCitadelSection } from './NorthPoleSkyCitadelSection';

vi.mock('./WebGLErrorBoundary', async () => {
  const actual = await vi.importActual<typeof import('./WebGLErrorBoundary')>(
    './WebGLErrorBoundary'
  );
  return {
    ...actual,
    supportsWebGL: () => false,
  };
});

describe('NorthPoleSkyCitadelSection', () => {
  it('renders clean Citadel HUD with mood toggle and removes bottom view/magic dock and sound button', () => {
    const { container } = render(<NorthPoleSkyCitadelSection />);

    expect(container.querySelector('#sky-citadel')?.className).toContain('touch-pan-y');
    expect(screen.getAllByText('THÀNH GIÁNG SINH TRÊN MÂY').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('Đêm Vọng Giáng Sinh').length).toBeGreaterThanOrEqual(1);
    expect(screen.queryByText(/Explode/i)).toBeNull();

    // Removed UI buttons stay absent
    expect(screen.queryByRole('button', { name: /Âm thanh Mây Trời/i })).toBeNull();
    expect(screen.queryByRole('button', { name: /Toàn cảnh thành Giáng Sinh/i })).toBeNull();
    expect(screen.queryByRole('button', { name: /Ngước nhìn từ cổng nguyệt quế/i })).toBeNull();
    expect(screen.queryByRole('button', { name: /Mái tuyết và ống khói cận cảnh/i })).toBeNull();
    expect(screen.queryByRole('button', { name: /Đỉnh trời nhìn xuống/i })).toBeNull();
    expect(screen.queryByRole('button', { name: /Phép màu Giáng Sinh/i })).toBeNull();

    // Cycles atmosphere on M click
    fireEvent.click(screen.getByRole('button', { name: /Đổi bầu không khí/i }));
    expect(screen.getAllByText('Cực quang Bắc Cực').length).toBeGreaterThanOrEqual(1);
  });
});
