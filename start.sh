#!/usr/bin/env bash
# EduKSX-UI lokal starten (macOS/Linux): Testseite + GUI-Tester, baut bei Bedarf neu. Windows: start.ps1
exec "$(cd "$(dirname "$0")" && pwd)/gui-tester/start.sh" "$@"
