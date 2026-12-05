import { describe, expect, it } from 'vitest';
import {
  MAX_KEPT,
  NAME_KEY,
  STORAGE_KEY,
  addHighscore,
  cleanName,
  lastName,
  loadHighscores,
  type HighscoreStorage,
} from '../../src/services/highscores';

function memory(initial: Record<string, string> = {}): HighscoreStorage & { data: Record<string, string> } {
  const data = { ...initial };
  return {
    data,
    getItem: (k) => (k in data ? data[k] : null),
    setItem: (k, v) => {
      data[k] = v;
    },
  };
}

const day = new Date('2026-12-05T12:00:00Z');

describe('local high scores', () => {
  it('starts empty, also when the stored table is unreadable', () => {
    expect(loadHighscores(memory())).toEqual([]);
    expect(loadHighscores(memory({ [STORAGE_KEY]: '{oops' }))).toEqual([]);
    expect(loadHighscores(memory({ [STORAGE_KEY]: '{"a":1}' }))).toEqual([]);
    expect(loadHighscores(null)).toEqual([]);
  });

  it('keeps every score, best first, with its name and date', () => {
    const s = memory();
    expect(addHighscore(200, 'Ann', day, s).index).toBe(0);
    expect(addHighscore(374, '', day, s).index).toBe(0);
    expect(addHighscore(100, 'Bo', day, s).index).toBe(2);
    expect(loadHighscores(s)).toEqual([
      { score: 374, name: '', date: '2026-12-05T12:00:00.000Z' },
      { score: 200, name: 'Ann', date: '2026-12-05T12:00:00.000Z' },
      { score: 100, name: 'Bo', date: '2026-12-05T12:00:00.000Z' },
    ]);
  });

  it('puts an equal score after the one set earlier', () => {
    const s = memory();
    addHighscore(150, 'first', day, s);
    const { list, index } = addHighscore(150, 'second', day, s);
    expect(index).toBe(1);
    expect(list.map((e) => e.name)).toEqual(['first', 'second']);
  });

  it('drops invalid entries it finds in storage', () => {
    const s = memory({
      [STORAGE_KEY]: JSON.stringify([{ score: 5, name: 'ok', date: 'x' }, { score: 'no' }, null, 7]),
    });
    expect(loadHighscores(s)).toEqual([{ score: 5, name: 'ok', date: 'x' }]);
  });

  it('keeps at most MAX_KEPT scores; one below a full table is not kept', () => {
    const s = memory();
    for (let i = 0; i < MAX_KEPT; i++) addHighscore(1000 - i, '', day, s);
    expect(addHighscore(0, '', day, s).index).toBe(-1);
    expect(loadHighscores(s)).toHaveLength(MAX_KEPT);
    expect(addHighscore(2000, '', day, s).index).toBe(0);
    expect(loadHighscores(s)).toHaveLength(MAX_KEPT);
  });

  it('cleans and remembers the name', () => {
    expect(cleanName('  Robo   \n Me  ')).toBe('Robo Me');
    expect(cleanName('x'.repeat(30))).toHaveLength(20);
    const s = memory();
    expect(lastName(s)).toBe('');
    addHighscore(10, '  Dee ', day, s);
    expect(s.data[NAME_KEY]).toBe('Dee');
    expect(lastName(s)).toBe('Dee');
    addHighscore(11, '', day, s);
    expect(lastName(s)).toBe('');
  });
});
