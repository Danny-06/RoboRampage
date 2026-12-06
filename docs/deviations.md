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
- **Where:** `GameWrapper.finishGame`, one condition, marked DV1 in the file. **In the code since 5 December 2026**
  (decided on 3 December, but the code had kept the original's write until then). It sits inside DV8's check, so a
  game that saves no scores writes no record at all.
- **Checked** (5 December, in memory, with the real record put back and the save replaced by a counter):
  - saved 500, game 100: stays 500;
  - saved 50, game 100: 100;
  - nothing saved, game 100: 100;
  - a cheat game, saved 50, game 100: stays 50.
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
- **Effect found in Phase 6 (batch 2):** `EffectsManager` measures the frame rate with `new Date().getTime()` and
  turns the particle effects off for the rest of the game when it stays under 40. On the game clock it always reads
  60, so the port never turns them off. In the original, a slow machine loses its particles.
- **Effect found in Phase 6 (batch 5):** `Statistics` times the session (`new Date()`) and the seconds with each
  weapon in hand (a 1 s `Timer`) on the game clock, so on a slow machine they count less than wall time. Nothing
  shows it: they go only to the portal's tracking, which the port drops.

## DV3. A clip off the display list does not play

- **Decided:** proposed 3 December 2026 in Phase 4, confirmed by the owner the same day.
- **Original:** a `MovieClip` keeps playing its timeline while it is not on the display list, until the garbage
  collector takes it.
- **Port:** a clip plays while it is on the stage's display list. JavaScript cannot tell when an object would have
  been collected, so the only alternatives are "never stops" or "stops when removed".
- **Effect:** none found so far. A ported class that keeps a clip off the list and relies on it advancing has to
  move it itself (`nextFrame`, `gotoAndStop`); the port map review watches for it.

## DV4. No page scripts and no helper SWF for the mouse wheel

- **Decided:** proposed 3 December 2026 in Phase 5, waiting for the owner.
- **Original:** the game asks the hosting web page for mouse-wheel events through `ExternalInterface`
  (`MacMouseWheelHandler`, `MouseScrollDispatcher`: page scripts injected by the SWF) and listens for global mouse
  events from a helper SWF over `LocalConnection` (`ru.etcs` `GlobalMouse`). In the standalone projector neither
  is there: `ExternalInterface.available` is false and the helper SWF is not shipped, so the game uses Flash's own
  `MouseEvent.MOUSE_WHEEL` alone.
- **Port:** `ExternalInterface.available` is false, so the game takes the standalone branch, as in the
  projector. The page scripts and the helper SWF are not carried over. The browser's wheel events reach the stage
  as `MOUSE_WHEEL` with a delta of 3 per notch, with the sign of the browser's delta (`game/src/runtime/input.ts`).
- **Effect:** none expected: the browser page does not scroll under the game (trap 18), so the page scripts have
  nothing left to do. A wheel with fine steps (touchpads) gives a whole notch per event.

## DV5. A volume slider on the page

- **Decided:** asked for by the owner, 5 December 2026, in Phase 5 ("the volume is too high").
- **Original:** the game has only its own sound on/off button. The projector and the browser plugin leave the
  level to the system.
- **Port:** a slider at the top right of the page, outside the game's stage, sets a gain after everything the
  game plays (`game/src/runtime/volume.ts`, `setPageGain` in `game/src/runtime/audio/audio.ts`). The level is
  squared (the middle of the slider is a quarter of the gain), starts at 50 % and is kept in the browser's local
  storage under `roborampage:volume`, apart from the game's saved data. The game's own sound button is unchanged.
  The slider keeps its arrow keys from the game.
- **Effect:** the game sounds as in the original at 100 %. In a window exactly as wide as it is tall, the slider
  sits over the top right of the stage, where the weapon bar is.

## DV6. A local high-score box instead of the portal's

- **Decided:** asked for by the owner, 5 December 2026 ("implement GameServices.showHighscores"): save scores
  too, and always let the player add an optional name, with the date.
- **Original:** the game calls the Miniclip portal (`services.showHighscores`, `services.saveHighscore`). The portal
  loads its own online box from the web over the game's `Highscores` screen, which shows the "PREPARING" graphic,
  and dispatches `HighscoreEvent.CLOSE` when the box closes; the game then goes back to the main menu. The box is
  not part of the game, and offline it never appears (the projector stays on "PREPARING",
  `docs/reference-run.md`). Scores were tied to the player's portal login.
- **Port:** `GameServices` (`game/src/services/MiniclipGameManager.ts`) shows a box of its own over the stage
  (`game/src/services/highscoreBox.ts`), drawn in the game on the page additions' layer (`game/src/ui/`, see DV7) in
  the HUD's font. After a game it shows the height reached and a name field (optional; the last name typed is
  already in it, selected); SAVE or Enter adds the score and shows the table. HIGH SCORES on the menu shows the table: the top ten with name, height and date, the
  new score highlighted, and shown under the ten when it is lower. The table view has a second tab with the awards
  (DV11). CLOSE (or Enter, Space, Escape) dispatches `HighscoreEvent.CLOSE` on the
  next tick, as the game expects. The scores stay in the browser's local storage (`game/src/services/highscores.ts`,
  `docs/data-formats.md`); nothing leaves the page. The level argument is ignored: there is one table.
  - The name is typed into an invisible page input laid over the drawn field (`game/src/ui/textEntry.ts`), so the
    keyboard layout, accents, paste and a phone's keyboard all work; the field draws its text, caret and selection.
    Its keys stay out of the game. On the test level, whose stage takes input only with the focus, the input counts
    as the stage, so the box's buttons take the first click.
