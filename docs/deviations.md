# Deviations: where the port intentionally differs from the original

PLAN.md 4.2 and rule 10: the port keeps the original's behaviour, and every intended difference is listed here,
with the reason and who decided it. The game clock (PLAN.md 4.3) is the other one decided so far; it gets its
entry when the clock is written in Phase 4.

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
