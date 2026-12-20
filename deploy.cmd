@echo off
rem stapel: spieldateien nach worker\public kopieren und den worker deployen.
cd /d "%~dp0"
if not exist worker\public mkdir worker\public
for %%f in (index.html sprache.js live.js teilbild.js effekte.js sim.js game.js konto.js config.js datenschutz.html logo.svg apple-touch-icon.png) do (
  if exist %%f copy /y %%f worker\public\ >nul
)
cd worker
call npx --yes wrangler deploy
if errorlevel 1 ( echo FEHLER beim Deploy. & pause & exit /b 1 )
echo.
echo Fertig. https://stapel-turm.kroxenstudios.workers.dev
pause
