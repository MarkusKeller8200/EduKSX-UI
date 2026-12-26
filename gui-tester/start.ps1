<#
  GUI-Tester von EduKSX-UI starten (Windows, PowerShell; #82).
  Aufruf im Repo:  .\start.ps1  oder  .\gui-tester\start.ps1
                   (baut automatisch neu, wenn sich der Stand geändert hat, z. B. nach git pull oder Branch-Wechsel;
                    öffnet Testseite und GUI-Tester im Browser)
                   .\gui-tester\start.ps1 -NeuBauen  (Neubau erzwingen)
                   .\gui-tester\start.ps1 -Port 4181
                   .\gui-tester\start.ps1 -MitDatenbank  (Freigaben und Wünsche in eigener Datenbank, zum Entwickeln
                    dieser Funktion; ohne Schalter nur zum Ansehen aus site/src/stand.json, #406)
  Läuft nur lokal (127.0.0.1). Nie auf PROD oder TEST.
#>
param(
    [int]$Port = 4180,
    [switch]$NeuBauen,
    [switch]$MitDatenbank,
    [switch]$OhneBrowser
)
$ErrorActionPreference = 'Stop'
$Hier = Split-Path -Parent $MyInvocation.MyCommand.Path
$Repo = Split-Path -Parent $Hier

function Schritt($Text) { Write-Host "`n» $Text" -ForegroundColor Cyan }
function Ausfuehren([string]$Befehl, [string[]]$Argumente) {
    & $Befehl @Argumente
    if ($LASTEXITCODE -ne 0) { throw "Fehlgeschlagen: $Befehl $($Argumente -join ' ')" }
}

Schritt 'Node.js prüfen'
$node = Get-Command node -ErrorAction SilentlyContinue
if (-not $node) { throw 'Node.js fehlt. Bitte Node.js 22.13 oder neuer installieren (https://nodejs.org).' }
# GUI-Prototypen (#132) speichern in SQLite (node:sqlite): ab Node 22.13 ohne Schalter
$nodeVersion = [version](node -p "process.versions.node")
if ($nodeVersion -lt [version]'22.13.0') { throw "Node.js $nodeVersion ist zu alt, nötig ist 22.13 oder neuer (für die GUI-Prototypen)." }

Push-Location $Repo
try {
    # Stand = Commit + lokale Änderungen an Quellen; weicht er vom letzten Bau ab, wird neu gebaut (#97).
    $stand = (& git rev-parse HEAD 2>$null) + "`n" + ((& git status --porcelain -- src site tokens icons scripts package.json package-lock.json 2>$null) -join "`n")
    $standDatei = 'dist-site/.bau-stand'
    $alterStand = if (Test-Path $standDatei) { Get-Content $standDatei -Raw } else { '' }
    $lock = (Get-FileHash 'package-lock.json').Hash
    $lockDatei = 'node_modules/.bau-lock'
    if (-not (Test-Path 'node_modules') -or -not (Test-Path $lockDatei) -or (Get-Content $lockDatei -Raw).Trim() -ne $lock) {
        Schritt 'Abhängigkeiten von EduKSX-UI installieren'; Ausfuehren 'npm' @('ci', '--no-audit', '--no-fund')
        Set-Content -Path $lockDatei -Value $lock -NoNewline
    }
    if ($NeuBauen -or -not (Test-Path 'dist-site/index.html') -or $alterStand.Trim() -ne $stand.Trim()) {
        Schritt 'Bibliothek bauen'; Ausfuehren 'npm' @('run', 'build')
        Schritt 'Testseite bauen'; Ausfuehren 'npm' @('run', 'site:build')
        Set-Content -Path $standDatei -Value $stand -NoNewline
    } else { Schritt 'Build ist aktuell (gleicher Stand wie beim letzten Start)' }

    Set-Location $Hier
    if (-not (Test-Path 'node_modules')) { Schritt 'Abhängigkeiten des GUI-Testers installieren'; Ausfuehren 'npm' @('ci', '--no-audit', '--no-fund') }
    Schritt 'Chromium für die Prüfung bereitstellen (einmalig, ca. 130 MB)'
    Ausfuehren 'npx' @('playwright', 'install', 'chromium')

    $env:GUI_TESTER_ENV = 'local'
    $env:GUI_TESTER_PORT = "$Port"
    # Freigegeben wird auf dem DEV-Server; lokal nur ansehen (#406)
    $env:GUI_PROTOTYP_NUR_LESEN = if ($MitDatenbank) { 'nein' } else { 'ja' }
    $Adresse = "http://127.0.0.1:$Port/"
    if (-not $OhneBrowser) {
        Start-Job -ScriptBlock { param($u) Start-Sleep -Seconds 2; Start-Process $u } -ArgumentList $Adresse | Out-Null
    }
    $zweig = (& git branch --show-current 2>$null)
    Schritt "Stand: Branch $zweig, Commit $((& git rev-parse --short HEAD 2>$null))"
    Schritt "Testseite mit Hauptmenü: $Adresse  (GUI-Tester: ${Adresse}#/gui-tester) – beenden mit Ctrl+C"
    node --disable-warning=ExperimentalWarning server.mjs
}
finally {
    Pop-Location
}
