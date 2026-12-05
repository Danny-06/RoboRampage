// The page's volume control (docs/deviations.md DV5): a slider at the top right of the page, outside the game, in a
// chip with a speaker icon (chips.ts). The
// original has only its own sound on/off button; the projector and the browser plugin left the level to the system.
// The setting is kept in the browser's local storage, apart from the game's saved data. Its keys stay out of the
// game: the window's key listener would otherwise get the arrow keys that move the slider.
import { setPageGain } from './audio/audio';
import { ensureChipStyle } from './chips';

const SVG = 'http://www.w3.org/2000/svg';
const SPEAKER = 'M4 9h4l5-4v14l-5-4H4z';
const WAVE_1 = 'M16 9.5a3.5 3.5 0 0 1 0 5';
const WAVE_2 = 'M18.5 7a7 7 0 0 1 0 10';

const STORAGE_KEY = 'roborampage:volume';
export const DEFAULT_VOLUME = 50;

/** Gain for a slider position of 0 to 100: squared, so the slider's middle sounds about half as loud. */
export function gainForVolume(percent: number): number {
  const v = Math.max(0, Math.min(100, percent)) / 100;
  return v * v;
}

function loadVolume(): number {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const v = raw === null ? NaN : Number(raw);
    return Number.isFinite(v) ? Math.max(0, Math.min(100, Math.round(v))) : DEFAULT_VOLUME;
  } catch {
    return DEFAULT_VOLUME;
  }
}

function saveVolume(v: number): void {
  try {
    localStorage.setItem(STORAGE_KEY, String(v));
  } catch {
    // Storage refused (private mode, quota): the level holds for this visit only.
  }
}

export function attachVolumeControl(parent: HTMLElement = document.body): () => void {
  ensureChipStyle();
  const box = document.createElement('label');
  box.id = 'volume-control';
  box.className = 'rr-chip';
  box.title = 'Volume';
  const icon = document.createElementNS(SVG, 'svg');
  icon.setAttribute('viewBox', '0 0 24 24');
  icon.setAttribute('aria-hidden', 'true');
  const slider = document.createElement('input');
  slider.type = 'range';
  slider.min = '0';
  slider.max = '100';
  slider.step = '1';
  slider.setAttribute('aria-label', 'Volume');
  const value = document.createElement('span');
  value.className = 'value';
  box.append(icon, slider, value);
  parent.appendChild(box);

  const apply = (v: number) => {
    slider.value = String(v);
    slider.style.setProperty('--level', `${v}%`);
    value.textContent = `${v}%`;
    // A speaker with no, one or two waves, or crossed out at 0.
    const waves = v === 0 ? 'M16 9l5 6M21 9l-5 6' : v < 50 ? WAVE_1 : `${WAVE_1}${WAVE_2}`;
    icon.innerHTML =
      `<path d="${SPEAKER}" fill="currentColor"/>` +
      `<path d="${waves}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>`;
    setPageGain(gainForVolume(v));
  };
  apply(loadVolume());

  const onInput = () => {
    const v = Number(slider.value);
    apply(v);
    saveVolume(v);
  };
  const keepKeys = (e: KeyboardEvent) => e.stopPropagation();
  // Gives the keys back to the game once the pointer lets go of the slider.
  const release = () => slider.blur();
  slider.addEventListener('input', onInput);
  slider.addEventListener('keydown', keepKeys);
  slider.addEventListener('keyup', keepKeys);
  slider.addEventListener('pointerup', release);
  return () => {
    slider.removeEventListener('input', onInput);
    slider.removeEventListener('keydown', keepKeys);
    slider.removeEventListener('keyup', keepKeys);
    slider.removeEventListener('pointerup', release);
    box.remove();
  };
}
