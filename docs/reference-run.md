# Reference run in Ruffle (Phase 2, step 1)

Date: 3 December 2026. Ruffle nightly 2026-12-02, web and desktop builds, from `.tools/ruffle/`.

**Result: the original does not get past its loading screen in Ruffle without the Miniclip portal.** It does
run in the owner's Flash Player 30 projector, once its folder is trusted (third projector run, below). Main menu and
gameplay captures from that run are in `reference/projector/`. No video was recorded yet. The routes that remain
are at the end.

## Setup

- `tools/serve_reference.py` serves `original/site/` and the Ruffle web build on 127.0.0.1:8765, read-only.
  - It makes a player page next to the SWF, so relative URLs such as `assets/waves.json` resolve as they did on
    the site.
  - Since the second browser run, every response carries a Content-Security-Policy that keeps the browser's
    requests on this server.
- Ruffle desktop ran with `--config`, `--save-directory` and `--cache-directory` under `.tools/ruffle/home/`, and
  with links, sockets and file access refused. Its logs are `.tools/ruffle/home/cache/log/ruffle-run1.log` and
  `ruffle.log` (the second run, at debug level).

## What works

- Both builds load `roborampage_original.swf` (SWF 10, 600×600, 60 fps) and run its code.
- They draw the loading screen (`assets.LoadingScreen`, the turning "PREPARING" sign) correctly, as far as can be
  seen by eye.
- The portal's `absoluteURI` resolves paths against the SWF's URL.
- Ruffle desktop loads `waves.json` and all 15 asset SWFs.
- Stubs Ruffle reports (features it only imitates):
  - `Security.allowDomain`, `allowInsecureDomain`;
  - `NativeMenuItem`;
  - weak-keyed `Dictionary`;
  - `Transform.matrix3D` setter;
  - `Loader.load() addChild` timing.
  - Checked by grep: the game code uses only two of these.
    - The weak `Dictionary` (3 files) only affects garbage collection.
    - `Loader` (2 files) is used to load the asset libraries.
    - The others appear only in portal code.

## Why it stops

`Main.init` takes the browser branch: `Capabilities.playerType` is not `"StandAlone"` in either Ruffle build. That
branch waits for the player's avatar through the portal (`YoMeLoader.load` → `MiniclipGameManager.avatars`).

- The portal looks for `component.txt` and `avatarloader.txt` next to the game (`LibraryModules`). The archive
  has neither.
- Browser build:
  - The portal then tries `http://cms.miniclip.com/swf/components/avatarloader_d.swf`. That fails: the site is
    gone, and the policy blocks it in later runs.
  - The avatar event never arrives, and the game waits on the loading screen for ever.
  - It never asks for `waves.json`.
- Desktop build:
  - The game screen is built during start-up. At 47.296 s in the debug log, `PersistencyManager` reads the
    `RoboRampage` SharedObject. That happens *before* the avatar request fails (47.318 s), and the waves and
    assets load at once.
  - Reading the code, the only way to build the game screen on this branch is `Main.handleYoMeLoaded`. So the
    portal must have reported the avatar as finished synchronously, inside `YoMeLoader.load`.
  - At that moment `init` has not yet registered the `MainMenu` screen. `showScreen("MainMenu")` therefore throws
    "Screen with id 'MainMenu' was not found", and the exception ends inside the event handler.
  - `init` then goes on to show the loading screen, and nothing ever replaces it.
  - This is an inference from the code and the timing. Ruffle logged no script error, so it is not confirmed.
- Through `gameloader.swf` (920×670, 30 fps): the loader boots its frames and lists the portal modules
  (`/gamemanager.swf`, `/game.swf`, login box, lobby, avatar loader, high scores, awards, credits). It asks
  `www.miniclip.com` for its configuration and stops there.

## Requests that left this PC

The first browser runs had no policy yet. Two requests went to the portal's site; both failed in Ruffle:

