@echo off
if "%~2"=="" ( echo ziel.cmd ANZAHL TAGE   z.B. ziel.cmd 250 7 & exit /b 1 )
cd /d "%~dp0worker"
call npx --yes wrangler d1 execute stapel --remote --yes --command "insert or replace into einstellung (name, wert) values ('ziel_anzahl', '%~1'), ('ziel_tage', '%~2')"
