import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { christmasAudio } from '../audio/christmasAudio';
import { MusicPlayer } from './MusicPlayer';

describe('MusicPlayer', () => {
  beforeEach(async () => {
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue(undefined);
    vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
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
    expect(screen.getByText(/^Jingle Bells$/i)).toBeInTheDocument();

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

    expect(screen.getByText('55%')).toBeInTheDocument();
    expect(screen.getByText(/Playing/i)).toBeInTheDocument();

    const sfxBtn = screen.getByRole('button', { name: /Tắt hiệu ứng chuông/i });
    fireEvent.click(sfxBtn);
    expect(screen.getByRole('button', { name: /Bật hiệu ứng chuông/i })).toBeInTheDocument();

    const slider = screen.getByRole('slider', { name: /^Âm lượng$/i });
    fireEvent.change(slider, { target: { value: '0.72' } });
    await waitFor(() => {
      expect(christmasAudio.getState().volume).toBeCloseTo(0.72, 2);
      expect(screen.getByText('72%')).toBeInTheDocument();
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

  it('starts playback on the very first button click or page click when browser blocks initial autoplay', async () => {
    const playMock = vi.spyOn(HTMLMediaElement.prototype, 'play');
    playMock.mockRejectedValueOnce(new DOMException('Autoplay blocked', 'NotAllowedError'));

    render(<MusicPlayer />);

    const blockedBtn = await screen.findByRole('button', {
      name: /Chạm để bật nhạc Giáng Sinh/i,
    });
    expect(blockedBtn).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByText(/Bật Jingle Bells/i)).toBeInTheDocument();

    // First single click starts playback directly (never needs pause->play twice)
    fireEvent.click(blockedBtn);
    const activeBtn = await screen.findByRole('button', { name: /Tạm dừng nhạc Giáng Sinh/i });
    expect(activeBtn).toHaveAttribute('aria-pressed', 'true');
    expect(christmasAudio.getState().awaitingUnlock).toBe(false);
  });
});
