@echo off
cd /d "%~dp0"
echo Abrindo o Zas! em http://localhost:8080  (feche esta janela para parar)
start "" cmd /c "timeout /t 2 /nobreak >nul && start http://localhost:8080"
where py >nul 2>nul && (py -m http.server 8080 & goto :fim)
where python >nul 2>nul && (python -m http.server 8080 & goto :fim)
where npx >nul 2>nul && (npx --yes serve -l 8080 . & goto :fim)
echo Nao achei Python nem Node.js. Instale o Python em https://www.python.org/downloads/
pause
:fim
