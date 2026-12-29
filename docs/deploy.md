# Deploy runbook

How FreuTransfer runs in production and how to operate it. Decisions behind it: ADR 0002 (OVH VPS,
Docker Compose), ADR 0004 (Cloudflare Tunnel), ADR 0006 (releases and backups).

**Address:** https://freutransfer.aelshafey.com · **Server:** the owner's OVH VPS, shared with other
projects (all of them, with the names and ports each has taken: `docs/PROJECTS.md` in the server's
repo `aelshafey-server`), folder `~/apps/freutransfer`, Compose project `freutransfer-prod`.

```
Cloudflare ──tunnel──▶ web (nginx) ─┬─ /v1/*, /health ─▶ api ──▶ db (Postgres)
(outbound only)                      └─ everything else: the built page
```

| Service | Image | Runs |
|---|---|---|
| `db` | `postgres:18.6` | always; data in the `pgdata` volume; no port |
| `migrate` | `freutransfer-migrate` | once per start: `prisma migrate deploy`, then exits |
| `seed` | `freutransfer-api` | once per start: loads verified provider data from `data/manual`, then exits |
| `api` | `freutransfer-api` | always; Express on port 3000 inside the network |
| `web` | `freutransfer-web` | always; nginx on 8080 inside the network: the page + routing (`apps/web/nginx.conf`) |
| `tunnel` | `cloudflare/cloudflared` | always on the server (profile `tunnel`); dials out to Cloudflare |
| `collect` | `freutransfer-api` | always; the reference rates from Frankfurter now and every hour (ADR 0007) |
| `backup` | `postgres:18.6` | always; a database dump now and every 24 hours, kept 14 days in the `backups` volume |
| `offsite` | `rclone/rclone` | always on the server (profile `offsite`); copies the dumps to Cloudflare R2 every 6 hours, kept 30 days |

Nothing publishes a port on the server. Ports 80/443 belong to the server's edge (a Caddy in
`~/apps/edge`, repo `aelshafey-server`, since 2026-12-03), which FreuTransfer doesn't go through: the
tunnel dials out to Cloudflare. Other projects' containers, volumes and images are never touched.

## Run it locally

Needs Docker Desktop running. Uses a throwaway password; no tunnel, no GitHub images.

```sh
# once: a local .env.prod (git-ignored) with only a password
printf 'POSTGRES_PASSWORD=%s\n' "$(openssl rand -hex 32)" > .env.prod

# build the images and start everything (waits until healthy)
docker compose -f compose.prod.yml -f compose.local.yml --env-file .env.prod up -d --build --wait
```

Then open http://127.0.0.1:8080 (`compose.local.yml` adds this one local port), or:

```sh
curl http://127.0.0.1:8080/health
curl "http://127.0.0.1:8080/v1/compare?from=CHF&to=EUR&amount=2500"
```

Stop with `docker compose -f compose.prod.yml -f compose.local.yml --env-file .env.prod down`
(add `-v` to also delete the local production database).

Notes:
- `pnpm install` inside the images prints that Prisma doesn't support Node 26. Prisma's package says
  `"node": ">=24.0"` (checked 2026-11-11); the message is outdated and harmless.
- The images are built from the repo root; `.dockerignore` keeps `.env*`, tests, docs and
  `node_modules` out of them (the images are public on GHCR).

## How a deploy works

`scripts/deploy.sh <commit id>`, on the server, in a copy of this (public) repository:
1. accepts only a 40-character commit id of a commit on `main` (the newest or an older one, for a
   rollback; never `dev` or another branch, ADR 0017), and only one deploy at a time;
2. checks that commit out (the server always equals one commit of the repo; `.env.prod` is
   git-ignored and never touched);
3. pulls that commit's images from GHCR (built by CI, never on the server);
4. **backs up the database** (unless it isn't running yet): a failed backup stops the deploy, so
   migrations never run without a dump taken just before them;
5. runs the new version's **migrations and seed while the old version keeps serving**: if either
   fails (a bad migration, an edited or deleted history row, a value the database refuses), the
   deploy stops with nothing replaced and the site stays up;
6. records the tag in `.env.prod`, starts the new version (`migrate` → `seed` → `api` → `web`) and
   waits until everything is healthy;
7. deletes FreuTransfer's images of older commits (never UrConnections' images).

