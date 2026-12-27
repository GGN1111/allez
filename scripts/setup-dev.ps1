# Fills .env with random secrets (only missing ones) and copies them to .NET user secrets,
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

$values = @{}
if (Test-Path $envFile) {
    foreach ($line in [IO.File]::ReadAllLines($envFile)) {
        if ($line -match '^([A-Z_]+)=(.*)$') { $values[$Matches[1]] = $Matches[2] }
    }
}

# A file saved without a final line break would otherwise glue the next setting to its last line.
if ((Test-Path $envFile) -and [IO.File]::ReadAllText($envFile) -match '[^\n]\z') {
    [IO.File]::AppendAllText($envFile, "`n")
}

# Only missing settings are added, so existing passwords keep working with the existing database.
foreach ($name in 'POSTGRES_PASSWORD', 'JWT_SIGNING_KEY', 'STORAGE_SECRET_KEY', 'ADMIN_EMAIL', 'ADMIN_PASSWORD') {
    if ($values[$name]) { continue }
    $values[$name] = if ($name -eq 'ADMIN_EMAIL') { 'admin@allez.local' } else { New-Secret }
    [IO.File]::AppendAllText($envFile, "$name=$($values[$name])`n")
    Write-Host "Added $name to .env."
}

$secrets = @{
    'ConnectionStrings:Default' = "Host=localhost;Port=5433;Database=allez;Username=allez;Password=$($values.POSTGRES_PASSWORD)"
    'Jwt:SigningKey'            = $values.JWT_SIGNING_KEY
    'Storage:AccessKey'         = 'allez'
    'Storage:SecretKey'         = $values.STORAGE_SECRET_KEY
    'Seed:AdminEmail'           = $values.ADMIN_EMAIL
    'Seed:AdminPassword'        = $values.ADMIN_PASSWORD
}
$api = Join-Path $root 'backend/src/Allez.Api'
foreach ($key in $secrets.Keys) {
    dotnet user-secrets set $key $secrets[$key] --project $api | Out-Null
    if ($LASTEXITCODE -ne 0) { throw "Could not store the user secret '$key'." }
}
Write-Host 'User secrets are set. The admin login is in .env.'
