import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { christmasAudio } from '../audio/christmasAudio';
import { MusicPlayer } from './MusicPlayer';

describe('MusicPlayer', () => {
  beforeEach(() => {
    christmasAudio.pause();
    christmasAudio.setVolume(0.55);
  });

  afterEach(() => {
    cleanup();
    christmasAudio.pause();
  });

  it('starts paused with Jingle Bells selected and toggles play/pause & drawer controls on click', async () => {
    const user = userEvent.setup();
    render(<MusicPlayer />);

    expect(christmasAudio.getState().trackId).toBe('jingle-bells');

    const playBtn = screen.getByRole('button', { name: /Phát nhạc Giáng Sinh/i });
    expect(playBtn).toHaveAttribute('aria-pressed', 'false');

    await user.click(playBtn);
    const pauseBtn = await screen.findByRole('button', { name: /Tạm dừng nhạc Giáng Sinh/i });
    expect(pauseBtn).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText(/Jingle Bells \(Music Box\)/i)).toBeInTheDocument();

    const expandBtn = screen.getByRole('button', { name: /Cài đặt âm thanh/i });
    await user.click(expandBtn);

    const volumeSlider = screen.getByRole('slider', { name: /Âm lượng/i });
    fireEvent.change(volumeSlider, { target: { value: '0.8' } });
    expect(christmasAudio.getState().volume).toBeCloseTo(0.8, 2);
  });
});