1. `http://cms.miniclip.com/swf/components/avatarloader_d.swf?glow=0&loader=0&userid=1&rnd=…` (game SWF, first
   browser run);
2. `http://www.miniclip.com/i/creatives/games-syndication/am_cfgnull.xml` (`gameloader.swf`).

Neither URL names the game. Cross-site requests carry only the origin `http://127.0.0.1:8765/` as referrer. The
desktop logs show no connection other than 127.0.0.1.

Besides those, Ruffle desktop downloaded the OpenH264 video decoder on its first start, without asking. It was at
`.tools/ruffle/home/cache/video/openh264-2.7.0-win64.dll` (975,352 bytes, sha256
`0ef5e7f3b38753b15c13afa0418d4d7805fa228e6adfd3e425bbf758cff1c288`). The game has no H.264 video. The file and its
folder were deleted on 3 December 2026 on the owner's word, after checking its size and hash against the values
above. Ruffle desktop is likely to fetch it again on its next start. Any further Ruffle desktop run needs the
owner's word for that, or a way to stop the download.

## First projector run (route 1), 3 December 2026

The owner supplied `F:\Portables\Flash Player v30.exe`:
- Adobe Flash Player 30.0.0.134 projector, 19,370,080 bytes;
- sha256 `01f17d10c3cc9bca22e70188185d8aea8701654ae05f09153e520aaaa668cbde`;
- validly signed by Adobe Inc. (DigiCert EV code signing, timestamped).

