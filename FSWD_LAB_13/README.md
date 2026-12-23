# Kettle & Kiln · Lab 13

## Local Docker deployment

Use Docker Desktop with Linux containers, Compose v2.24.4+, Git and Node 24 in a Windows PowerShell terminal (including VS Code). Run from lab-13. Keep the existing .env. On a fresh installation copy .env.example to .env and set DB_PASSWORD to a random value before starting.

~~~powershell
Set-Location .\FSWD_LAB_13
docker compose config -q
docker compose up -d --build
docker compose ps
node scripts/smoke.js
~~~

Wait for healthy status. Open http://127.0.0.1:8080. Use **docker compose build** for images alone. For an isolated write test run **npm.cmd ci** then **powershell.exe -NoProfile -ExecutionPolicy Bypass -File scripts/verify.ps1** in the app folder. This uses port 18083 and lab13-check_pgdata. It creates test records and retains the test volume.

~~~mermaid
flowchart LR
 Browser -->|localhost 8080| N[Nginx and esbuild bundle]
 N -->|/api via Docker DNS| A[Node HTTP on 3000]
 A -->|TypeORM| P[PostgreSQL 18 on 5432]
 P --> V[(lab13-store_pgdata)]
~~~

The frontend combines ES modules, React catalog components and Axios. Nginx proxies same-origin API requests. Only Nginx publishes a loopback port. Both application images use multi-stage builds and unprivileged users. Compose starts the database first, runs migrations at backend startup and checks the catalog before starting Nginx. A fresh volume receives the original migration data. External PostgreSQL and axios-store_pgdata remain separate. No records are imported automatically.

## Active private repository