- **Effect:** after game over and from the menu, the game goes on as with the portal's box. The look of the box is
  new: there is no reference for it.

## DV7. DEBUG LEVEL and SETTINGS in place of the portal buttons

- **Decided:** asked for by the owner, 5 December 2026 ("Remove the buttons download wallpapers and play more
  games", add "Debug Level" and a settings button).
- **Original:** the main menu has DOWNLOAD WALLPAPERS (a zip on miniclip.com) and PLAY MORE GAMES (miniclip.com),
  next to HIGH SCORES. In the port they opened nothing (`navigateToURL` is a stub).
- **Port:** both keep their art and take new labels and jobs. Each state of each button keeps the layers of its
  background art (those the size of the hit shape: three in the up and over states, two in the pressed state); its
  old label is replaced by one in the HUD's font (the art's label font, QTypeSquare Black
  Majuscles, has only the capitals its own labels use: no V for LEVEL), on two lines where one is too wide, as the
  menu's own HIGH SCORES. The menu's click handlers on them are taken off. DEBUG LEVEL opens the test level (`test-level.html`, `docs/test-level.md`), and SETTINGS opens the
  settings box (DV8). On the test level the first button is NORMAL GAME and goes back; the panel's header has a
  "Normal game" link too. The menu's own code is unchanged: `game/src/extras/extras.ts` does this once for each
  menu that shows.
