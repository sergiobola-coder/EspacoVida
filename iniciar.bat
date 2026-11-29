@echo off
title EspacoVida - Aplicativo do Cliente
cd /d "%~dp0"
echo =========================================================
echo       ESPACOVIDA - APLICATIVO DO CLIENTE (PORTA 3040)
echo =========================================================
echo.
:: Libera a porta 3040 se tiver ficado presa por execucao anterior
for /f "tokens=5" %%a in ('netstat -aon ^| findstr :3040 ^| findstr LISTENING 2^>nul') do taskkill /f /pid %%a >nul 2>&1

echo Abrindo no navegador (http://localhost:3040)...
start "" http://localhost:3040
echo.
echo Servidor iniciado na porta 3040.
node server.js
pause
