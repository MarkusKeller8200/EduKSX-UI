<#
  GUI-Tester von EduKSX-UI starten (Windows, PowerShell; #82).
  Aufruf im Repo:  .\gui-tester\start.ps1            (baut bei Bedarf und öffnet den Browser)
                   .\gui-tester\start.ps1 -NeuBauen  (Bibliothek und Testseite neu bauen)
                   .\gui-tester\start.ps1 -Port 4181
  Läuft nur lokal (127.0.0.1). Nie auf PROD oder TEST.
#>
param(
    [int]$Port = 4180,
    [switch]$NeuBauen,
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
if (-not $node) { throw 'Node.js fehlt. Bitte Node.js 20 oder neuer installieren (https://nodejs.org).' }
$version = [int]((node -p "process.versions.node.split('.')[0]"))
if ($version -lt 20) { throw "Node.js $version ist zu alt, nötig ist 20 oder neuer." }

Push-Location $Repo
try {
    if (-not (Test-Path 'node_modules')) { Schritt 'Abhängigkeiten von EduKSX-UI installieren'; Ausfuehren 'npm' @('ci', '--no-audit', '--no-fund') }
    if ($NeuBauen -or -not (Test-Path 'dist/tokens.css')) { Schritt 'Bibliothek bauen'; Ausfuehren 'npm' @('run', 'build') }
    if ($NeuBauen -or -not (Test-Path 'dist-site/index.html')) { Schritt 'Testseite bauen'; Ausfuehren 'npm' @('run', 'site:build') }

    Set-Location $Hier
    if (-not (Test-Path 'node_modules')) { Schritt 'Abhängigkeiten des GUI-Testers installieren'; Ausfuehren 'npm' @('ci', '--no-audit', '--no-fund') }
    Schritt 'Chromium für die Prüfung bereitstellen (einmalig, ca. 130 MB)'
    Ausfuehren 'npx' @('playwright', 'install', 'chromium')

    $env:GUI_TESTER_ENV = 'local'
    $env:GUI_TESTER_PORT = "$Port"
    $Adresse = "http://127.0.0.1:$Port/"
    if (-not $OhneBrowser) {
        Start-Job -ScriptBlock { param($u) Start-Sleep -Seconds 2; Start-Process $u } -ArgumentList $Adresse | Out-Null
    }
    Schritt "GUI-Tester läuft auf $Adresse – beenden mit Ctrl+C"
    node server.mjs
}
finally {
    Pop-Location
}
