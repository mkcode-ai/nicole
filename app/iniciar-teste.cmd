@echo off
chcp 65001 >nul
title Estudio da Nicole (TESTE, nao cobra)
cd /d "%~dp0"
start "" cmd /c "timeout /t 2 /nobreak >nul & start http://127.0.0.1:17871"
node servidor-teste.js
pause
