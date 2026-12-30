param([int]$Port = 8082, [switch]$NoBrowser)
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$classpathFile = Join-Path $root 'backend\platform-rest\target\classpath.txt'

if (-not (Test-Path $classpathFile)) {
  throw "Classpath introuvable ($classpathFile). Compilez d'abord le backend avec .\scripts\start-platform.ps1."
}

$h2Jar = (Get-Content $classpathFile -Raw) -split ';' | Where-Object { $_ -match 'h2-[0-9].*\.jar$' } | Select-Object -First 1
if (-not $h2Jar -or -not (Test-Path $h2Jar)) {
  throw "JAR H2 introuvable dans $classpathFile."
}

$dataDir = (Join-Path $root '.local-data\jpa') -replace '\\', '/'
Write-Host ""
Write-Host "=== Learnova H2 Console ===" -ForegroundColor Cyan
Write-Host "URL Console : http://127.0.0.1:$Port"
Write-Host "Driver      : org.h2.Driver"
Write-Host "User Name   : (laisser vide)"
Write-Host "Password    : (laisser vide)"
Write-Host ""
Write-Host "URLs JDBC des 6 bases H2 :" -ForegroundColor Yellow
foreach ($db in @('users','courses','enrollments','quizzes','progress','certificates')) {
  Write-Host ("  - {0,-13}: jdbc:h2:file:{1}/{0};IFEXISTS=TRUE;AUTO_SERVER=TRUE" -f $db, $dataDir)
}
Write-Host ""
Write-Host "Appuyez sur Ctrl+C pour fermer H2 Console." -ForegroundColor DarkGray

$argsList = @('-cp', $h2Jar, 'org.h2.tools.Server', '-web', '-webPort', "$Port")
if (-not $NoBrowser) { $argsList += '-browser' }
& java @argsList
