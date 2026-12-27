# Creates .env with random secrets (if missing) and copies them to .NET user secrets,
# so the API works both in Docker and with "dotnet run". Safe to run again.
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent
$envFile = Join-Path $root '.env'

function New-Secret {
    $bytes = New-Object byte[] 32
    $rng = [Security.Cryptography.RandomNumberGenerator]::Create()
    $rng.GetBytes($bytes)
    $rng.Dispose()
    return -join ($bytes | ForEach-Object { $_.ToString('x2') })
}

if (-not (Test-Path $envFile)) {
    $lines = @(
        "POSTGRES_PASSWORD=$(New-Secret)"
        "JWT_SIGNING_KEY=$(New-Secret)"
        'ADMIN_EMAIL=admin@allez.local'
        "ADMIN_PASSWORD=$(New-Secret)"
    )
    [IO.File]::WriteAllLines($envFile, $lines)
    Write-Host 'Created .env with random secrets.'
}

$values = @{}
foreach ($line in [IO.File]::ReadAllLines($envFile)) {
    if ($line -match '^([A-Z_]+)=(.*)$') { $values[$Matches[1]] = $Matches[2] }
}

$secrets = @{
    'ConnectionStrings:Default' = "Host=localhost;Port=5433;Database=allez;Username=allez;Password=$($values.POSTGRES_PASSWORD)"
    'Jwt:SigningKey'            = $values.JWT_SIGNING_KEY
    'Seed:AdminEmail'           = $values.ADMIN_EMAIL
    'Seed:AdminPassword'        = $values.ADMIN_PASSWORD
}
$api = Join-Path $root 'backend/src/Allez.Api'
foreach ($key in $secrets.Keys) {
    dotnet user-secrets set $key $secrets[$key] --project $api | Out-Null
    if ($LASTEXITCODE -ne 0) { throw "Could not store the user secret '$key'." }
}
Write-Host 'User secrets are set. The admin login is in .env.'
