#!/bin/sh
cd "$(dirname "$0")"
echo "Abrindo o Zás! em http://localhost:8080 (Ctrl+C para parar)"
(sleep 2; (xdg-open http://localhost:8080 || open http://localhost:8080) >/dev/null 2>&1) &
python3 -m http.server 8080
