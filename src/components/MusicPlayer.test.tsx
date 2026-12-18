import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { christmasAudio } from '../audio/christmasAudio';
import { MusicPlayer } from './MusicPlayer';

describe('MusicPlayer', () => {
  beforeEach(async () => {
    christmasAudio.pause();
    await christmasAudio.setTrack('jingle-bells');
    christmasAudio.setVolume(0.55);
  });

  afterEach(() => {
    cleanup();
    christmasAudio.pause();
    vi.restoreAllMocks();
  });

  it('auto-plays Jingle Bells on mount and toggles pause/resume & Music Box drawer controls', async () => {
    render(<MusicPlayer />);

    const pauseBtn = await screen.findByRole('button', { name: /Tạm dừng nhạc Giáng Sinh/i });
    expect(pauseBtn).toHaveAttribute('aria-pressed', 'true');
    expect(christmasAudio.getState().trackId).toBe('jingle-bells');
    expect(screen.getByText(/Jingle Bells \(Music Box\)/i)).toBeInTheDocument();

    fireEvent.click(pauseBtn);
    const playBtn = await screen.findByRole('button', { name: /Phát nhạc Giáng Sinh/i });
    expect(playBtn).toHaveAttribute('aria-pressed', 'false');
    expect(christmasAudio.getState().isPlaying).toBe(false);

    fireEvent.click(playBtn);
    const resumedBtn = await screen.findByRole('button', { name: /Tạm dừng nhạc Giáng Sinh/i });
    expect(resumedBtn).toHaveAttribute('aria-pressed', 'true');

    const settingsBtn = screen.getByRole('button', { name: /Cài đặt âm thanh/i });
    fireEvent.click(settingsBtn);

    const drawerHeading = await screen.findByText(/Holiday Music Box/i);
    expect(drawerHeading).toBeInTheDocument();
    const drawer = drawerHeading.closest('.rounded-2xl');
    expect(drawer).not.toBeNull();
    expect(drawer).toHaveClass('bg-[#061121]');
    expect(drawer).not.toHaveClass('bg-[#071426]/96');

    const slider = screen.getByRole('slider', { name: /^Âm lượng$/i });
    fireEvent.change(slider, { target: { value: '0.72' } });
    await waitFor(() => {
      expect(christmasAudio.getState().volume).toBeCloseTo(0.72, 2);
    });

    const silentNightBtn = screen.getByRole('button', { name: /Silent Night \(Celesta\)/i });
    fireEvent.click(silentNightBtn);
    await waitFor(() => {
      expect(christmasAudio.getState().trackId).toBe('silent-night');
    });
  });

  it('unlocks suspended AudioContext cleanly when unlockAudio runs', async () => {
    render(<MusicPlayer />);

    await waitFor(() => {
      expect(christmasAudio.getState().isPlaying).toBe(true);
    });

    const unlocked = await christmasAudio.unlockAudio();
    expect(unlocked).toBe(true);
  });
});
