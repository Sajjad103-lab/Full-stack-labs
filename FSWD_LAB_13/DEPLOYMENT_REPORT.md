# Lab 13 deployment report

Kettle & Kiln uses an Nginx frontend, a Node.js REST service and PostgreSQL 18 on a private Compose network. The deployment uses the existing multi-stage Dockerfiles and a dedicated lab13-store volume. No other lab data was migrated or deleted.

GitHub-hosted CI installs dependencies, lints, builds, tests through Nginx, restarts PostgreSQL and scans images. Successful private main runs transfer the tested images to GHCR through a separate publishing job. The Windows runner deploys the commit tag, checks readiness and attempts the previous release on failure.

## Local observations

- Both images built with cache. All three services initially became healthy. Logs confirmed PostgreSQL readiness and API startup. HTTP smoke checks found eight products.
- The isolated production override passed signup, rejected and valid login, cart operations, reviews, checkout and order history. The order count increased by one after restarting PostgreSQL.
- A deliberately missing image triggered restoration of dev. Smoke tests passed after recovery. A running but unhealthy replacement was not separately tested.
- ESLint passed. Actionlint parsed both workflows and flagged the custom lab13 label. Its configuration now declares that label. Actionlint passed both workflows on recheck.
- During the Trivy download C drive free space fell to about 10 MB. Docker reported disk I/O errors and the storefront temporarily returned HTTP 500. After restarting Docker Desktop, all services became healthy and two smoke tests passed with eight products. The local scan was interrupted. Hosted scans subsequently passed.
- GitHub Actions [run 51391160936](https://github.com/Sajjad103-lab/lab13-store/actions/runs/51391160936) passed verification, GHCR publication and deployment. The private Windows runner pulled all three images directly from GHCR. The fallback was skipped. All running tags matched 656aff41cd549d74bbfab019330d02fe63638f34. All services were healthy and the storefront returned eight products. The first production release has no preceding production SHA to restore.

## Evidence to insert

1. After recovery, capture docker compose ps, the storefront and the smoke test.
2. Capture scripts/verify.ps1 showing persistence and recovery.
3. After private setup, capture the CI checks, GHCR SHA tags and Windows deployment job. Exclude credentials.
