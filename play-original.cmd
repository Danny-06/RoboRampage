@echo off
rem Plays the original Robo Rampage in the Flash Player 30 projector (docs/reference-run.md).
rem
rem Only this copy runs: the SWF asks for network access, so opened from disk Flash Player keeps it from reading
rem its own files and it stops on a black screen. The trust file
rem   %APPDATA%\Macromedia\Flash Player\#Security\FlashPlayerTrust\roborampage.cfg
rem names this game's folder and lifts that. Other copies, and gameloader.swf (the portal's loader), stay black.
rem
rem The projector writes its settings, the game's save file and a recent-files entry in the registry; a firewall
rem rule ("RoboRampage: block Flash Player v30") keeps it offline. After game over the game waits on "PREPARING" for
rem the portal's high-score box, which never comes offline: close the window and start again.

setlocal
set "PLAYER=F:\Portables\Flash Player v30.exe"
set "GAME=%~dp0original\site\games\robo-rampage\es\roborampage_original.swf"
set "TRUST=%APPDATA%\Macromedia\Flash Player\#Security\FlashPlayerTrust\roborampage.cfg"

if not exist "%PLAYER%" (
  echo Flash Player projector not found: %PLAYER%
  pause
  exit /b 1
)
if not exist "%GAME%" (
  echo Game not found: %GAME%
  pause
  exit /b 1
)
if not exist "%TRUST%" (
  echo The trust file is missing, so the game would stay on a black screen:
  echo   %TRUST%
  echo It must hold one line: the folder of the game above.
  pause
  exit /b 1
)

start "" "%PLAYER%" "%GAME%"
