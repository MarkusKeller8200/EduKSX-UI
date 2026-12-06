<#
  EduKSX-UI lokal starten: baut Bibliothek und Testseite bei Bedarf neu und startet den GUI-Tester.
  Hauptmenü: http://127.0.0.1:4180/  ·  Testseite …/testseite/  ·  GUI-Tester …/tester/
  Optionen wie gui-tester\start.ps1: -NeuBauen, -Port 4181, -OhneBrowser
#>
& (Join-Path $PSScriptRoot 'gui-tester\start.ps1') @args
exit $LASTEXITCODE
