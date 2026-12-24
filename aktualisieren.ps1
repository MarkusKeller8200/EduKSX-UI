<#
  EduKSX-UI in einem Schritt auf den neuesten Stand bringen und lokal im Docker ausrollen (Windows, PowerShell; #271):
  1. Auschecken: fehlt der Ordner, holt das Skript ihn aus GitHub; sonst wechselt es auf main.
  2. Mergen:     übernimmt den neuesten Stand von main aus GitHub in den Ordner.
  3. Bauen und ausrollen: ruft docker-lokal.ps1 auf (Abbild bauen, Container «eduksx-ui» neu erzeugen).

    .\aktualisieren.ps1                    im Ordner des Repositorys, oder daneben (dann Unterordner EduKSX-UI)
    .\aktualisieren.ps1 -Ordner D:\EduKSX-UI
    .\aktualisieren.ps1 -OhneLokaleModule  GUI-Tester erreicht diesen Rechner nicht
    .\aktualisieren.ps1 -Port 4181 -OhneBrowser

  Es geht nichts verloren: Bei nicht eingecheckten Änderungen oder eigenen Commits auf main bricht das Skript ab, bevor
  es etwas ändert. Andere Branches bleiben, wie sie sind.
#>
param(
    [string]$Ordner,
    [ValidateRange(1024, 65535)][int]$Port = 4180,
    [switch]$OhneLokaleModule,
    [switch]$OhneBrowser
)
$ErrorActionPreference = 'Stop'
$Quelle = 'https://github.com/MarkusKeller8200/EduKSX-UI.git'

function Schritt($Text) { Write-Host "`n» $Text" -ForegroundColor Cyan }
function Ausfuehren([string]$Befehl, [string[]]$Argumente) {
    & $Befehl @Argumente
    if ($LASTEXITCODE -ne 0) { throw "Fehlgeschlagen: $Befehl $($Argumente -join ' ')" }
}
function Lesen([string[]]$Argumente) {
    $ausgabe = & git -C $Ordner @Argumente
    if ($LASTEXITCODE -ne 0) { throw "Fehlgeschlagen: git $($Argumente -join ' ')" }
    return ($ausgabe -join "`n").Trim()
}

if (-not (Get-Command git -ErrorAction SilentlyContinue)) { throw 'Git fehlt. Bitte installieren: https://git-scm.com/download/win' }
if (-not $Ordner) {
    $Ordner = if (Test-Path (Join-Path $PSScriptRoot '.git')) { $PSScriptRoot } else { Join-Path $PSScriptRoot 'EduKSX-UI' }
}

if (-not (Test-Path $Ordner)) {
    Schritt "Auschecken nach $Ordner"
    Ausfuehren 'git' @('clone', '--branch', 'main', $Quelle, $Ordner)
}
else {
    Schritt "Ordner prüfen: $Ordner"
    if (-not (Test-Path (Join-Path $Ordner '.git'))) { throw "$Ordner ist kein Git-Repository. Bitte mit -Ordner den richtigen Ordner angeben." }
    $herkunft = Lesen @('remote', 'get-url', 'origin')
    if ($herkunft -notmatch '(?i)[/:]MarkusKeller8200/EduKSX-UI(\.git)?/?$') { throw "$Ordner gehört zu einem anderen Repository ($herkunft)." }
    $offen = Lesen @('status', '--porcelain', '--untracked-files=no')
    if ($offen) { throw "Im Ordner gibt es Änderungen, die nicht eingecheckt sind. Es wurde nichts geändert:`n$offen" }

    Schritt 'Neuesten Stand von main holen'
    Ausfuehren 'git' @('-C', $Ordner, 'fetch', '--quiet', 'origin', '+refs/heads/main:refs/remotes/origin/main')
    $eigene = if (Lesen @('branch', '--list', 'main')) { Lesen @('rev-list', '--count', 'refs/remotes/origin/main..refs/heads/main') } else { '0' }
    if ($eigene -ne '0') { throw "Auf dem lokalen main liegen $eigene Commits, die nicht auf GitHub sind. Es wurde nichts geändert." }

    $vorher = Lesen @('rev-parse', '--abbrev-ref', 'HEAD')
    if ($vorher -ne 'main') {
        Write-Host "Wechsel von «$vorher» auf «main»; der bisherige Branch bleibt erhalten."
        if ($vorher -eq 'HEAD') { Write-Host "Bisheriger Commit: $(Lesen @('rev-parse', 'HEAD'))" }
        Ausfuehren 'git' @('-C', $Ordner, 'checkout', '--quiet', 'main')
    }
    Ausfuehren 'git' @('-C', $Ordner, 'merge', '--quiet', '--ff-only', 'refs/remotes/origin/main')
}
Write-Host "Ordner steht auf: $(Lesen @('log', '-1', '--format=%h %s'))" -ForegroundColor Green

# docker-lokal.ps1 aus dem eben geholten Stand
& (Join-Path $Ordner 'docker-lokal.ps1') -Port $Port -LokaleModule:(-not $OhneLokaleModule) -OhneBrowser:$OhneBrowser
