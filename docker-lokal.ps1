<#
  EduKSX-UI lokal im Docker testen (Windows, PowerShell; #269). Braucht nur Git und Docker Desktop, kein Node.js.
  Erster Aufruf:   holt den Stand aus GitHub, baut das Abbild und startet den Container «eduksx-ui».
  Jeder weitere:   aktualisiert – neuesten Stand holen, Abbild bauen, Container neu erzeugen.

    .\docker-lokal.ps1                     Stand von main
    .\docker-lokal.ps1 -Branch mein-zweig  Stand eines anderen Branches (z. B. eines Pull Requests)
    .\docker-lokal.ps1 -Port 4181          anderer Port, wenn 4180 belegt ist (z. B. durch start.ps1)
    .\docker-lokal.ps1 -LokaleModule      GUI-Tester darf Module auf diesem Rechner prüfen (localhost, *.localhost, *.test)
    .\docker-lokal.ps1 -OhneBrowser

  Der Checkout liegt in einer eigenen Kopie (%LOCALAPPDATA%\eduksx-ui-docker); der Arbeitsordner bleibt unberührt,
  nicht gepushte Änderungen sind darum nicht dabei (dafür .\start.ps1). Prototypen und Berichte bleiben im Volume
  «eduksx-ui-daten» erhalten. Nur auf diesem Rechner erreichbar (127.0.0.1), nie auf PROD oder TEST.
#>
param(
    [string]$Branch = 'main',
    [ValidateRange(1024, 65535)][int]$Port = 4180,
    [switch]$LokaleModule,
    [switch]$OhneBrowser
)
$ErrorActionPreference = 'Stop'
$Name = 'eduksx-ui'
$Abbild = 'eduksx-ui:lokal'
$Volume = 'eduksx-ui-daten'
$Quelle = 'https://github.com/MarkusKeller8200/EduKSX-UI.git'
$Kopie = Join-Path ([Environment]::GetFolderPath('LocalApplicationData')) 'eduksx-ui-docker'

function Schritt($Text) { Write-Host "`n» $Text" -ForegroundColor Cyan }
function Ausfuehren([string]$Befehl, [string[]]$Argumente) {
    & $Befehl @Argumente
    if ($LASTEXITCODE -ne 0) { throw "Fehlgeschlagen: $Befehl $($Argumente -join ' ')" }
}

Schritt 'Git und Docker prüfen'
if (-not (Get-Command git -ErrorAction SilentlyContinue)) { throw 'Git fehlt. Bitte installieren: https://git-scm.com/download/win' }
if (-not (Get-Command docker -ErrorAction SilentlyContinue)) { throw 'Docker fehlt. Bitte Docker Desktop installieren: https://www.docker.com/products/docker-desktop/' }
$system = & docker version --format '{{.Server.Os}}'
if ($LASTEXITCODE -ne 0) { throw 'Docker läuft nicht. Bitte Docker Desktop starten und das Skript nochmals aufrufen.' }
if ("$system".Trim() -ne 'linux') { throw 'Docker Desktop steht auf Windows-Container. Bitte auf Linux-Container umstellen.' }

Schritt "Stand von «$Branch» aus GitHub holen"
if (-not (Test-Path (Join-Path $Kopie '.git'))) {
    Ausfuehren 'git' @('init', '--quiet', $Kopie)
}
# Zeilenenden wie im Repo (LF): im Container läuft Linux
Ausfuehren 'git' @('-C', $Kopie, 'config', 'core.autocrlf', 'false')
Ausfuehren 'git' @('-C', $Kopie, 'fetch', '--quiet', '--depth', '1', $Quelle, "refs/heads/$Branch")
Ausfuehren 'git' @('-C', $Kopie, 'checkout', '--quiet', '--force', '--detach', 'FETCH_HEAD')
Ausfuehren 'git' @('-C', $Kopie, 'clean', '-fdxq')
$commit = "$(& git -C $Kopie rev-parse --short=7 HEAD)".Trim()
if (-not $commit) { throw 'Der geholte Stand liess sich nicht lesen.' }

# Zuerst bauen: schlägt der Bau fehl, läuft der bisherige Container weiter.
Schritt "Abbild bauen (Commit $commit; beim ersten Mal einige Minuten)"
Ausfuehren 'docker' @('build', '--file', (Join-Path $Kopie 'gui-tester/Dockerfile'), '--build-arg', "COMMIT=$commit", '--label', 'ch.eduksx.abbild=ui', '--tag', $Abbild, $Kopie)

Schritt "Container «$Name» neu erzeugen"
$alt = & docker ps --all --quiet --filter "name=^/$Name$"
if ($alt) { Ausfuehren 'docker' @('rm', '--force', $Name) }
# Ohne -LokaleModule bleibt der Container für sich (#271)
$module = if ($LokaleModule) { 'ja' } else { 'nein' }
& docker run --detach --name $Name --restart unless-stopped --init --shm-size 1g `
    --security-opt no-new-privileges:true `
    --publish "127.0.0.1:${Port}:${Port}" --volume "${Volume}:/data" `
    --env GUI_TESTER_ENV=local --env "GUI_TESTER_PORT=$Port" --env "EDUKSX_UI_BRANCH=$Branch" --env "GUI_TESTER_LOKALE_MODULE=$module" $Abbild
if ($LASTEXITCODE -ne 0) { throw "Der Container startet nicht. Ist Port $Port belegt (z. B. durch start.ps1)? Dann beenden oder -Port 4181 verwenden." }

Schritt 'Läuft die App?'
$adresse = "http://127.0.0.1:$Port/"
$info = $null
for ($i = 0; $i -lt 30 -and -not $info; $i++) {
    Start-Sleep -Seconds 1
    try { $info = Invoke-RestMethod -Uri "${adresse}api/info" -TimeoutSec 5 } catch { $info = $null }
}
if (-not $info) {
    & docker logs --tail 40 $Name
    throw "Die App antwortet nicht auf $adresse. Protokoll oben."
}
# Abbild des vorherigen Stands wegräumen (nur Abbilder dieses Skripts)
& docker image prune --force --filter 'label=ch.eduksx.abbild=ui' | Out-Null

Write-Host ''
Write-Host "Läuft: @eduksx/ui $($info.version), Branch $($info.branch), Commit $($info.commit)" -ForegroundColor Green
Write-Host "Adresse:      $adresse" -ForegroundColor Green
if ($LokaleModule) { Write-Host 'Lokale Module: GUI-Tester und «Core» erreichen diesen Rechner (localhost, *.localhost, *.test)' }
Write-Host "Aktualisieren: Skript nochmals aufrufen.  Anhalten: docker stop $Name  Starten: docker start $Name"
if (-not $OhneBrowser) { Start-Process $adresse }