It refuses to run unless `.env.prod` has `IMAGE_PREFIX=ghcr.io/…` and
`COMPOSE_PROFILES=tunnel,offsite`.

After a merge into `main` (a release: a pull request from `dev` into `main`), CI builds and pushes
the images and the `deploy` job waits for the owner's
approval; then GitHub runs that script over SSH and checks `/health` from outside (ADR 0006).

## First deploy (stage 3e-3)

### 1. Owner: Cloudflare Tunnel (about 10 minutes)
1. Cloudflare dashboard → **Zero Trust** → **Networks** → **Tunnels** → **Create a tunnel** →
   type **Cloudflared** → name `freutransfer` → save.
2. On the "Install connector" screen, copy the **token** (the long string after `--token`). Don't
   install anything: the `tunnel` container is the connector. Keep the token private.
3. Add a **public hostname** (newer dashboards may call it a *published application route*):
   subdomain `freutransfer`, domain `aelshafey.com`, path empty, service type **HTTP**, URL
   **`web:8080`**. Cloudflare creates the DNS record itself.

### 2. Owner: make the images public (once, after the first deploy with this workflow)
GitHub → your profile → **Packages** → `freutransfer-api`, `freutransfer-migrate`,
`freutransfer-web` → **Package settings** → **Change visibility** → **Public**. GitHub creates
packages as private even for a public repository; public ones need no password on the server.

### 3. Claude (with the owner's OK): the repository on the server
```sh
ssh ubuntu@<server-ip>    # the VPS address: OVH control panel, or the owner's password manager
git clone https://github.com/Abdelrahman-Elshafey/FreuTransfer.git ~/apps/freutransfer
```

### 4. Owner: the secrets file on the server
```sh
cd ~/apps/freutransfer
cp .env.prod.example .env.prod && chmod 600 .env.prod
sed -i "s/^POSTGRES_PASSWORD=.*/POSTGRES_PASSWORD=$(openssl rand -hex 32)/" .env.prod
nano .env.prod   # paste the tunnel token after TUNNEL_TOKEN=, save
```
The password and the token stay on the server; never in git or a chat.

