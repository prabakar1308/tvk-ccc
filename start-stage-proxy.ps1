Write-Host "==================================================" -ForegroundColor Cyan
Write-Host "Starting GCP IAP Tunnel to Postgres VM (Staging)" -ForegroundColor Cyan
Write-Host "Listening on: 127.0.0.1:5433" -ForegroundColor Green
Write-Host "==================================================" -ForegroundColor Cyan

gcloud compute start-iap-tunnel tcc-postgres-vm 5432 `
    --local-host-port=127.0.0.1:5433 `
    --zone=us-central1-a `
    --project=tvk-command-centre-uat
