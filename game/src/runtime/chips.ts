// The look of the page's small controls over the game: the development overlay (overlay.ts) and the volume control
// (volume.ts, docs/deviations.md DV5). Rounded, translucent "chips" at the top corners of the page; one stylesheet,
// added once. The test level puts both in its side bar instead (test-level.html).

const CSS = `
.rr-chip { position: fixed; top: 6px; z-index: 10; box-sizing: border-box; display: flex; align-items: center;
  gap: 8px; padding: 4px 10px; font: 11px/1.4 ui-monospace, Consolas, monospace; color: #e7e9ef;
  background: rgba(14, 16, 21, 0.74); border: 1px solid rgba(255, 255, 255, 0.09); border-radius: 8px;
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.35); -webkit-backdrop-filter: blur(6px); backdrop-filter: blur(6px);
  user-select: none; }
#dev-overlay { left: 6px; max-width: calc(100vw - 24px); flex-direction: column; align-items: flex-start;
  gap: 2px; pointer-events: none; }
#dev-overlay .stats { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 12px; }
#dev-overlay .stat { white-space: nowrap; color: #8e97a9; }
#dev-overlay .stat b { color: #e7e9ef; font-weight: 600; }
#dev-overlay .dot { display: inline-block; width: 7px; height: 7px; margin-right: 6px; border-radius: 50%;
  vertical-align: 0; background: #4fd67a; box-shadow: 0 0 6px #4fd67a; }
#dev-overlay .dot.slow { background: #ffb02e; box-shadow: 0 0 6px #ffb02e; }
#dev-overlay .dot.bad { background: #ff5f5f; box-shadow: 0 0 6px #ff5f5f; }
#dev-overlay .stat.bad b { color: #ff7a7a; }
#dev-overlay .error { color: #ff8a8a; white-space: pre-wrap; }
#dev-overlay .error:empty { display: none; }
#volume-control { right: 6px; cursor: default; }
#volume-control svg { flex: none; width: 16px; height: 16px; color: #c9cfdb; }
#volume-control input[type='range'] { appearance: none; -webkit-appearance: none; width: 96px; height: 4px;
  margin: 0; border-radius: 2px; outline: none; cursor: pointer;
  background: linear-gradient(to right, #ffb02e var(--level, 50%), rgba(255, 255, 255, 0.18) var(--level, 50%)); }
#volume-control input[type='range']::-webkit-slider-thumb { -webkit-appearance: none; width: 12px; height: 12px;
  border-radius: 50%; background: #fff; border: 2px solid #ffb02e; box-shadow: 0 1px 3px rgba(0, 0, 0, 0.5); }
#volume-control input[type='range']::-moz-range-thumb { width: 8px; height: 8px; border-radius: 50%;
  background: #fff; border: 2px solid #ffb02e; box-shadow: 0 1px 3px rgba(0, 0, 0, 0.5); }
#volume-control input[type='range']::-moz-range-track { background: transparent; }
#volume-control input[type='range']:focus-visible::-webkit-slider-thumb { outline: 2px solid #5ec4ff; }
#volume-control .value { min-width: 4ch; text-align: right; color: #c9cfdb; }
`;

/** Adds the chips' stylesheet to the page, once. */
export function ensureChipStyle(): void {
  if (document.getElementById('rr-chips-style')) return;
  const style = document.createElement('style');
  style.id = 'rr-chips-style';
  style.textContent = CSS;
  document.head.append(style);
}