The private deployment checkout is in **.publish** under lab-13. Use that checkout for commits to [lab13-store](https://github.com/Sajjad103-lab/lab13-store). The outer Git repository still points to the shared labs project. The original FSWD_LAB_13 holds the runtime .env and release state. After Windows restarts, start Docker Desktop and run these commands from lab-13 in PowerShell. Keep the terminal open. Skip this if the runner is already online.

~~~powershell
$env:LAB13_HOME = (Resolve-Path .\FSWD_LAB_13).Path
Set-Location .runner
.\run.cmd
~~~

The runner is registered only for this private repo. Automatic runner updates were disabled to control disk usage. Install a current official runner before GitHub's update deadline. Keep several GB free on C. Use Actions → Lab 13 CI → Run workflow on main to redeploy. The official PostgreSQL 18 Alpine derivative uses su-exec to drop privileges during initialization.

## Private GitHub setup for a fresh machine

~~~mermaid
flowchart TD
 A[PR or main or manual] --> B[Hosted lint and build]
 B --> C[Compose API tests and restart]
 C --> D[Trivy scan]
 D -->|Private main push or manual only| E[Save tested images]
 E --> F[Hosted GHCR push]
 F --> G[Windows runner pulls SHA]
 G --> H{Health and smoke pass}
 H -->|Yes| I[Record release]
 H -->|No| J[Restore last successful tag if available]
~~~

Use a dedicated empty **private** GitHub repository named lab13-store. Keep forks disabled, restrict write access to trusted maintainers and protect main with review and the verify check where available. Never register this runner on a public or shared repository. Labels alone cannot prevent other workflows from targeting it. Allow Actions and package writes for the publishing workflow. Keep all three GHCR packages private with Actions access inherited from the repository. The automatic GITHUB_TOKEN handles registry authentication. No custom GitHub secrets are required. Database values stay in the local .env. CI generates a temporary password. Stay within included hosted minutes and storage and disable paid overages.

Before pushing, configure the repository runner under Settings → Actions → Runners → New self-hosted runner → Windows x64. From lab-13 run

~~~powershell
$env:LAB13_HOME = (Resolve-Path .\FSWD_LAB_13).Path
New-Item -ItemType Directory -Force .runner
Set-Location .runner
~~~

Run GitHub's displayed download, checksum and extraction commands here. Use the current registration token from that screen, select the default group and work directory, and decline service installation.

~~~powershell
$owner = Read-Host 'GitHub owner'
$registration = Read-Host 'Temporary runner token'
.\config.cmd --url "https://github.com/$owner/lab13-store" --token $registration --name lab13-desktop --labels lab13
.\run.cmd
~~~

Keep Docker Desktop and the terminal running. On restart set LAB13_HOME again before launching run.cmd. Restrict the production environment to main where supported. Use a second terminal from lab-13 to publish only this lab without the parent repository history. Authenticate through Git Credential Manager. Review staged files before committing.

~~~powershell
$owner = Read-Host 'GitHub owner'
git init -b main .publish
git ls-files --cached --others --exclude-standard -- .github FSWD_LAB_13 .gitignore | ForEach-Object {
  if (Test-Path -LiteralPath $_ -PathType Leaf) {
    $dest = Join-Path .publish $_
    New-Item -ItemType Directory -Force (Split-Path $dest) | Out-Null
    Copy-Item -LiteralPath $_ -Destination $dest
  }
}
git -C .publish add .github FSWD_LAB_13 .gitignore
git -C .publish status --short
git -C .publish commit -m "Deploy Lab 13 store"
git -C .publish remote add origin "https://github.com/$owner/lab13-store.git"
git -C .publish push -u origin main
~~~

Use .publish for subsequent commits. The runner still reads the original LAB13_HOME configuration and stores release history there. Select Actions → Lab 13 CI → Run workflow → main for manual deployment. The registry uses ghcr.io/OWNER/lab13-store-lab13-frontend and the corresponding backend and db, tagged main and full commit SHA. CD deploys the SHA using compose.prod.yaml. A failed pull leaves running services alone. A failed update attempts the recorded working SHA. The first deployment has no recorded fallback.

## Operations

For manual rollback after two successful releases, run from the original FSWD_LAB_13 with the previous images cached locally.

~~~powershell
$owner = (Read-Host 'GitHub owner').ToLowerInvariant()
$env:IMAGE_BASE = "ghcr.io/$owner/lab13-store-lab13"
powershell.exe -NoProfile -ExecutionPolicy Bypass -File scripts/rollback.ps1 -Local
Remove-Item Env:IMAGE_BASE
~~~

Rollback changes the three image tags and preserves the database volume. Keep migrations backward compatible and back up PostgreSQL before schema changes. Never use down -v. If startup stalls inspect **docker compose logs --tail 50** locally. Check Docker Desktop, WEB_PORT conflicts and whether .env matches the credentials used when the volume was created. Changing .env does not reset PostgreSQL passwords. For GHCR denial check package Actions access. For queued deployments check the lab13 label and runner status.

## Original non-Docker development notes



Node.js 20+ and PostgreSQL. The server serves the website from `public/` and the REST API from `/api`.
Open the pages through `http://localhost:3000`, not by double-clicking the HTML files (the frontend
uses ES modules and calls the API).

## Database setup

1. Install the npm dependencies:

       npm install

2. Create `.env` from the example if needed:

       npm run setup:env

   This command never overwrites an existing `.env`. Set `DB_PASSWORD` to the password for your PostgreSQL user.
   The app requires `DB_HOST`, `DB_USERNAME`, `DB_PASSWORD`, and `DB_DATABASE`; `DB_PORT` defaults
   to `5432`.
3. Create an empty PostgreSQL database named `ecommerce_db` (or update `DB_DATABASE`).
4. Verify the configured connection, apply migrations, then start the server:

       npm run db:check
       npm run db:migrate
       npm run db:seed
       npm start

The initial migration creates the schema and imports the current `data/db.json` records when that
file exists. If it does not exist, the catalogue and starter reviews from `src/db/seed.js` are
inserted. The JSON file is not modified; PostgreSQL becomes the live application database.
`db:seed` can also be run after migration; it inserts missing starter products/reviews without
overwriting existing rows. Migrations are tracked by TypeORM, and `synchronize` is disabled.

### Migration commands

    npm run migration:show
    npm run migration:run
    npm run migration:revert

`migration:revert` runs the latest migration's `down` method. The initial migration refuses to drop
its tables while any store rows exist, so back up and deliberately clear/archive data before
reverting a populated database.

## pgAdmin 4

1. In pgAdmin, register/connect to a server with host `localhost`, port `5432`, maintenance database
   `postgres`, and the PostgreSQL username/password configured in `.env`.
2. In the server tree, right-click **Databases** → **Create** → **Database...**, enter
   `ecommerce_db`, then save.
3. Set the same host, port, username, password, and database name in `.env`, then run the migration
   command above.
4. Refresh the database tree and inspect **Schemas → public → Tables**. The migration creates
   `users`, `sessions`, `products`, `reviews`, `cart_items`, `orders`, `order_items`, and
   `typeorm_migrations`.

## Backend structure

route → controller → validator → service → TypeORM repository
(controllers call `requireUser()` for protected endpoints; CORS and static files live in `app.js`)

    src/
      config/        environment loading, port, shipping rules
      core/          router, HttpError, JSON body reader
      db/            TypeORM entities, data source, migrations, starter data
      utils/         money, validators
      modules/       auth | products | reviews | cart | orders
                     each has: *.routes.js, *.controller.js, *.validator.js, *.service.js

The schema reflects the existing application: users and sessions, products (category is currently a
product field), reviews, cart lines, orders, and order-item snapshots. Checkout contact and delivery
details are stored on each order; there is no separate address book or payment processing module.

## Frontend build

The home-page product catalogue is rendered with React. `npm start`, `npm run dev`, and
`npm run start:dev` build the shared browser bundle automatically. To build it manually, run
`npm run build:frontend`.

All pages use Axios through public/js/services/http.js. Set VITE_API_URL in .env
to override /api (for example http://localhost:3000/api for Live Server).
The esbuild script embeds only this public setting. Rebuild after changes.
Node serves React and the API together at http://localhost:3000.

## Frontend

    public/js/
      app.js           entry: navbar + the controller for the current page
      controllers/     home, auth (signup/login), cart, checkout
      services/        http (Axios + Bearer token), session, auth, product, cart, review, order
      views/           navbar, product card, cart rows, reviews, toast, product art
      utils/           dom, format, form, nav, errors

Product pictures are in `public/img/products/*.svg`. To use real photos, drop .jpg/.png/.webp
files in that folder and update each product's image path in `src/db/seed.js` (and in the database
for an already-migrated installation).

## Behaviour and API test

- Cart, orders, reviews, and accounts are stored in PostgreSQL.
- Cart and checkout need a login; guests are sent to the login page and back.
- Prices, shipping ($5, free over $50), and totals come from the API.
- With the server running, run `npm test` to exercise the sample API workflow.
- For watch mode during development, run `npm run start:dev` (or `npm run dev`).


## Recovery after Docker storage errors

Free several GB on the drive containing Docker Desktop data. Restart Docker Desktop after checking other workloads. From FSWD_LAB_13 run the following without deleting volumes.

~~~powershell
docker compose up -d --build --wait --wait-timeout 120
docker compose ps
node scripts/smoke.js
docker run --rm -v "${PWD}/../.github:/work/.github:ro" -w /work rhysd/actionlint:1.7.7 -config-file .github/actionlint.yaml .github/workflows/ci.yml .github/workflows/cd.yml
foreach ($image in 'lab13-store-frontend:dev','lab13-store-backend:dev','lab13-store-db:dev') {
  docker run --rm -v /var/run/docker.sock:/var/run/docker.sock -v lab13-cache:/root/.cache aquasec/trivy:0.69.3 image --scanners vuln --severity CRITICAL --ignore-unfixed --exit-code 1 $image
  if ($LASTEXITCODE) { throw "Scan failed for $image" }
}
~~~

If Docker still reports I/O errors, stop retrying and use Docker Desktop diagnostics. Avoid factory reset or volume cleanup.

CD retries failed pushes up to three times. The runner pulls each private SHA tag with a job-scoped Docker configuration. If GHCR cannot serve the images, the runner imports the tested image archive from the same private run. Both paths require successful publication. Check the Pull private release log for the source.
