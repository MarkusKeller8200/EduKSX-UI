<#
  EduKSX-UI von Hand auf den DEV-Server ausrollen (#135). Nie PROD oder TEST. Normalfall ist der Workflow
  «DEV-Abbild», der nach jedem Merge auf main selbst ausrollt; dieses Skript nur als Ausweg mit eigenem SSH-Zugang.
  Kopiert compose.yaml und sichern.sh per SSH in den Ordner auf dem Server, holt das neueste Abbild aus der
  GitHub Container Registry und startet es neu. Die Daten (SQLite, Berichte) bleiben im Volume erhalten.

  Einmal vorher auf dem Server: .env aus .env.beispiel anlegen (gui-tester/README.md › DEV-Server). Danach von
  Windows aus:
    .\gui-tester\deploy\server\deploy-dev.ps1 -Server root@76.13.156.138
#>
param(
    [Parameter(Mandatory = $true)][string]$Server,
    [string]$Ordner = '/docker/eduksx-ui',
    [int]$Port = 4180
)
$ErrorActionPreference = 'Stop'
$hier = $PSScriptRoot

function Schritt($text) { Write-Host "» $text" -ForegroundColor Cyan }
function Ssh([string]$befehl) {
    & ssh $Server $befehl
    if ($LASTEXITCODE -ne 0) { throw "Auf dem Server fehlgeschlagen: $befehl" }
}

foreach ($werkzeug in 'ssh', 'scp') {
    if (-not (Get-Command $werkzeug -ErrorAction SilentlyContinue)) { throw "$werkzeug fehlt. Unter Windows: Einstellungen › Optionale Features › OpenSSH-Client." }
}
if ($Ordner -notmatch '^/[\w./-]+$') { throw "Ordner ungültig: $Ordner" }

Schritt "Ordner $Ordner auf $Server vorbereiten"
Ssh "mkdir -p '$Ordner'"

Schritt 'Dateien kopieren'
& scp (Join-Path $hier 'compose.yaml') (Join-Path $hier 'sichern.sh') (Join-Path $hier '.env.beispiel') "${Server}:$Ordner/"
if ($LASTEXITCODE -ne 0) { throw 'Kopieren fehlgeschlagen.' }
Ssh "chmod +x '$Ordner/sichern.sh'"

Schritt '.env prüfen'
& ssh $Server "test -f '$Ordner/.env'"
if ($LASTEXITCODE -ne 0) {
    throw "Auf dem Server fehlt $Ordner/.env. Einmal anlegen: cp $Ordner/.env.beispiel $Ordner/.env und ausfüllen (DEV_HOST, DEV_PASSWORT_HASH mit passwort.sh)."
}

Schritt 'Neuestes Abbild holen und starten'
Ssh "cd '$Ordner' && docker compose pull && docker compose up -d --remove-orphans"

Schritt 'Läuft die App?'
$info = $null
for ($i = 0; $i -lt 10 -and -not $info; $i++) {
    Start-Sleep -Seconds 2
    $info = & ssh $Server "curl -fsS http://127.0.0.1:$Port/api/info" 2>$null
}
if (-not $info) { throw "Die App antwortet nicht. Protokoll: ssh $Server `"cd $Ordner && docker compose logs --tail 50`"" }
$stand = $info | ConvertFrom-Json
$hostname = (& ssh $Server "grep -E '^DEV_HOST=' '$Ordner/.env' | cut -d= -f2").Trim()
Write-Host ''
Write-Host "Ausgerollt: @eduksx/ui $($stand.version), Commit $($stand.commit), Umgebung $($stand.umgebung)" -ForegroundColor Green
Write-Host "Adresse:    https://$hostname/" -ForegroundColor Green
Write-Host "Sicherung:  einmal per cron einrichten – siehe Kopf von sichern.sh"
