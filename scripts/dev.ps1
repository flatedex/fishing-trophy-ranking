$ErrorActionPreference = "Stop"
$composeArgs = @($args)

if (-not (Get-Command docker -ErrorAction SilentlyContinue)) {
    throw "Docker is not installed. Install Docker Desktop and try again."
}

docker compose version | Out-Null
if ($LASTEXITCODE -ne 0) {
    throw "Docker Compose v2 is not available."
}

$root = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$envFile = Join-Path $root ".env"
$envExample = Join-Path $root ".env.example"
if (-not (Test-Path $envFile) -and (Test-Path $envExample)) {
    Copy-Item $envExample $envFile
    Write-Host "Created .env from .env.example. Edit it if you need different ports or secrets."
}

Push-Location $root
try {
    & docker compose up --build @composeArgs
    $code = $LASTEXITCODE
}
finally {
    Pop-Location
}
exit $code