### 5. Claude (with the owner's OK): deploy by hand
```sh
cd ~/apps/freutransfer
sh scripts/deploy.sh <commit id of the newest main merge>
dc() { docker compose -f compose.prod.yml --env-file .env.prod "$@"; }
dc ps -a                                       # migrate and seed: Exited (0); the rest: healthy
dc exec web wget -qO- http://127.0.0.1:8080/health
curl -s https://freutransfer.aelshafey.com/health
```
Then check the page in all four languages, and that the other projects are still healthy
(`docker ps`: every container `Up`; the list is in the server repo's `docs/PROJECTS.md`).

### 6. Owner: switch on automatic deploys (about 10 minutes)
1. **A key only for deploys**, on your PC (PowerShell; no passphrase, because GitHub uses it unattended):
   ```powershell
   ssh-keygen -t ed25519 -N '""' -C freutransfer-deploy -f "$HOME/.ssh/freutransfer_deploy"
   ```
2. **On the server, allow that key to run only the deploy script.** Send Claude the *public* key
   (`freutransfer_deploy.pub`, safe to share), or add this line yourself to `~/.ssh/authorized_keys`:
   ```
   command="sh /home/ubuntu/apps/freutransfer/scripts/deploy.sh",restrict ssh-ed25519 AAAA… freutransfer-deploy
   ```
3. **GitHub → repository → Settings → Environments → New environment** `production`:
   - **Required reviewers:** yourself (every deploy waits for your click);
   - **Deployment branches and tags:** selected branches → `main` (until 2026-11-21: `dev`);
   - **Environment secret** `DEPLOY_SSH_KEY`: the whole content of the *private* key file
     `freutransfer_deploy` (never share it anywhere else).
4. **Settings → Secrets and variables → Actions → Variables** (repository variables):
   - `DEPLOY_KNOWN_HOSTS`: the server's host key line, which Claude reads from the server and
     checks against its fingerprint;
   - `DEPLOY_HOST`: the server's IP address (not written in this public repository). Add this one **last**: the deploy job is skipped until it
     exists, so nothing tries to deploy before the server is ready.

## Update, roll back, look around

- **Update:** merge the work into `dev` as usual; to release it, open a pull request from `dev`
  into `main` ([compare link](https://github.com/Abdelrahman-Elshafey/FreuTransfer/compare/main...dev)),
  merge it once CI passes, then approve the deploy in the Actions tab (or run
  `sh scripts/deploy.sh <commit id>` on the server).
- **Roll back:** Actions → an older successful run → **Re-run jobs** (or the script with the older
  commit id). Two limits, because the database only moves forward:
  - past a **schema change**: migrations are never undone, so fix it with a new migration;
  - past a **data change** (entries added to `data/manual/fee-schedules.json` since that commit):
    the older commit's seed finds stored entries missing from its files and stops the deploy; the
    running version stays. Undo the bad change with a new pull request that keeps the data files
    instead (ADR 0009).
- **Logs:** `dc logs -f api` (or `web`, `tunnel`; `dc logs migrate seed` for the last start).
- **Database shell:** `dc exec db psql -U freu -d freu_transfer`.
- Every start re-runs `migrate` and `seed`; both are safe to repeat (no new migration = nothing to
  do; already stored rows are skipped). The seed stops with an error, and the deploy with it, when
  a stored history row was edited in the files or deleted from them. A deploy runs both before it
  replaces anything; a plain `dc up` by hand with new images doesn't: there a failed seed leaves
  the API stopped (`dc logs seed` says why).
- **Take a provider off the site:** never delete its entries. Add a withdrawal entry to
  `data/manual/fee-schedules.json` (`"withdrawn": true`, the provider and corridor, a new
  `checkedAt`, a source link and the reason in `note`, `"status": "verified"`) and deploy (ADR 0009).

## Collector (stage 4)

`collect` runs `packages/collectors/src/collect-cli.ts` at start and then every hour (ADR 0007).
Each run asks Frankfurter for the last 10 days of every corridor's reference rate (source pinned:
ECB for EUR), stores the response as received, then the new days. A missed hour, or a server
outage of up to 10 days, repairs itself on the next run. The first day of an answer can be up to 5
days before the window: Frankfurter starts at the last publication on or before it (a window
starting on a Sunday begins with Friday's rate). Until 2026-11-18 the collector refused such an
answer, so the runs of 17 and 18 Nov 2026 show `failed` in `collector_runs`.

```sh
dc logs --since 24h collect     # collect: CHF→EUR (ecb): 1 new, 7 already stored · run 42 succeeded
dc exec db psql -U freu -d freu_transfer -c "select id, status, started_at, error from collector_runs order by id desc limit 5"
dc exec db psql -U freu -d freu_transfer -c "select as_of, rate, source from mid_market_rates order by as_of desc limit 10"
dc exec collect node packages/collectors/src/collect-cli.ts      # one run now
```

- **A failed run** (`collect: FAILED …`, status `failed` with the reason) changes nothing that was
  stored and is retried the next hour. The daily check ("Monitoring" below) e-mails you once the
  newest rate is more than 4 days old; at more than 5 the page also warns every visitor
  (`MID_RATE_MAX_AGE_DAYS`). Look at the `collect` logs then.
- **"the ecb rate of … changed from … to …"**: Frankfurter now reports a different value for a day
  already stored. The stored value is kept (append-only) and every run fails until someone looks:
  compare both raw responses (`raw_observations`) and decide.
- `collect` has no health check: the image's check asks the API on port 3000, which doesn't run
  there, and an unhealthy container would make every deploy fail (`up --wait`).

## Security headers and the request limit (stage 7a)

`web` (nginx) adds the security headers to every response (`apps/web/security-headers.conf`,
included in each `location` of `apps/web/nginx.conf`) and limits each visitor to 10 API requests a
second, bursts of 20 (a comparison sends 7 at once). The visitor is the address Cloudflare sends in
`CF-Connecting-IP`; without the tunnel (locally) it's the Docker gateway. Over the limit, nginx
answers `429` as a problem (`application/problem+json`) itself, without asking the API.
`apps/web/src/nginx.integration.test.ts` checks both on the real image (Docker must run).

```sh
curl -sI https://freutransfer.aelshafey.com/ | grep -i -E "content-security|strict-transport"
dc logs --since 1h web | grep '" 429 '    # visitors who hit the limit
```

## Backups (stage 3e-4)

Two copies, because a dump on the server dies with the server (OVH's Strasbourg data center burned
down in 2021):

| Copy | Where | When | Kept |
|---|---|---|---|
| `backup` (`deploy/backup/backup.sh`) | `backups` volume on the server | at start, every 24 h, and before every deploy | 14 days |
| `offsite` (`deploy/backup/offsite.sh`) | Cloudflare R2 bucket `freutransfer-backups` | every 6 h, new dumps only | 30 days |

- A dump is `freutransfer-YYYYMMDD-HHMMSS.dump` (UTC time, `pg_dump` custom format). The age used to
  delete old dumps is the time in the name, and the **newest dump is never deleted**, so if backups
  stop, the last good one stays (`deploy/backup/old-dumps.sh`).
- A failed round is logged (`backup: FAILED`, `offsite: … FAILED`) and retried at the next round.
  The daily check ("Monitoring" below) e-mails you when the newest copy in R2 is more than 31
  hours old; then look at `dc logs --since 48h backup offsite`.
- The scripts are mounted as a folder and each round starts them anew, so a deploy that changes them
  needs no restart.
- Tested in `deploy/backup.test.ts` with the production images: a dump restores to the same data, a
  failed dump leaves no partial file and keeps the old ones, old dumps go and others stay, copies
  in R2 outlive the server's 14 days, the newest copy is kept.

### Owner: the R2 bucket and its key (once)
1. Cloudflare dashboard → **R2 Object Storage** → **Create bucket** → name `freutransfer-backups`,
   location automatic, storage class Standard. Leave public access off.
2. R2 overview → **Manage API tokens** → **Create Account API token**: name `freutransfer-backups`,
   permission **Object Read & Write**, **only the bucket `freutransfer-backups`**, TTL forever. A
   stolen key then reaches nothing else (not UrConnections' bucket).
3. Keep the **Access Key ID**, **Secret Access Key** and the **S3 endpoint**
   (`https://<account id>.r2.cloudflarestorage.com`) from the page shown once.
4. On the server, before the deploy that brings this change:
   ```sh
   cd ~/apps/freutransfer
   nano .env.prod
   ```
   Change `COMPOSE_PROFILES=tunnel` to `COMPOSE_PROFILES=tunnel,offsite`, and add at the end:
   ```
   OFFSITE_S3_ENDPOINT=https://<account id>.r2.cloudflarestorage.com
   OFFSITE_S3_BUCKET=freutransfer-backups
   OFFSITE_S3_ACCESS_KEY_ID=<access key id>
   OFFSITE_S3_SECRET_ACCESS_KEY=<secret access key>
   ```
   Check without showing the secrets:
   ```sh
   awk -F= '/^(OFFSITE_|COMPOSE_PROFILES)/ {print $1, (length($2) ? "set" : "EMPTY")}' .env.prod
   ```

### Check
```sh
dc logs backup offsite                       # backup: wrote …  ·  offsite: N dumps in r2:freutransfer-backups
dc exec -T offsite sh /scripts/offsite.sh    # copy now
dc exec -T offsite sh -c 'rclone lsf "r2:$OFFSITE_S3_BUCKET"'
```

### Restore drill (after setting it up, and after any big change)
Always from **R2**, the copy you would depend on if the server were gone, into a scratch database,
so the live site isn't touched:
```sh
FILE=$(dc exec -T offsite sh -c 'rclone lsf --include "freutransfer-*.dump" "r2:$OFFSITE_S3_BUCKET"' | sort | tail -1)
dc exec -T db createdb -U freu restore_check
dc exec -T offsite sh -c "rclone cat \"r2:\$OFFSITE_S3_BUCKET/$FILE\"" | dc exec -T db pg_restore -U freu --no-owner -d restore_check
COUNTS="select table_name, (xpath('/row/c/text()', query_to_xml(format('select count(*) as c from public.%I', table_name), false, true, '')))[1]::text from information_schema.tables where table_schema = 'public' order by 1"
dc exec -T db psql -U freu -d freu_transfer -tA -c "$COUNTS" > /tmp/live.txt
dc exec -T db psql -U freu -d restore_check -tA -c "$COUNTS" > /tmp/restored.txt
diff /tmp/live.txt /tmp/restored.txt && echo "restore drill passed"
dc exec -T db dropdb -U freu restore_check
```
Equal counts in every table = passed (data written after the dump would show as a difference).

### Real restore (lost volume or new server)
Deploy the stack, stop what writes (`dc stop api`), then restore the chosen dump over the database:
```sh
dc exec -T offsite sh -c "rclone cat \"r2:\$OFFSITE_S3_BUCKET/$FILE\"" | dc exec -T db pg_restore -U freu --no-owner --clean --if-exists -d freu_transfer
dc up -d --wait
```

## Logs and hardening (every service, `compose.prod.yml`)
- **Logs:** at most 3 files of 10 MB per service, the oldest overwritten. The privacy page states
  this limit, and `deploy/compose.test.ts` keeps the two equal. It no longer depends on the
  server's `/etc/docker/daemon.json` (the server's runbook: `aelshafey-server`, `docs/SERVER_SETUP.md`
§7), which stays as it is.
- **Hardening:** every service runs with `no-new-privileges` and without Linux capabilities. Only
  `db` adds back the five its start script needs (CHOWN, DAC_OVERRIDE, FOWNER, SETGID, SETUID) to
  hand the data folder to the postgres user. Checked on a fresh and an existing database, a backup,
  rclone copying dumps and cloudflared starting.
- If an image update ever needs a capability, the service fails at start and `up --wait` stops the
  deploy: add only that capability to the service, with the reason.

## Monitoring (daily check from outside)
`.github/workflows/monitor.yml` runs every day at 07:00 UTC on GitHub, not on the server, so it also
notices when the whole server is down. It runs `deploy/monitor/monitor-cli.ts` and fails when:
- the site gives no comparison in a direction;
- the newest reference rate is more than 4 days old (the collector has stopped);
- a provider is listed as a data error (`implausible_cost`, `no_reference_rate`);
- a price is no longer ranked, or will stop being ranked within 7 days (the re-check reminder);
- the newest dump in R2 is more than 31 hours old (`backup` or `offsite` has stopped), or the
  bucket can't be listed.

A failed run e-mails you, with each problem in the run's summary. Run it any time: Actions tab →
**Monitor** → **Run workflow**. It runs from the default branch (`main`, ADR 0017),
so a change to it takes effect with the next release.

### Owner: set it up (once, about 10 minutes)
1. **A read-only key for the bucket.** Cloudflare dashboard → R2 → **Manage API tokens** →
   **Create Account API token**: name `freutransfer-monitor`, permission **Object Read only**,
   **only the bucket `freutransfer-backups`**, TTL forever. Keep the Access Key ID and the Secret
   Access Key. (Not the backup key: this one can't change or delete anything.)
2. **GitHub → the repository → Settings → Secrets and variables → Actions:**
   - Secrets: `MONITOR_S3_ACCESS_KEY_ID`, `MONITOR_S3_SECRET_ACCESS_KEY`.
   - Variables: `MONITOR_S3_ENDPOINT` = `https://<account id>.r2.cloudflarestorage.com` (the same as
     `OFFSITE_S3_ENDPOINT`), `MONITOR_S3_BUCKET` = `freutransfer-backups`.
3. **E-mail on failure:** your GitHub profile → Settings → **Notifications** → **Actions**: e-mail
   on, "only notify for failed workflows". GitHub sends a scheduled run's failure to whoever last
   changed its `cron` line, which is you (the commit's author).
4. Actions tab → **Monitor** → **Run workflow**: it should end green ("monitor: all fine").

GitHub pauses scheduled workflows in a public repository without activity for 60 days; a push wakes
it. (GitHub docs, "Events that trigger workflows", section schedule: default branch only, the
notification goes to who last changed the cron line, the 60 days; Cloudflare docs "R2 API tokens",
modified 2026-10-01: "Object Read only" = read and list objects in specific buckets. Both read
2026-11-21.)

