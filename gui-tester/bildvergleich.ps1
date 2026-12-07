<#
  Bildvergleichstests von EduKSX-UI (#144, Windows, PowerShell).
  Aufruf im Repo:  .\gui-tester\bildvergleich.ps1                 Workflow «bildvergleich» auf dem aktuellen Branch starten
                   .\gui-tester\bildvergleich.ps1 -Aktualisieren  Referenzbilder bewusst neu schreiben (Commit auf den Branch)
                   .\gui-tester\bildvergleich.ps1 -Lokal          lokal vergleichen (Ergebnis unter gui-tester\bildvergleich\ergebnis)
  Referenz ist die CI (Linux). Lokal unter Windows weichen Schriften leicht ab – dort nur zum Ansehen, nicht zum
  Aktualisieren. Ohne GitHub CLI (gh) öffnet das Skript die Seite des Workflows; dort «Run workflow» wählen.
#>
param(
    [switch]$Aktualisieren,
    [switch]$Lokal,
    [string[]]$Seite = @()
)
$ErrorActionPreference = 'Stop'
$Hier = Split-Path -Parent $MyInvocation.MyCommand.Path
$Repo = Split-Path -Parent $Hier

Push-Location $Repo
try {
    $branch = (& git rev-parse --abbrev-ref HEAD).Trim()
    if ($Lokal) {
        Write-Host "`n» Testseite bauen" -ForegroundColor Cyan
        & npm run site:build
        if ($LASTEXITCODE -ne 0) { throw 'Bau der Testseite fehlgeschlagen.' }
        Push-Location $Hier
        try {
            if (-not (Test-Path 'node_modules')) { & npm ci; & npx playwright install chromium }
            $argumente = @('bildvergleich.mjs') + ($Seite | ForEach-Object { '--seite', $_ })
            & node @argumente
            if ($LASTEXITCODE -ne 0) { Write-Host "`nAbweichungen: Bilder unter $Hier\bildvergleich\ergebnis" -ForegroundColor Yellow; Invoke-Item (Join-Path $Hier 'bildvergleich\ergebnis') }
        } finally { Pop-Location }
        return
    }
    if ($branch -eq 'main' -and $Aktualisieren) { throw 'Referenzbilder nie auf main aktualisieren – bitte auf dem PR-Branch.' }
    $gh = Get-Command gh -ErrorAction SilentlyContinue
    if ($gh) {
        Write-Host "`n» Workflow «bildvergleich» auf $branch starten (aktualisieren: $([bool]$Aktualisieren))" -ForegroundColor Cyan
        & gh workflow run bildvergleich.yml --ref $branch -f "aktualisieren=$(([bool]$Aktualisieren).ToString().ToLower())"
        if ($LASTEXITCODE -ne 0) { throw 'Start des Workflows fehlgeschlagen.' }
        Start-Process 'https://github.com/MarkusKeller8200/EduKSX-UI/actions/workflows/bildvergleich.yml'
    } else {
        Write-Host "GitHub CLI (gh) fehlt: Seite öffnet sich, dort «Run workflow», Branch $branch und ggf. «aktualisieren» wählen." -ForegroundColor Yellow
        Start-Process 'https://github.com/MarkusKeller8200/EduKSX-UI/actions/workflows/bildvergleich.yml'
    }
} finally { Pop-Location }
