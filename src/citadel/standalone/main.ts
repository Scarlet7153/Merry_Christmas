import { NorthPoleSkyCitadelEngine } from '../NorthPoleSkyCitadelEngine';
import { CITADEL_MOODS, type CitadelStateSnapshot, type CitadelViewId } from '../types';

const canvasHost = document.getElementById('citadel-canvas');
const moodLabelEl = document.getElementById('hud-mood-label');
const moodBtn = document.getElementById('btn-mood');
const moodBtnText = document.getElementById('btn-mood-text');
const audioBtn = document.getElementById('btn-audio');
const audioBtnText = document.getElementById('btn-audio-text');
const magicBtn = document.getElementById('btn-magic');
const viewButtons = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-view]'));

if (canvasHost) {
  const prefersReduced =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  const syncHud = (snapshot: CitadelStateSnapshot) => {
    const moodCfg = CITADEL_MOODS[snapshot.mood];
    if (moodLabelEl) moodLabelEl.textContent = moodCfg.name;
    if (moodBtnText) moodBtnText.textContent = moodCfg.name;
    if (audioBtnText) {
      audioBtnText.textContent = snapshot.muted ? 'Âm thanh: Đang tắt' : 'Âm thanh: Đang bật';
    }
    magicBtn?.classList.toggle('active', snapshot.magicActive);
    viewButtons.forEach((btn) => {
      const vid = Number(btn.dataset.view);
      btn.classList.toggle('active', vid === snapshot.view);
    });
  };

  const engine = new NorthPoleSkyCitadelEngine(canvasHost, {
    embedded: false,
    reducedMotion: Boolean(prefersReduced),
    onStateChange: syncHud,
  });

  syncHud(engine.getSnapshot());

  moodBtn?.addEventListener('click', () => {
    engine.cycleMood();
  });

  audioBtn?.addEventListener('click', () => {
    engine.toggleMute();
  });

  magicBtn?.addEventListener('click', () => {
    engine.triggerMagic();
  });

  viewButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const vid = Number(btn.dataset.view) as CitadelViewId;
      if (vid >= 1 && vid <= 4) {
        engine.setView(vid);
      }
    });
  });

  window.addEventListener('keydown', (e) => {
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
    if (e.key === '1') engine.setView(1);
    else if (e.key === '2') engine.setView(2);
    else if (e.key === '3') engine.setView(3);
    else if (e.key === '4') engine.setView(4);
    else if (e.key === 'm' || e.key === 'M') engine.cycleMood();
    else if (e.code === 'Space') {
      e.preventDefault();
      engine.triggerMagic();
    }
  });
}
