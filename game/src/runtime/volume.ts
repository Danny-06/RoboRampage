// The page's volume control (docs/deviations.md DV5): a slider at the top right of the page, outside the game. The
// original has only its own sound on/off button; the projector and the browser plugin left the level to the system.
// The setting is kept in the browser's local storage, apart from the game's saved data. Its keys stay out of the
// game: the window's key listener would otherwise get the arrow keys that move the slider.
import { setPageGain } from './audio/audio';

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
  const box = document.createElement('label');
  box.id = 'volume-control';
  box.title = 'Volume';
  Object.assign(box.style, {
    position: 'fixed',
    right: '6px',
    top: '4px',
    zIndex: '10',
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    padding: '2px 8px',
    font: '12px/1.4 ui-monospace, Consolas, monospace',
    color: '#fff',
    background: 'rgba(0, 0, 0, 0.6)',
    borderRadius: '3px',
    userSelect: 'none',
  });
  const name = document.createElement('span');
  name.textContent = 'Volume';
  const slider = document.createElement('input');
  slider.type = 'range';
  slider.min = '0';
  slider.max = '100';
  slider.step = '1';
  slider.style.width = '90px';
  const value = document.createElement('span');
  value.style.minWidth = '4ch';
  value.style.textAlign = 'right';
  box.append(name, slider, value);
  parent.appendChild(box);

  const apply = (v: number) => {
    slider.value = String(v);
    value.textContent = `${v}%`;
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
