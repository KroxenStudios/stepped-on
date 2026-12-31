@echo off
rem stapel: spieldateien nach worker\public kopieren und den worker deployen.
cd /d "%~dp0"
if not exist worker\public mkdir worker\public
for %%f in (index.html sprache.js zier.js ereignis.js bauplan.js lauf.js sturm.js geist.js nachruhm.js werkstatt.js start.js bauen.html bauen.js live.js teilbild.js effekte.js sim.js game.js rang.js wahrzeichen.js marken.js vorschau.js treff.js konto.js kanal.js frisch.js config.js datenschutz.html logo.svg apple-touch-icon.png) do (
  if exist %%f copy /y %%f worker\public\ >nul
)
cd worker
call npx --yes wrangler d1 execute stapel --remote --yes --file=migrate-2.sql
if errorlevel 1 ( echo FEHLER bei der Datenbank. & pause & exit /b 1 )
call npx --yes wrangler d1 execute stapel --remote --yes --file=migrate-3.sql
if errorlevel 1 ( echo FEHLER bei der Datenbank. & pause & exit /b 1 )
call npx --yes wrangler d1 execute stapel --remote --yes --file=migrate-4.sql
if errorlevel 1 ( echo FEHLER bei der Datenbank. & pause & exit /b 1 )
call npx --yes wrangler d1 execute stapel --remote --yes --file=migrate-5.sql
if errorlevel 1 ( echo FEHLER bei der Datenbank. & pause & exit /b 1 )
call npx --yes wrangler d1 execute stapel --remote --yes --file=migrate-6.sql
if errorlevel 1 ( echo FEHLER bei der Datenbank. & pause & exit /b 1 )
call npx --yes wrangler deploy
if errorlevel 1 ( echo FEHLER beim Deploy. & pause & exit /b 1 )
echo.
echo Fertig. https://stapel-turm.kroxenstudios.workers.dev
pause
