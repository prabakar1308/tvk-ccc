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

Write-Host "Starting Manual Staging Deployment to GCP (BACKEND ONLY)..." -ForegroundColor Cyan
Write-Host "Project: $ProjectId" -ForegroundColor Gray
Write-Host "Region: $Region" -ForegroundColor Gray
Write-Host "Image Tag: $Tag" -ForegroundColor Gray

# Ensure docker is configured with gcloud
Write-Host "`nAuthorizing Docker with gcloud..." -ForegroundColor Yellow
gcloud auth configure-docker $GarLocation --quiet

# 2. BACKEND DEPLOYMENT
Write-Host "`n----------------------------------------" -ForegroundColor Cyan
Write-Host "BACKEND DEPLOYMENT" -ForegroundColor Yellow
Write-Host "----------------------------------------" -ForegroundColor Cyan
$BackendImage = "$GarLocation/$ProjectId/$Repository/tcc-backend-staging:$Tag"
Write-Host "Remotely building Backend Image using Google Cloud Build..." -ForegroundColor Green
gcloud builds submit ./backend --tag $BackendImage --project $ProjectId --quiet

Write-Host "Parsing backend/.env.staging..." -ForegroundColor Gray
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
$deployArgs = @(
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
    $deployArgs += "--set-env-vars=$($BackendVars -join ',')"
}
& gcloud @deployArgs

Write-Host "`n========================================" -ForegroundColor Green
Write-Host "✅ Backend Deployment to Staging Complete!" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green
