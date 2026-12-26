<#
  EduKSX-UI lokal starten: baut Bibliothek und Testseite bei Bedarf neu und startet den GUI-Tester.
  Öffnet http://127.0.0.1:4180/: Testseite mit Hauptmenü, GUI-Tester unter #/gui-tester
  Optionen wie gui-tester\start.ps1: -NeuBauen, -Port 4181, -OhneBrowser, -MitDatenbank
#>
& (Join-Path $PSScriptRoot 'gui-tester\start.ps1') @args
exit $LASTEXITCODE
