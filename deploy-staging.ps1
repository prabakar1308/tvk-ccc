param(
    [switch]$MigrateDb = $true
)

$ErrorActionPreference = "Stop"

$ProjectId = "tvk-command-centre-uat"
$Region = "us-central1"
$GarLocation = "us-central1-docker.pkg.dev"
$Repository = "tcc-repo-us"

# Use the git commit hash for the tag if available, otherwise use 'latest'
try {
    $Tag = (git rev-parse --short HEAD).Trim()
} catch {
    $Tag = "latest"
}

Write-Host "Starting Manual Staging Deployment to GCP..." -ForegroundColor Cyan
Write-Host "Project: $ProjectId" -ForegroundColor Gray
Write-Host "Region: $Region" -ForegroundColor Gray
Write-Host "Image Tag: $Tag" -ForegroundColor Gray

# Ensure docker is configured with gcloud
Write-Host "`nAuthorizing Docker with gcloud..." -ForegroundColor Yellow
gcloud auth configure-docker $GarLocation --quiet

# 2. BACKEND DEPLOYMENT
Write-Host "`n----------------------------------------" -ForegroundColor Cyan
Write-Host "2. BACKEND DEPLOYMENT" -ForegroundColor Yellow
Write-Host "----------------------------------------" -ForegroundColor Cyan
$BackendImage = "$GarLocation/$ProjectId/$Repository/tcc-backend-staging:$Tag"
Write-Host "Remotely building Backend Image using Google Cloud Build..." -ForegroundColor Green
gcloud builds submit ./backend --tag $BackendImage --project $ProjectId --quiet

# Database Migration
if ($MigrateDb) {
    Write-Host "`nExecuting Database Migration & Seed..." -ForegroundColor Yellow
    & ".\migrate-db-staging.ps1" -BuildImage:$false -ImageTag $Tag
}

Write-Host "`nParsing backend/.env.staging..." -ForegroundColor Gray
$BackendVars = @()
if (Test-Path "backend/.env.staging") {
    foreach ($line in Get-Content "backend/.env.staging") {
        $trimmed = $line.Trim()
        if (-not [string]::IsNullOrWhiteSpace($trimmed) -and $trimmed -notmatch "^#") {
            $parts = $trimmed -split "=", 2
            if ($parts.Count -eq 2) {
                $key = $parts[0].Trim()
                $val = $parts[1].Trim().Trim('"').Trim("'")
                $BackendVars += "$key=$val"
            }
        }
    }
}

Write-Host "Deploying Backend to Cloud Run..." -ForegroundColor Green
$backendDeployArgs = @(
    "run", "deploy", "tcc-backend-staging",
    "--image", $BackendImage,
    "--region", $Region,
    "--project", $ProjectId,
    "--network", "default",
    "--subnet", "default",
    "--vpc-egress", "private-ranges-only",
    "--max-instances", "3",
    "--allow-unauthenticated",
    "--quiet"
)
if ($BackendVars.Count -gt 0) {
    $backendDeployArgs += "--set-env-vars=$($BackendVars -join ',')"
}
& gcloud @backendDeployArgs

# 3. FRONTEND DEPLOYMENT
Write-Host "`n----------------------------------------" -ForegroundColor Cyan
Write-Host "3. FRONTEND DEPLOYMENT" -ForegroundColor Yellow
Write-Host "----------------------------------------" -ForegroundColor Cyan
$FrontendImage = "$GarLocation/$ProjectId/$Repository/tcc-frontend-staging:$Tag"
Write-Host "Remotely building Frontend Image using Google Cloud Build..." -ForegroundColor Green
gcloud builds submit ./frontend --tag $FrontendImage --project $ProjectId --quiet

Write-Host "Parsing frontend/.env.staging..." -ForegroundColor Gray
$FrontendVars = @()
if (Test-Path "frontend/.env.staging") {
    foreach ($line in Get-Content "frontend/.env.staging") {
        $trimmed = $line.Trim()
        if (-not [string]::IsNullOrWhiteSpace($trimmed) -and $trimmed -notmatch "^#") {
            $parts = $trimmed -split "=", 2
            if ($parts.Count -eq 2) {
                $key = $parts[0].Trim()
                $val = $parts[1].Trim().Trim('"').Trim("'")
                $FrontendVars += "$key=$val"
            }
        }
    }
}

Write-Host "Deploying Frontend to Cloud Run..." -ForegroundColor Green
$frontendDeployArgs = @(
    "run", "deploy", "tcc-frontend-staging",
    "--image", $FrontendImage,
    "--region", $Region,
    "--project", $ProjectId,
    "--max-instances", "3",
    "--allow-unauthenticated",
    "--quiet"
)
if ($FrontendVars.Count -gt 0) {
    $frontendDeployArgs += "--set-env-vars=$($FrontendVars -join ',')"
}
& gcloud @frontendDeployArgs

Write-Host "`n========================================" -ForegroundColor Green
Write-Host "✅ Deployment to Staging Complete!" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green