- **All the page's additions are drawn in the game** (on the owner's word, 6 December; before, they were page
  HTML laid over the canvas): these buttons, the settings box and cheat menu (DV8), the badges, MAIN MENU (DV10)
  and the high-score box (DV6). They are display objects on the game's own stage, built with its display classes
  (`game/src/ui/`: SimpleButtons, so they get over and down states and the hand cursor as the game's buttons do),
  on one layer kept on top. A click on them stops at that layer, so it does not reach the game: it neither fires,
  nor resumes a paused game, nor scrolls weapons. `window.__rrUi` lists them for the smoke tests.
- **Effect:** the menu has the same buttons in the same places, with the game's own art; only their words (and
  the words' font) are new.

## DV8. Settings and cheat mode; no scores from cheat games or the test level

- **Decided:** asked for by the owner, 5 December 2026: a setting to hide the MINICLIP text during play, and
  cheats (god mode, infinite ammunition, jetpack; then filling health and the top weapon level) behind a button
  in the game. The game must say that the mode is on, and games with cheats must not register scores.
- **Original:** no settings and no cheats. The MINICLIP logo (the top layer's `miniclip`) is on the stage on the
  menus and in the game.
- **Port:** `game/src/extras/`:
  - **Settings box:** SETTINGS on the menu. It has two switches, kept in the browser's local storage under
    `roborampage:settings` (`{ hideMiniclip, cheats }`, `settings.ts`):
    - "Hide MINICLIP logo in game" hides the logo while a game is in progress; the menus keep it.
    - "Cheat mode".
  - **In a game started in cheat mode:**
    - A CHEATS button sits left of the pause button. It opens a small menu and pauses the game with the game's own
      pause; closing it resumes, and the game's own resume (a click on its PAUSED
      screen, the pause button) closes it.
    - The menu has three switches: god mode (RoboMe takes no damage), endless ammunition, and an infinite
      jetpack.
    - It has two actions: fill health, and every weapon to level 4 (through the guns' own `upgradeToLevel`,
      with one message instead of a voice per step).
    - The switches hold from game to game for the visit, and are applied after every frame (`cheats.ts`, shared
      with the test level's panel).
  - **The badge:** "CHEATS ON · NO SCORES" shows under the energy bar while cheat mode is on, on the menu and in
    the game.
  - **Test level badge:** on the test level, "TEST LEVEL · NO SCORES" shows during a game.
  - **Scores:** whether a game saves scores is fixed when it starts. A game started in cheat mode, or any game
    on the test level, saves none:
    - `GameServices.saveHighscore` shows the table only, with "NO SCORE SAVED" and the reason, and no name field.
    - `GameWrapper.finishGame` does not write the record height to the `roboRampage` shared object (marked DV8
      in the file).
    - During play, `GameWrapper.setPlayerScore` neither writes the record nor announces "NEW HEIGHT RECORD!", and
      the game-over screen shows no record (marked DV8 in the file). Fixed 5 December: before that, a cheat game
      that passed the stored record mid-play still saved it.
    - The test level's "Save-score box" button still opens the save box, as a test of the box.
- **Effect:** with cheat mode off, the game plays and scores as before; the only visible change is the two menu
  buttons (DV7). The look of the new boxes is new: there is no reference for it.

## DV9. No browser menu on a right click over the game

- **Decided:** asked for by the owner, 5 December 2026 ("Dont allow context menu in game").
- **Original:** a right click over a Flash game opens the Flash player's own short menu (zoom, quality, settings,
  about); the game does not change it.
- **Port:** a right click over the stage, and so over the page's buttons and boxes drawn in it (DV6 to DV10),
  opens no menu: the page cancels the browser's `contextmenu` event (`game/src/runtime/input.ts`). The game gets
  no right-click events, as in the original. A name can still be pasted into the high-score box with the keyboard
  (Ctrl+V).
- **Effect:** none on play. The Flash player's menu items had no counterpart in the port anyway.

## DV10. MAIN MENU on the pause screen

- **Decided:** asked for by the owner, 5 December 2026 ("Give a way to get out of the game to come back to the
  main menu").
- **Original:** a game ends only at game over. The PAUSED screen offers only "click to continue".
- **Port:** while the game shows its PAUSED screen, a MAIN MENU button (drawn in the game on the additions'
  layer, DV7, in the screen's white lettering) sits under "CLICK TO CONTINUE". It leaves the game for the main menu (`quitToMainMenu` in
  `game/src/extras/game.ts`):
  - it does what `GameWrapper.finishGame` does to stop a game, but saves no score, counts no play and opens no
    high-score box;
  - it resumes the paused game first, so the game's sounds are on again for the menu's music;
  - it removes the stage's activate and deactivate handlers, which `GameWrapper.destroy` leaves in place;
  - it stops the session's `Statistics` sampling, as the game screen does at game over;
  - then it shows the main menu; the screen switch destroys the game as after game over.
- **Checked:** two rounds of play, pause, quit, then window focus changes, P and a click on the stage, with 0
  errors; a new game starts after each. A smoke test does the same.
- **Effect:** none unless the button is pressed.

## DV11. Local awards, with their voices and a list

- **Decided:** asked for by the owner, 6 December 2026 ("Let's add the awards system"), answering plan question 3
  (local awards).
- **Original:** the game asks the portal for an award whenever one of its 12 conditions is met
  (`docs/data-formats.md` section 3). Online, the portal answered SUCCESS with the award for a new one, and the game
  played its "new award" voice; for one the player already had it answered FAIL, and the game played the weapon's
  "on max" voice for the four weapon awards and nothing for the others. The portal's own pages listed the awards.
  Offline the game's stand-in answers SUCCESS without the award, so nothing is ever announced; until now the port did
  the same.
- **Port:**
  - `GameServices.giveAward` (`game/src/services/MiniclipGameManager.ts`) answers as the portal did, from a store in
    the browser's local storage (`game/src/services/awards.ts`, key `roborampage:awards`, with the date each award
    was earned). The game's own code is unchanged: `AwardsManager` plays the voices as it always could.
  - A new award also shows a banner for 3.5 s under the HUD, "NEW AWARD" and its name, drawn in the game
    (`game/src/services/awardBanner.ts`); awards earned close together show one after the other.
  - The high-score box (DV6) has two tabs in its table view: HIGH SCORES and AWARDS, with the count earned. The
    awards tab lists all 12 with a medal, the name, what earns it (from the game's own conditions) and the date
    earned; those not earned yet are dimmed.
  - As with scores (DV8), a game started in cheat mode, or on the test level, earns no award: it gets the offline
    answer, so it plays no "new award" voice and shows no banner.
- **Effect:** the voices and the award conditions are the game's; the banner, the list and their words are new.
  There is no reference for the portal's pages.

## DV12. A faded-out music theme stops

- **Decided:** asked for by the owner, 6 December 2026 ("Yes, fix it"), after the batch 11 review found the bug.
- **Original:** the music pool (`CrossFadingPool`) fades the old theme out over 2 seconds when the music changes,
  then drops it from its list, but never stops its channel. A theme loops for ever, so it goes on playing at volume
  0. Flash plays at most 32 channels at once and `Sound.play` gives nothing past that; every music change holds one
  more channel for good. A game changes theme about four times plus two per boss, so after some five to seven games
  in one visit, every sound effect and the music would stop.
- **Port:** when a theme's fade-out reaches silence, its channel is stopped
  (`game/src/game/com/miniclip/scrapattack/sound/soundpools/CrossFadingPool.ts`, `handleTweenFadeOut`, marked DV12).
  A fade cut short by the next music change does not stop it: the sound fades on as in the original, and stops when
  that new fade ends. When the pool's volume changes (a pause, for one), every fade jumps to its end, so a fading theme
  stops there too.
- **Checked:** in the game, nine theme changes kept the channels playing at 2; before the fix six took them from 3
  to 9. `tests/unit/sound.test.ts` covers a fade-out to silence, and one cut short.
- **Kept:** a second quirk in the same pool. Two music changes within one fade can leave a theme playing beside the
  new one, because restarting a fade removes a sound from the list `play` is walking and the next one is skipped. That
  theme is audible, not silent, and fades out at the next change, so it holds no channel for good.
- **Effect:** music sounds the same; a long session no longer goes silent.
