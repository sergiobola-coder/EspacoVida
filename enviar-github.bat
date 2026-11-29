@echo off
title Enviar ESPACOVIDA para o GitHub
cd /d "%~dp0"
echo ====================================================
echo    ENVIANDO PROJETO ESPACOVIDA PARA O GITHUB
echo    Repositorio: https://github.com/sergiobola-coder/espacovida
echo ====================================================
echo.
echo Adicionando alteracoes e preparando envio...
git add .
git commit -m "feat: atualizacao EspacoVida com 2 APKs e faturamento"
git push -u origin main
echo.
echo ====================================================
echo Concluido! Agora acesse a aba Actions no seu GitHub:
echo https://github.com/sergiobola-coder/espacovida/actions
echo Os novos APKs comecarao a compilar automaticamente!
echo ====================================================
pause
