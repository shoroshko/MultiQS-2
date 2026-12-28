$ErrorActionPreference = 'Stop'

$repoRoot = Split-Path -Parent $PSScriptRoot
Push-Location $repoRoot

try {
    if (-not (Test-Path "package-lock.json")) {
        throw "package-lock.json was not found. Run this script from a complete MultiQS checkout."
    }

    Write-Host "Installing frontend dependencies..."
    npm ci
    if ($LASTEXITCODE -ne 0) { throw 'npm ci failed.' }

    Write-Host "Building Angular production files..."
    npm run build
    if ($LASTEXITCODE -ne 0) { throw 'Angular production build failed.' }

    $angularIndex = Join-Path $repoRoot "dist/multiqs/browser/index.html"
    if (-not (Test-Path $angularIndex)) { throw "Angular build output was not found at dist/multiqs/browser." }

    $publishDirectory = Join-Path $repoRoot "publish/monsterasp"
    if (Test-Path $publishDirectory) { Remove-Item $publishDirectory -Recurse -Force }

    Write-Host "Publishing the combined ASP.NET Core + Angular application..."
dotnet publish "backend/MultiQS.Api/MultiQS.Api.csproj" --configuration Release --output $publishDirectory
    if ($LASTEXITCODE -ne 0) { throw 'dotnet publish failed.' }

    if (-not (Test-Path (Join-Path $publishDirectory "wwwroot/index.html"))) {
        throw "The published package does not contain wwwroot/index.html."
    }

    Write-Host "Deployment package created successfully:"
    Write-Host $publishDirectory
    Write-Host "Upload the CONTENTS of this folder to the website application root."
}
finally {
    Pop-Location
}