**What the code does on the projector path.** Read before the run:
- `Main.init` skips the avatar loader (the only part that calls Miniclip's servers) and shows the main menu at
  once.
- High scores, awards and tracking go to `MiniclipServices`, an offline stand-in that only writes to its log.
- The Miniclip config files `component.txt` and `avatarloader.txt` are looked for as local files.
- Four buttons open miniclip.com in the browser (`navigateToURL`): the Miniclip logo, "more games", "play more
  games" and "download wallpapers". The wallpapers URL names the game. They are not to be clicked.

**What happened.**

1. The projector was started with `APPDATA` and `LOCALAPPDATA` pointing at `.tools/flashplayer/home/`. It
   ignored them.
2. The SWF path given on the command line was not opened, because it was quoted twice. It was then opened with
   File → Open.
3. The window took the 600×600 stage size but stayed white for more than 10 s. The cause is unknown: either the
   game stalled, or the screenshot tool cannot capture the projector's drawing.
4. The projector was closed.

**Changes outside the project:**
- `%APPDATA%\Macromedia\Flash Player\macromedia.com\support\flashplayer\sys\settings.sol` was rewritten. A copy
  from before the run was kept: 397 bytes, sha256
  `f5a513d977e777f36d61dbd5e2be3c737ade51f304a712f7955244264303adb4`.
- `%APPDATA%\Macromedia\Flash Player\openssl\cache\RevocationCacheFile.dat` (1,024 bytes) was created.
- Registry `HKCU\Software\Macromedia\FlashPlayer`: two "recent movie" entries for the game SWF were put in front
  of the owner's two entries. The owner's entries moved from `RecentMovie1`–`2` to `RecentMovie3`–`4`.
- No saved data of the game was written. That fits a game that never got past start-up.
- **Undone the same day on the owner's word:**
  - `settings.sol` was restored from the copy; content (by hash) and time are as before the run.
  - `RevocationCacheFile.dat` was deleted.
  - The owner's two entries are back as `RecentMovie1`–`2`, and the game's two entries are gone.
  - What remains: the folder `openssl\cache` (empty, as before) has a newer modification time.

**Outside connections.** When the SWF was opened, at 16:46:17, the projector itself connected to three
addresses:
- 23.46.84.203:443;
- 23.223.100.38:443;
- 23.11.40.157:80.

These are Akamai addresses. The new `RevocationCacheFile.dat` suggests Flash Player's own certificate-revocation
check, but what was sent could not be seen. Nothing else connected during the run (watched every 250 ms).

**Firewall rule, added 3 December 2026 on the owner's word.** So that later projector runs stay offline, Windows
Firewall has an outbound block rule for the projector, added through an elevated PowerShell (UAC):

- display name `RoboRampage: block Flash Player v30`, local policy store;
- outbound, action Block, all profiles, all protocols, ports and remote addresses;
- program `F:\Portables\Flash Player v30.exe`.

Checked after adding: exactly one such rule, enabled, with the values above; the Domain, Private and Public
profiles are on. Not checked yet: that it really stops the projector's connections. That needs the next projector
run, with the connection watch running. Windows Firewall does not filter loopback, so a local server on 127.0.0.1
is not affected.

To remove it later (elevated PowerShell):
`Remove-NetFirewallRule -DisplayName "RoboRampage: block Flash Player v30"`.

## Second projector run, 3 December 2026 (firewall rule in place)

Started on the owner's word ("Now try running again").

**Before the run:**
- `python -I -u tools/import_originals.py verify .`: 36 of 36 files match.
- Snapshot of `%APPDATA%\Macromedia\Flash Player\` and `HKCU\Software\Macromedia\FlashPlayer`, kept in
  `.tools/flashplayer/run2/`:
  - files with sizes, times and hashes;
  - registry value names with hashes of their data (the values themselves are not printed).
- Backups: `settings.sol` and an export of the registry key. `settings.sol` matched the hash from before the first
  run, so the first undo held.
- Connection watch every 250 ms.

**Start.** The projector was started with the SWF path as one plain argument. It opened the SWF:
- the window took the 600×600 stage;
- the game was added to the recent-files list.

**What happened.**
- The stage stayed black, the SWF's background colour (`[SWF(backgroundColor="#000000")]`).
- The process stayed nearly idle: about 0.03 s of CPU per second.
- It had no other window, so no dialog was waiting.
- Under Control, Play and Rewind were greyed out.
- The projector was closed after about 3 minutes.

**Cause, found by reading the code and the SWF.**
- The SWF's FileAttributes tag has `UseNetwork` set (flags 0x19). A SWF opened from disk in the standalone player
  therefore runs in the *local-with-networking* sandbox, which may not read local files.
- Start-up begins in `MiniclipGameManager.onAddedToStage`. It creates the root `BlackBox`, which loads
  `component.txt` from next to the SWF with a `URLLoader`.
  - A missing file is handled (`onConfigError` → `_run`).
  - A sandbox violation is not: `URLLoader.load` throws a `SecurityError` at once.
- The release player shows no uncaught errors, so start-up stops silently:
  - `GAME_READY` never fires;
  - `ScreenContainer.init` and `Main.init` never run;
  - nothing but the black background is drawn.
- This is an inference: the release player gives no trace. It fits:
  - the idle CPU;
  - no saved data being written (`PersistencyManager` never ran);
  - Ruffle desktop, which does not apply this sandbox, getting further.
- The first run's white stage was probably the same stall, seen before the window first painted.

**Changes outside the project, left in place for now:**
- `settings.sol` was rewritten again: 995 bytes, sha256 `448c4cae…bd22`. The backup is
  `.tools/flashplayer/run2/settings.sol.before`.
- Registry: one new recent-files entry for the game SWF as `RecentMovie1`. The owner's two entries moved to
  `RecentMovie2`–`3`.
- No `RevocationCacheFile.dat` and no saved game data.

**Outside connections: none seen.** The first run connected to three Akamai addresses on opening the SWF.
- That fits the firewall rule blocking them.
- But a connection blocked before it opens may never show in the watch. So this does not prove the rule works.

**Fix for the next run (needs the owner's word).** A Flash Player trust file is a one-line text file in
`%APPDATA%\Macromedia\Flash Player\#Security\FlashPlayerTrust\` that names the game's folder. It puts the SWF in
the local-trusted sandbox, so it can read its own files. The alternative is a copy of the SWF in `.tools/` with
`UseNetwork` cleared. That changes nothing outside the project, but it is no longer byte-identical to the original.

## Third projector run, 3 December 2026: the game runs

Started on the owner's word ("Yes, add trust file").

**Before the run:**
- originals verified (36 of 36);
- snapshot, `settings.sol` backup and registry export in `.tools/flashplayer/run3/`;
- connection watch running.

**Trust file.** `%APPDATA%\Macromedia\Flash Player\#Security\FlashPlayerTrust\roborampage.cfg`:
- 64 bytes, UTF-8 without BOM, sha256 `1c6c55e1…d944`;
- one line naming `F:\development\RoboRampage\original\site\games\robo-rampage\es`;
- the `#Security\FlashPlayerTrust` folders did not exist before; they were created for it.

**What happened.** The diagnosis from the second run held: with the folder trusted, the game starts.

1. About 6 s after start the projector was busy (4 s of CPU) and the **main menu** showed. It looked complete:
   title, robot, PLAY, HIGH SCORES, DOWNLOAD WALLPAPERS, PLAY MORE GAMES, CREDITS, Miniclip logo, award badge,
   sound button.
2. PLAY was pressed. Nothing else was clicked. The game screen opened with:
   - the HUD: ENERGY bar, `0 FT` height, `MINIGUN ∞`;
   - "WELCOME TO ROBO RAMPAGE!";
   - the yellow robot on the scrap floor.
3. With nobody playing, enemies reached the robot. It flashed red as it took damage and was destroyed within about
   15 s.
4. The game then showed the **"PREPARING" loading screen** and stayed on it for at least 10 s.
   - Reading of the code: after game over the game opens its `Highscores` screen, which uses `LoadingScreen` as its
     graphic. It waits for the online high-score service, and the offline `MiniclipServices` stand-in never
     answers.
   - Whether a game-over screen showed briefly before it was not seen: there was no capture between 10 s and 18 s.
5. The projector was closed about 2 minutes after start.

**Captures** in `reference/projector/`:
- `01-main-menu.png`;
- `02-game-start.png`, `03-game-5s.png`, `04-game-10s.png`, `05-game-18s.png`;
- `06-after-game-28s.png`.

They are captures of the window's client area. They are 750×750, not 600×600: Windows scales the projector's window
by the display's 125 % setting. That makes them good references for layout and content, but not pixel-exact.

**Saved data.** The game wrote one file:
- `%APPDATA%\Macromedia\Flash Player\#SharedObjects\DW6BU8QT\localhost\development\RoboRampage\original\site\games\robo-rampage\es\roborampage_original.swf\RoboRampage.sol`;
- 65 bytes, AMF3, written at game over;
- contents: `playCount` = 1, `playerHighscore` = 0;
- a copy is in `reference/projector/RoboRampage-after-first-game.sol`.

So Flash Player on Windows keeps `"RoboRampage"` (`PersistencyManager`) and `"roboRampage"` (`GameWrapper`) in one
file, and both fields end up in it. This answers the open question in `docs/data-formats.md` section 2.

**Other changes outside the project:**
- `settings.sol` was rewritten again (1,018 bytes).
- New: `macromedia.com\support\flashplayer\sys\#local\settings.sol`, 108 bytes. The folder already existed.
- New: the `#SharedObjects\…\localhost\development\…` folder chain for the save file.
- Registry: no change. The game was already `RecentMovie1` from the second run.

**Outside connections: none seen.** The firewall rule still is not proven to block, for the reason given under the
second run.

## Fourth projector run, 3 December 2026: the owner plays, window recorded

The owner played, and only the projector window was recorded ("I will play, only record the window").

**Before the run:**
- originals verified (36 of 36);
- snapshot, backups of `settings.sol` and `RoboRampage.sol`, and a registry export in `.tools/flashplayer/run4/`;
- connection watch running.

**Recording:**
- ffmpeg 9.1 from `.tools/`, `gdigrab` of the window titled "Adobe Flash Player 30", video only.
- A 3-second test showed that at 125 % display scaling the capture is 750×750:
  - the 600×600 stage, unscaled, sits at the top left (checked by pixel at the edge: stage up to x, y = 599);
  - the rest of the frame shows whatever is on screen there.
- So the recording is cropped to `600:600:0:0`. The test file caught part of another window and was deleted.
- The mouse pointer is drawn into the video.
- There is no sound: the player's sound alone cannot be recorded without also recording the rest of the PC.

**Result: `reference/projector/play-01.mkv`:**
- 600×600, 60 fps, H.264 4:4:4 at CRF 10;
- 20,925 frames, 5 min 49 s, 337,168,064 bytes;
- sha256 `fa9926ab06ef9dba2900beede38af5064c8097a92fb4e8f352d0e8b3e0dfdef6`;
- kept out of git on the owner's word (`.gitignore`: `reference/**/*.mkv`). It exists only on this PC.

The contact sheet `reference/projector/play-01-sheet.png` has one frame every 15 s with its time. ffmpeg's log is
next to the video.

The recording ended when the owner closed the projector: gdigrab reported "Failed to capture image" and ffmpeg
finished the file normally (exit 0).

**What the video shows (from the contact sheet; not watched in full):**
- **0:00–0:15:** the credits screen.
- **0:30–1:00:** the main menu.
- **1:15:** the game starts ("WELCOME TO ROBO RAMPAGE!", 0 FT).
- **Play:**
  - the robot climbs while fighting;
  - messages: "BAZOOKA UPGRADE", "HEAVY ENEMY ATTACKING!" (a saucer-shaped heavy enemy), "AWESOME!",
    "FLAMETHROWER UPGRADE", "ENERGY LOW";
  - weapons seen in the HUD: minigun, bazooka, flamethrower, at levels up to 4;
  - the background turns green higher up.
  - The height reached 374 FT.
- **About 5:25:** game over, then "PREPARING", as in the third run.

**Saved data after the game.** `RoboRampage.sol`, 72 bytes:
- `playCount` 2;
- `playerHighscore` 373.92 (an AMF number, not an integer; the HUD shows 374).

A copy is in `reference/projector/RoboRampage-after-play-01.sol`.

**Changes outside the project:**
- only the save file above;
- `settings.sol` was not rewritten this time;
- registry unchanged.

**Outside connections: none seen.**

**Not covered yet:**
- sound;
- the high-score screen and the pause screen;
- a second game, which would show the record message and DV1's case (a score below the saved one).

## Playing the original (5 December 2026)

`play-original.cmd` at the project root starts the projector with
`original\site\games\robo-rampage\es\roborampage_original.swf`, the one copy the trust file covers. It checks for
the projector, the SWF and the trust file first, and says which is missing. Any other copy of the SWF, and
`gameloader.swf` (the portal's loader), stays on a black screen, as in the second run. After game over the game waits
on "PREPARING"; close the window and start again. The side effects are those of the runs above: `settings.sol`, the
save file, and a recent-files entry in the registry. The firewall rule keeps the projector offline.

## Routes that remain (each needs your word)

1. **Your Flash Player projector** (PLAN.md question 5). A projector reports `"StandAlone"`, so `Main.init` skips
   the avatar and shows the main menu at once. That is the path the code was written for when running offline.
   It is the best reference.
2. **A small launcher SWF**, written by us, that loads the game and gives the portal what it waits for. It needs
   an ActionScript compiler (a new download) and some study of the portal's `BlackBox` modules. Medium effort.
3. **Serve stand-in `component.txt` and `avatarloader.txt`.** Their format is not in the archive; it would have
   to be read from the portal code. Guesswork, and still may not get past the portal.
4. **Do without.** Rely on the decompiled code, the frame renders from Phase 1 and the one 600×600 gameplay
   screenshot (`original/archive-item/00_B.png`).
