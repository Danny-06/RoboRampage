# Deviations: where the port intentionally differs from the original

PLAN.md 4.2 and rule 10: the port keeps the original's behaviour, and every intended difference is listed here,
with the reason and who decided it.

## DV1. The saved high score only goes up

- **Decided:** 3 December 2026, by the owner ("Fix the score").
- **Original:** `GameWrapper.finishGame` writes `playerHighscore = playerScore` to the `roboRampage` shared object
  at the end of every game, also when the score is lower than the saved one. The saved value is therefore the
  last game's height, not the best one. On the next game, "NEW HEIGHT RECORD!" (`GameWrapper.setPlayerScore`)
  and the game-over screen's record flag (`GameWrapper.showGameOverSequence`) compare against it, so the record
  message can appear for a height below the real best. Details: `docs/data-formats.md`, saved data.
- **Port:** `finishGame` writes `playerHighscore` only when nothing is saved yet or the score is higher than the
  saved value. Nothing else changes:
  - the record checks during play;
  - the voice line and message;
  - the game-over flag;
  - the first game's save.
- **Where:** `GameWrapper.finishGame`, one condition. Mark the line in the ported file with a comment that names
  DV1.
- **Parity tests:** a test that compares with the original's saved data (PLAN.md 4.8) must expect this
  difference after a game that scores below the record.

## DV2. Time is the game clock, not the wall clock

- **Decided:** in the plan (PLAN.md 4.3, trap 12), confirmed with the plan.
- **Original:** `getTimer`, `Timer`, `setTimeout` and `Date` follow the wall clock. Frames come at up to 60 per
  second; when the computer is slow, frames come later and timers keep wall time.
- **Port:** the runtime counts fixed ticks of 1/60 s (`game/src/runtime/clock.ts`). `getTimer`, `Timer`,
  `setTimeout` and `dateNow` (written for the game's `new Date().getTime()`) read that count. A hidden tab or a
  slow frame delays the game as a whole instead of letting timers run ahead of the frames: the loop runs at most
  4 ticks per animation frame and drops the rest (`game/src/runtime/player.ts`).
- **Where:** `game/src/flash/utils/`, `game/src/runtime/clock.ts`, `game/src/runtime/player.ts`.

## DV3. A clip off the display list does not play

- **Decided:** proposed 3 December 2026 in Phase 4, confirmed by the owner the same day.
- **Original:** a `MovieClip` keeps playing its timeline while it is not on the display list, until the garbage
  collector takes it.
- **Port:** a clip plays while it is on the stage's display list. JavaScript cannot tell when an object would have
  been collected, so the only alternatives are "never stops" or "stops when removed".
- **Effect:** none found so far. A ported class that keeps a clip off the list and relies on it advancing has to
  move it itself (`nextFrame`, `gotoAndStop`); the port map review watches for it.
