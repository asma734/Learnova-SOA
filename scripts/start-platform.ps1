param([switch]$Seed)
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
foreach ($module in @('platform-rest','certificate-soap-service')) {
  Push-Location (Join-Path $root "backend/$module")
  try {
    & mvn.cmd -B -ntp compile 'org.apache.maven.plugins:maven-dependency-plugin:3.8.1:build-classpath' '-Dmdep.outputFile=target/classpath.txt'
    if ($LASTEXITCODE -ne 0) { throw "Compilation Maven échouée pour $module" }
  } finally { Pop-Location }
}
Push-Location $root
try {
  if ($Seed) { & node scripts/run-jpa-platform.cjs --seed }
  else { & node scripts/run-jpa-platform.cjs }
  if ($LASTEXITCODE -ne 0) { throw 'Le lancement de la plateforme a échoué.' }
} finally { Pop-Location }
