# Progress

Roadmap from `Project Plan.md` §7. Updated at the end of every stage.

**Now:** stages 0–6 done: v0.1 is live at https://freutransfer.aelshafey.com (four languages, automatic deploys after the owner's approval, backups with off-site copies in Cloudflare R2, the reference rate collected from Frankfurter every hour with a warning when it is older than 5 days; ADR 0006, ADR 0007, `docs/deploy.md`). **Stage 5 done (2026-11-14):** both directions CHF⇄EUR with Wise, Yuh, Revolut and PostFinance, chosen on the page (ADR 0008–0010; Western Union withdrawn on 2026-12-28, ADR 0018). **Stage 6 done (2026-11-18):** design foundation (ADR 0011), breakdown, caveats, my bank vs best, and two plain-SVG charts (ADR 0012): cost by amount and the reference rate over time (`/v1/history`). **Stage 7 done (2026-11-19):** 7a security headers and request limit, 7b language URLs, 7c methodology and privacy pages (no imprint, owner's choice), logs without full IP addresses (ADR 0013), 7d the OpenAPI description and the API page (ADR 0014), 7e the README for reviewers and a favicon. **Next:** stage 8 (backlog) is open; the owner chooses what comes first. Collector fix for windows starting on a weekend merged. Open for the owner: Revolut's weekend markup.

| # | Stage | Status | What it delivers | Done when |
|---|---|---|---|---|
| 0 | Feasibility | ✅ Done (2026-11-10) | Research doc ✅ · Wise removed as a source (ADR 0003) ✅ · app checks ✅ · providers without exact public values dropped ✅ · `docs/feasibility.md` ✅ | Every v1 provider has a confirmed data source **before stage 5** ✅ |
| 1 | Setup | ✅ Done (`d555741`) | Monorepo, Biome, TypeScript, Docker Postgres, CI, `CLAUDE.md`, ADR 0001; renamed to FreuTransfer + OVH hosting (ADR 0002) | CI green on GitHub ✅ |
| 2 | Core engine | ✅ Done (2026-11-10) | `Money`/`Rate` value objects, fee strategies, `computeCost`, rounding, golden + property tests | 2 real calculator results reproduced to the cent ✅ (third skipped by the owner) |
| 3 | v0.1 end-to-end | ✅ Done (2026-11-12): 3a DB ✅ · 3b data ✅ (4 of 4 verified) · 3c API ✅ · 3d page ✅ · 3f languages ✅ · 3e deploy ✅ (3e-1 images · 3e-2 CI · 3e-3 first deploy · 3e-4 backups) | Prisma schema + migrations, first manual provider data (Claude researches → you verify at the banks), `/v1/compare`, results table, page in EN/DE/FR/IT (ADR 0005), **first deploy to the OVH VPS** | Comparison with manual data live on your domain, in four languages |
| 4 | Mid-market + pipeline | ✅ Done (2026-11-13): 4a database ✅ · 4b collector ✅ · 4c hourly `collect` service ✅ · 4e old-rate warning ✅ · 4d one week ✅ (16–20 Nov) | Frankfurter adapter, raw → parse pipeline, `collector_runs`, hourly `collect` service on the VPS (ADR 0007) | A week of daily snapshots stored ✅ (16–20 Nov collected by itself, both directions) |
| 5 | Provider data | ✅ Done (2026-11-14): 5-0 scope ✅ · 5a guard + limits ✅ · 5b withdrawing a provider ✅ · 5c EUR→CHF data ✅ · 5d manual rates at today's reference rate ✅ · 5e corridor choice ✅ | Full provider list: Claude researches fees/rates → you verify → entered as rule-based or manual data; sanity guards | All v1 providers collected; no negative hidden costs |
| 6 | Frontend | ✅ Done (2026-11-18): 6a design foundation ✅ · 6b breakdown ✅ · 6c caveat codes ✅ · 6d my bank vs best ✅ · 6e charts ✅ (6e-1 cost by amount · 6e-2 rate history) | Breakdown table, cost %, freshness labels, charts, "my bank vs best", translated caveat codes | Usable on mobile; every number shows its source; every text in four languages |
| 7 | Polish | ✅ Done (2026-11-19): 7a security headers + request limit ✅ · 7b language URLs ✅ · 7c methodology + privacy ✅ · 7d OpenAPI + API page (7d-1 description ✅ · 7d-2 API page ✅) · 7e README + favicon ✅ | README, methodology and legal texts in four languages, OpenAPI, ADRs, language URLs (World Bank comparison dropped: no CH⇄euro corridor) | A reviewer understands the project in 5 minutes |
| 8 | Later | 🟡 In progress: 8a review answers (ADR 0015) ✅ · 8b operations: daily check, log limits, hardening ✅ · 8c motion, header and footer (ADR 0016) ✅ · deploys from `main` (ADR 0017) ✅ | Intraday rates, receive mode, more corridors, alerts | — |

Legend: ✅ done · 🟡 in progress · ⏭️ next · ⬜ not started

## Log
- **2026-11-04:** Plan v2 → v2.2 and market research. Stage 1 built, committed (`d555741`), pushed; CI green.
  Project renamed to FreuTransfer, fresh local DB, hosting moved to the OVH VPS (ADR 0002). Wise email sent.
- **2026-11-05:** Wise removed as a data source (ADR 0003, plan v2.3). Frankfurter is the only automated
  source; provider prices are rule-based or manual, verified by the owner. Nothing committed yet (owner asked to wait).
- **2026-11-05:** Plan shortened to ~100 lines (v3). Stage 2 built: Money, Rate, fee models (deducted / on top /
  min-max / tiers), quoteFromRule, computeCost; 35 tests incl. property tests. Golden tests wait for real data.
- **2026-11-05:** `docs/design-inspiration.md` (bejamas.com) verified against the live site and completed with
  real colours, fonts and shapes. Used in stage 6.
- **2026-11-05:** Rename + docs committed (`c916e99`) and stage 2 committed (`291479f`), pushed. Stage 3 started:
  `packages/db` (Prisma 7.10.1, migration with CHECK constraints and append-only triggers, repositories,
  Testcontainers tests), `data/manual/` + Zod loader + idempotent `pnpm db:seed` (verified entries only),
  core `compareProviders` use case, `GET /v1/compare` with RFC 9457 errors.
- **2026-11-05:** Code review of everything. Fixed: manual rates now compared with the reference rate of
  the day they were read (not today's); seeding refuses edited history instead of silently skipping it;
  `pnpm dev:api` works without `.env`; `127.0.0.1` instead of `localhost`. Removed unused code
  (`CORE_VERSION`, `Money.zero`, `ROUNDING.down`, extra db exports), shared test-DB helper, CI = `pnpm check`.
  70 tests pass; `/v1/compare` verified end to end against the local DB (draft data).
- **2026-11-05:** Root causes analysed; 16-rule "Definition of done" added to `CLAUDE.md`. knip 6.44.1 added
  to `pnpm check`; it found an unused dependency (`testcontainers`) and an unused export, both removed.
- **2026-11-05:** Markup tier (option A) for allowances like Revolut's (0% up to CHF 1,250, 1% above):
  core `markupFor`, migration `markup_tier` with an all-or-nothing CHECK (a test caught a NULL hole in
  the first version), repository, Zod format, seed. Verified via the API: 1,000 → 0%, 2,500 → 0.50%,
  10,000 → 0.88%. 75 tests. Local dev DB needs a `prisma migrate reset` by the owner (Prisma blocks
  destructive commands from Claude Code).
- **2026-11-05:** 3d results page: form (CHF → EUR) + ranked table, stale/unavailable lists, readable
  errors; `api.ts` with tests; API now sends `totalCostPercent` ("0.95") so the browser does no maths.
  Verified: Vite build, page renders (headless Edge), page → proxy → API → DB returns the ranking. 79 tests.
- **2026-11-05:** Owner screenshots checked against the engine (research doc addendum). Wise and PostFinance
  verified (Wise's fee is *on top*, not deducted: the draft was wrong by 1 cent). Golden test 1 (Wise) passes;
  Revolut's and Wise's EUR→CHF screens show rounded rates, so they can't be golden tests. 80 tests.
- **2026-11-06:** Yuh verified (0.95% from its pricing page) and a second PostFinance reading (0.9256, 06.11)
  with the 06.11 ECB rate; golden test 2 (PostFinance converter: the two shown rates are exact inverses).
  Owner dropped ZKB, Remitly, WorldRemit, TransferGo and XE. UBS key4 FX calculator shows no rates.
- **2026-11-08:** Owner created a `dev` branch: step branches now merge into `dev`, and `dev` into `main`
  only for a release (CLAUDE.md, README; CI also runs on pushes to `dev`). Code review of stage 3. Fixed:
  `pnpm db:seed` now runs in one transaction (a seed that stopped on a conflict left the rows inserted
  before it, and append-only tables can never remove them; a test caught it); every `/v1/compare` row
  now carries the reference rate it was compared with and a manual rate's capture time (CLAUDE.md money
  rule; the page showed only the newest rate); the page no longer hangs on "Comparing…" when the API
  answers 200 with non-JSON; the 30-day re-check limit comes from the API (`recheckDays`) instead of a
  second copy in the page; the Vite proxy and README use `127.0.0.1`. Removed unused code: knip now also
  checks package entry exports (`includeEntryExports`) and found 23 unused core exports; the unused
  rounding-mode option, `Money.isZero` and `USD`. 84 tests pass; API and page verified against a real
  Postgres (curl + headless Chromium).
- **2026-11-09:** Owner decided the sanity guard (Project Plan §9: total cost above 10% or below 0% is a
  data error, listed for checking, not ranked; built in stage 5). Full review of code and docs. Fixed:
  the API printed "listening" and exited with code 0 when its port was taken (Express 5 passes the
  error to the `listen` callback); the cost percentage was rounded twice (6 decimals, then 2), so an
  exact 0.95499% showed as 0.96%: core now keeps it exact and the API rounds once; the page called
  `/api/v1/...` while production forwards `/v1/*`: it now uses `/v1/...` in both (Vite proxy without a
  rewrite); `pnpm db:seed` silently skipped a corridor whose currencies changed: it now stops with a
  conflict; data files accepted any 3-letter currency: now only the ones core supports. The
  2026-11-08 hosting decision is recorded as ADR 0004 (Cloudflare Tunnel; UrConnections' Caddy owns
  80/443), and ADR 0002, CLAUDE.md and the plan point to it. `.env.example` no longer repeats the local
  DB URL. 87 tests pass; API and Vite proxy verified against the local Postgres.
  Prisma agent skills trimmed (owner's choice): only `prisma-cli` and `prisma-client-api` stay, in
  `packages/db/.claude/skills`; the `.agents` and `.windsurf` copies and the 8 skills for other setups
  (Prisma 8, Prisma Compute, Prisma Postgres, MongoDB, v7 upgrade, adapter writing) were removed.
- **2026-11-09 (2):** Second full review of code, docs and packages, and the language groundwork
  (owner: English, German, French, Italian). Fixed: a provider whose data was broken (e.g. a fee
  rule in the wrong currency) was listed as "not available for this amount" instead of failing:
  only the new `AmountNotSupportedError` is caught now; the API and data files accepted `JPY`, a
  currency kept only for a rounding test; the API sent `"-0.00"` as the cost percentage when payout
  rounding put a quote a fraction of a cent above mid (found on the real page; new
  `toFixedString`); the two custom errors used `about:blank` with their own titles, which RFC 9457
  §4.2.1 reserves for the plain status phrase: they now have problem types; the page showed a
  rate's check date in UTC, not Zurich; the research doc still recommended Wise data in §8/§9.
  Patch updates (Biome 2.6.6, knip 6.44.2, supertest 7.3.2, Vite 8.3.6); the duplicate `format`
  script removed. Languages (ADR 0005, plan §5a, CLAUDE.md): no library; typed catalogs in
  `apps/web/src/i18n/` (a missing text fails typecheck), `Intl` formatting from the API's strings,
  Swiss formats, amount input `1'000,50`; the API sends codes instead of English (reason codes,
  problem types) and no longer sends the English research `note`; the response shape is shared in
  `apps/api/src/contract.ts`. 127 tests pass; API checked with curl; production build checked in
  headless Edge in all four languages.
  Committed as `f7af2dd` (review) and `5a2a2e0` (languages) on `step-3/review-3`, pushed.
- **2026-11-10:** Owner decisions: OFX dropped; no cantonal banks; keep only providers with exact public
  values; golden test 3 skipped (stage 2 done with 2 real results); translations accepted, formal
  register. Revolut **verified** from its fee document for Swiss clients (Revolut Bank UAB, valid from
  21 Nov 2025): CHF 1'250 exchange limit a month, 1% fair-usage fee above, weekends 1% (not modelled),
  SEPA in EUR free; the owner's links were the Lithuanian versions of the same terms. **UBS removed**
  ("up to 1.70%" only). Raiffeisen, Western Union and EU banks dropped (no exact public source).
  **Alpian added** as a draft (pricing page: 0.2% FX markup on weekdays, SEPA to the Eurozone free).
  `docs/feasibility.md` written: stage 0 done.
- **2026-11-10:** PRs #1–#3 merged into `dev`. Owner decision: **Alpian removed**; v1 has 4
  providers, all verified (Wise, Yuh, Revolut, PostFinance).
- **2026-11-11:** Server rebooted by the owner (kernel 7.0.0-43; all UrConnections containers came back).
  Owner decisions (ADR 0006): `freutransfer.aelshafey.com`; own folder on the server; images from CI,
  first deploy by hand, then automatic deploys after approval; nightly backups to Cloudflare R2.
  **3e-1:** `apps/api/Dockerfile` (targets `api` and `migrate`: the Prisma CLI stays out of the API
  image), `apps/web/Dockerfile` + `nginx.conf` (page + routing), `compose.prod.yml` (db, migrate, seed,
  api, web, tunnel; no ports), `.env.prod.example`, `compose.local.yml`, `docs/deploy.md`, a test that
  keeps Node/Postgres versions equal across files. Whole stack run locally: migrations + seed, `/health`,
  `/v1/compare`, page in four languages, cache headers, 404s, repeat start, API restart and API down.
- **2026-11-11:** Full review with the method now written in `review.md` (log of findings there).
  Fixed: data links https only (a `javascript:` link was accepted), values with more decimals than
  the database stores, dates in the future, ranking ties independent of the server's language,
  reader-friendly error texts in four languages, third copy of the Postgres version under test.
  For the owner: reference rate has no age limit until stage 4; a provider can't be withdrawn from
  production (stage 5). 141 tests pass; production stack re-run locally.
- **2026-11-11:** Owner decision: deploy from `dev` until v1.0; `main` gets its first release at the
  end (ADR 0006, CLAUDE.md, README updated). **3e-2:** CI builds the three images on every PR and
  pushes them to GHCR after a merge into `dev` (tagged with the commit); a `deploy` job waits for the
  owner's approval (environment `production`) and runs `scripts/deploy.sh <commit>` on the server over
  SSH with a key limited to that script, then checks `/health` from outside. The job is skipped until
  the repository variable `DEPLOY_HOST` exists. Script checked with shellcheck, workflow with
  actionlint; commit-id check tested with 5 bad inputs (incl. `<sha>; rm -rf /`).
- **2026-11-11:** **3e-3: FreuTransfer is live** at https://freutransfer.aelshafey.com. The owner
  cloned the repository to `~/apps/freutransfer`, wrote `.env.prod` (password and tunnel token stay on
  the server) and started the stack for `bf37523`. Checked: migrate and seed exit 0 (5 fee
  schedules), api/web/db healthy, tunnel with 4 connections, `/health`, `/v1/compare` and the page from
  outside; all 7 UrConnections containers healthy. Automatic deploys: deploy key added by the owner as a
  forced command (refuses `ls`, `cat .env.prod`, a short id, `; id` and a shell; tested from outside),
  GitHub environment `production` (owner as reviewer) and host key in `DEPLOY_KNOWN_HOSTS` set up by the owner
  (fingerprint compared with the one already trusted). The reference rate is still the seeded one
  (2026-11-06) until stage 4.
- **2026-11-12:** First automatic deploy (`cb02be7`, PR #7) after the owner's approval: images pulled,
  `migrate`/`seed` exit 0, `api`/`web` replaced and healthy, `db` and `tunnel` not restarted, the
  previous commit's images removed. (The first try was skipped: `DEPLOY_HOST` wasn't a repository
  variable yet.) **3e-4 backups built:** `backup` service (`pg_dump` at start, every 24 h and before
  every deploy in `deploy.sh`; 14 days), `offsite` service (rclone 1.75.2 to Cloudflare R2 every 6 h;
  30 days); old dumps deleted by the time in their name, the newest always kept. 7 tests run the
  scripts in the production images (`deploy/backup.test.ts`, incl. a real restore); two deliberate
  bugs (newest copy deleted, partial file left) were each caught by a test. Run locally: service dump,
  `deploy.sh`'s backup command, restore drill with equal row counts in all 5 tables, `offsite`
  without settings names the missing lines. `deploy.sh` now refuses to run without
  `COMPOSE_PROFILES=tunnel,offsite`. Open: nothing alerts when a backup fails (no stage covers
  monitoring yet; for the owner).
- **2026-11-12:** Focused security review (Cloudflare `security-audit` skill, guidance mode; source
  only, nothing run against the live site). **Fixed:** `deploy.sh` accepted a commit from any branch
  and then ran that commit's own copy of itself, so the deploy key plus a pushed branch could run
  anything on the server without the owner's approval; it now accepts only commits on `dev`
  (4 tests in `deploy/deploy-script.test.ts` on a throwaway repository; removing the check fails 2).
  Checked by reading the tunnel's log: one route, `freutransfer.aelshafey.com` → `web:8080`,
  private-network routing off. **For the owner:** pin the GitHub Actions to commit ids (before
  v1.0); a ruleset protecting `dev` (instructions given). Fine: API input checks, no raw SQL in
  app code, no HTML injection, containers as non-root users, no secrets in the git history.
- **2026-11-12:** **3e-4 done, stage 3 done.** The owner created the R2 bucket and a key limited to it
  and added the values to `.env.prod`; a one-off rclone test on the server uploaded, read and deleted
  a file, and listing all buckets was refused (403). PR #8 (backups + deploy guard) deployed after
  approval (`2bd1d4e`): `deploy.sh` took a backup before the deploy, `backup` and `offsite` run, the
  first copy is in R2 (same size as on the server). **Restore drill from R2 passed** on the server:
  the newest copy restored into a scratch database with the same row counts in all 5 tables
  (scratch database removed). Owner set up a ruleset protecting `dev`.
- **2026-11-12:** Stage 4 planned; owner decision: the collector runs as an hourly Compose service
  instead of a systemd timer (ADR 0007, ADR 0002 updated). Frankfurter checked at the source: free,
  no quotas, `robots.txt` allows all; CHF→EUR (ECB), CHF→EGP (CBE) and CHF→RSD (NBS) work; the two
  hand-entered rates match it. Rates arrive as JSON numbers: the adapter must read their source text
  (a normal parse turned `123456789.1234567891` into `123456789.12345679`). **4a:** migration
  `collector_pipeline`: `collector_runs` (finished exactly once, never deleted), `raw_observations`
  (append-only, belongs to a run), `mid_market_rates.raw_observation_id` (empty for hand-entered
  rates). 7 new database tests; removing two of the rules on purpose made their tests fail. Applied
  locally to a production database with data: existing rates kept, seed, API and backup work.
- **2026-11-13:** 4a deployed (`6dcb4f4`): migration applied on the server, the 2 rates kept, backup
  taken before it. **4b:** `packages/collectors` with the Frankfurter adapter: per corridor the last
  10 days with the source pinned (`SOURCE_FOR_QUOTE`, typed over every currency), raw response
  stored before parsing, rates read from the JSON source text (never JS numbers), wrong pair /
  dates outside the window / impossible or repeated dates / zero, negative, exponent or too many
  decimals refused; a changed stored day is kept and fails the run. `PrismaCollectorStore`,
  `PrismaCorridorRepository`, `pnpm collect`. 24 collector + 6 database tests; reading plain numbers
  and parsing before saving the raw response each fail 2 tests on purpose. Self-review found a
  broken connection while reading the body counted as "unexpected" (stopping other corridors):
  fixed and tested. Real run against Frankfurter (local DB): 7 new days, the 2 hand-entered days
  matched exactly; second run stored nothing.
- **2026-11-13:** Review fixes still open on `dev` (the other findings of the 2026-11-12 review were
  already fixed there). Migration `unique_schedule_no_truncate`: one fee schedule per corridor ×
  provider × check time (unique key, replaces the index), and `TRUNCATE` refused on all four
  append-only tables (it fires no row trigger; without this, `TRUNCATE collector_runs CASCADE`
  emptied runs, raw responses and rates). `pnpm db:seed --include-drafts` refused in production and
  unknown arguments refused. `Money.of` accepts plain decimals only (no "0x10", "1e3", "1_000");
  negative minimum/maximum fees refused. Checked on a database with data: upgrade, seed, API, and
  `pg_restore` with and without `--clean` (counts equal). Open for the owner: a maximum age for the
  reference rate now that it is collected hourly.
- **2026-11-13:** Reviewed `dev` after the phone session (PR #12: no TRUNCATE on append-only tables,
  unique fee schedules, no drafts in production, plain decimals): nothing to change in the plan
  except three corrections found by reading the code, all fixed in 4c. Owner decision: option A,
  a warning when the reference rate is older than 5 days (sub-step 4e). **4c:** the collector is in
  the API image (it was in none); `collect` service in `compose.prod.yml` (hourly loop, waits for
  `seed`); its health check switched off: without it the container turned unhealthy after 30 s and
  `up --wait` failed (tried on purpose), which would have failed every deploy; `deploy/compose.test.ts`
  now checks this on the configuration as Docker Compose reads it (fails without the switch-off). Local production
  stack: `up --wait` exit 0, first run stored 6 new days, the site's rate went from 1.0937
  (6 Nov) to 1.0832 (12 Nov), repeated runs stored nothing. Runbook section "Collector".
- **2026-11-13:** **4e (option A):** `MID_RATE_MAX_AGE_DAYS = 5` in core (Easter is the longest normal
  gap: Thursday's rate is the newest until Tuesday afternoon); `Comparison.midTooOld` counts calendar
  days in Zurich; the API sends `midRateTooOld` and `midRateMaxAgeDays`; the page shows a warning
  (role "alert") in EN/DE/FR/IT and still shows the results. Tests: the Easter 2027 gap (computed:
  Easter Sunday 28 March), a Zurich/UTC day boundary, the API flag both ways, the four sentences.
  Real run in headless Edge: with only the seeded rate (6 Nov, 7 days old) the warning shows in all
  four languages with the right date format; with the collected rate (12 Nov) none. Branch built on
  4c (both touch this file): merge 4c first.
- **2026-11-13:** 4c deployed (`b7d6382`): `collect` runs on the server (`up --wait` passed, so the
  health-check fix works there too); first run stored 6 new days and matched the 2 hand-entered
  ones; the live rate became 1.0832 (12 Nov) instead of 1.0937 (6 Nov); backup before the deploy;
  UrConnections untouched. 4e deployed (`b0fde5d`): the live API sends `midRateTooOld: false` and
  `midRateMaxAgeDays: 5`. **Stage 4 closed by the owner.** Honest state of its "done when": the
  server holds rates for 8 working days (3–12 Nov), but all were fetched in one go by the 10-day
  window; that the hourly runs keep working day after day is the open check 4d (every working day
  16–20 Nov collected by itself, all runs succeeded; verify on 20 Nov). It doesn't block stage 5.
- **2026-11-13:** Stage 5 planned. Owner decisions (ADR 0008): v1 = **CHF→EUR and EUR→CHF** only
  (CHF→GBP/EGP/RSD dropped); **Western Union added for CHF→EUR** (manual, its own calculator; not
  EUR→CHF, its price depends on the sending country); PayPal and Migros Bank not added; Wise's
  comparison page only as a cross-check (ADR 0003: Wise's terms). Research EUR→CHF: Yuh 0.95% both
  ways; Revolut's allowance is CHF 1ʼ250 whichever direction; PostFinance buy column; Wise 1.69 EUR
  + 0.4301% on top, derived from three calculator readings; Wise CHF→EUR re-confirmed at 100 and
  5,000 CHF; Western Union's shown 1.0540 is rounded, 1.054014 reproduces 100/1,000/4,700 CHF.
  **5-0:** currencies CHF and EUR only, the collector's sources only the ECB, data files `ecb` only,
  the Egyptian/Serbian bank names removed from the four catalogs; tests that used GBP/EGP/RSD as
  stand-ins now use EUR→CHF (the opposite direction of the same pair, a sharper leak test); the
  API refuses GBP (400). Plan, CLAUDE.md, README, ADR 0003, feasibility study updated.
- **2026-11-13:** Full review (method in `review.md`, log there), on the owner's request "anything
  from the old rules, change it to the way we work now". Rewritten: CLAUDE.md's quote rule (no
  stored quotes, no countries: results are computed per request, countries follow from the corridor,
  ADR 0008); Plan §4 (route), §5 (no "parsed quotes → latest_quotes", collectors = Frankfurter
  only), §7 and §9 (hourly collector, backups every 24 h + before deploys); README status and
  layout; `package.json` description; ADR 0002/0003 pointers; schema comment; the reference-rate
  notes; a note on the research file. Production address once in CI (`SITE_URL`), its copy in the
  collector kept equal by a test. Web image: an always-ignored `ERR_PNPM_UNEXPECTED_STORE` (pnpm's
  re-check against the wrong store) switched off with a reason; it also lacked the collectors
  manifest; a test now checks both Dockerfiles copy every workspace manifest. **5a:** sanity guard
  (total cost > 10% or < 0% → "implausible_cost", listed, never ranked; text in four languages);
  `max_amount` per fee schedule (a single fee tier: above it "not available for this amount"); the
  tier limit in its own currency (`fx_markup_tier_currency`, converted at the reference rate).
  "Below 0%" uses the cost rounded to the cent: the first version used the exact cost and an
  existing API test caught it hiding a free provider whose payout rounds up by a fraction of a cent
  (Revolut within its allowance would have dropped out for many amounts); now a core test too.
  Migration `amount_limit_tier_currency`; loader and seed (both fields are history) updated. Tests:
  13 new; breaking the 10% boundary, the negative check, the limit conversion, the seed comparison
  and the repository mapping each fails a test. Local production stack: migration on existing
  data, comparison and GBP → 400 as expected.
- **2026-11-13:** **5b: withdrawing a provider** (owner chose withdrawal entries, ADR 0009). An entry
  `"withdrawn": true` in `fee-schedules.json` (provider × corridor, date, link, required reason, no
  prices) is stored as a `fee_schedules` row; while it is the newest row the provider isn't shown in
  that direction, and a newer price brings it back. The seed now refuses a stored entry deleted from
  the files (before, that was silently ignored and the provider stayed live). Migration
  `withdrawn_fee_schedule` (`source_kind`/`fee_mode` empty only on withdrawals; the CHECK spells out
  `IS NOT NULL`, since a CHECK passes on NULL). Found by the tests: priced rows lacked
  `withdrawn: false`, so every stored row (the 5 in production too) would have stopped the seed.
  Tests: 22 new; each rule broken on purpose (filter before "newest", no missing-row check, CHECK
  without the reason / max amount / source kind, loader not strict / no reason / needs_input /
  `withdrawn` on a priced entry) fails a test. Run for real on a throwaway Postgres 18.6 with the API:
  Yuh withdrawn → gone from CHF→EUR, second seed inserts nothing, Wise deleted from the file →
  seed stops with the message. Real files on the local database: seed clean.
- **2026-11-13:** Full review after 5a/5b (method and log in `review.md`). Found by running a
  failed deploy in a throwaway stack: **a failed seed took the API down** (`up` stops the old
  container first). `scripts/deploy.sh` now runs migrations and seed before replacing anything and
  records the tag afterwards; two new tests for the script's second phase. Also: a rollback past a
  data change stops at the seed (written into the runbook and ADR 0009); a new test seeds the real
  data files into a fresh database (the loader is looser than the database); the heading "Not
  available for this amount" → "Not in this comparison" in four languages; runbook: how to take a
  provider off the site. 253 tests. For the owner: "arrives" of a manual rate isn't comparable
  with the others (PostFinance shows more EUR than Wise but ranks last), and six smaller points.
- **2026-11-13:** Owner's answers to the review. **Supply-chain gate on:** `minimumReleaseAge:
  10080` (7 days) in `pnpm-workspace.yaml`; set explicitly it is also strict (pnpm's built-in
  default is 1 day and falls back to too-new versions). Checked with pnpm 12.16.1: a 2-day-old
  `vite@8.3.8` is refused, and so is the current lockfile until its newest entry (knip 6.44.2,
  7 Nov 09:28 UTC) is 7 days old, so CI is red until 14 Nov ~10:30 Zurich. **Server address**
  replaced by a placeholder in `docs/deploy.md` (older commits keep it). **20 merged branches
  deleted** on GitHub and locally. Decided: a manual rate's "arrives" will use today's reference
  rate minus its measured markup, labelled as an estimate (5d, after 5c).
- **2026-11-13:** **5c: the EUR→CHF direction and Western Union**, from the owner's screenshots
  (times read from the Windows clock, Zurich time). Corridor `EUR-CHF` (the collector fetched 7 new
  EUR→CHF days on its first local run); the EUR→CHF reference rate of 5 Nov (0.918) read from
  Frankfurter for PostFinance's reading of that day (the collector looks back only 10 days).
  Entries: Wise 1.69 EUR + 0.4301% on top; Yuh 0.95%; Revolut CHF 1ʼ250 free then 1% (limit in
  CHF); PostFinance buy 0.9068; Western Union CHF→EUR 1.054014, no fee, up to 4,700 CHF (new
  provider `western-union`); a re-check entry for Wise CHF→EUR (13 Nov, unchanged). Tests: every
  calculator reading reproduced to the cent **from the data files** (the golden tests only checked
  the formulas: a mistyped value in a file passed them); Western Union's 4,700 limit; no offer
  below 0% or above 10% at 100–5,000 in both directions. Each check fails with a wrong value on
  purpose (rounded rate, 0.43%, missing limit, rate above mid, ~12% rate). Local API: both
  directions ranked, Western Union "not available" above 4,700 CHF. For the owner: Revolut's UK page
  shows a EUR 1.20 fee for EUR→CHF transfers; the Swiss terms say local payments are free (used).
- **2026-11-14:** **5d: a manual rate at today's reference rate** (ADR 0010, the owner's decision of
  13 Nov). A manual rate keeps its distance from the reference rate of the day it was read, applied
  to today's (`rate read × today's / that day's`), so what arrives and the ranking agree; every row
  is compared with today's rate, and a manual one also carries `measuredAgainst` (shown under
  "Manual · approximate"). Tests per rule (same distance, arrives agrees with rank, both rates
  carried, a rate better than its day's mid still fails the guard). Local API at 2,500 CHF:
  PostFinance 2,665.14 EUR in 4th place (before: 2,700.95, more than Wise, yet last). Merged (PR #21).
- **2026-11-14:** **5e: choosing the direction on the page.** A "Direction" choice (CHF → EUR, the
  default, or EUR → CHF) from one list in `apps/web/src/api.ts`; the amount is labelled in the
  currency paid; switching clears the results of the other direction; the intro no longer assumes
  francs (four languages). Headless Chrome: both directions ranked from the local API (EUR→CHF
  without Western Union), results cleared on switching, French texts. Stage 5 done.
- **2026-11-14:** **Stage 6 started; 6a: design foundation** (ADR 0011, the owner's choices):
  Tailwind CSS 4.3.5, Inter self-hosted (no font CDN), dark mode following the system, a lime
  "best" badge (added with it in 6b, like JetBrains Mono for the bracket labels). Header, headline
  ("What really arrives?", four languages), form card with pill button; results as one card per
  provider on phones, a table from 768px. `tokens.test.ts` checks every text/background pair
  against WCAG AA (4.5:1) in both themes, from `styles.css` itself (fails on purpose with a lighter
  grey: 2.57:1). Biome parses Tailwind's directives. Headless Chrome at 390px and 1280px, light and
  dark: no horizontal scrolling, every row with its source.
- **2026-11-14:** **6b: the breakdown.** A lime "cheapest" badge (four languages) on every ranked
  row whose total cost equals the lowest, so a tie marks both (`results.ts`, tested with a tie);
  never on stale rows. Each check date with its age in Zurich calendar days ("checked 6 Nov 2026 ·
  8 days ago", `Intl.RelativeTimeFormat`; tests for 00:30 Zurich = still the 13th in UTC, and the
  23-hour day of the switch to summer time; fails on purpose when counted in UTC). Bracket labels
  in JetBrains Mono, "(Fee)", "(Rule-based)"; on phones the cost % sits under the total cost and
  the amounts share one row even when a label wraps (subgrid). The lime pair is in the contrast
  test. Headless Chrome: phone and desktop, light and dark, all four languages, no horizontal
  scrolling. Noticed: Italian writes 4-digit amounts without a thousands separator (€ 1079.20,
  but € 10'079.20): ICU's rule for Italian, unchanged since 3f.
- **2026-11-14:** **6c: caveat codes** (owner's choice: what follows from stored data now, the weekend
  markup later as data). Core gives every row `caveats`: `monthly_allowance` with its amount when
  the price has an allowance tier (Revolut, CHF 1'250 a month, priced as unused) and `amount_limit`
  with the maximum (Western Union, CHF 4'700); the API sends codes and amounts as strings, the page
  writes them in four languages. A page-wide note: fees of the recipient's bank are not included.
  Tests per rule (allowance, limit, open-ended fee tiers are no limit, stale rows keep theirs, API
  shape, every language includes the amount). Local API and headless Chrome, all four languages,
  phone and desktop. Not verifiable today: Revolut's weekend markup (its Swiss fee PDF stores text
  as glyph codes, its help centre answers 403 to automated reading); waits for the owner.
- **2026-11-14:** **6d: my bank vs best.** Core gives every ranked row `vsCheapest`: the extra cost
  per transfer, how much less arrives, and the extra cost per year (12 × per transfer, for sending
  this amount every month; a monthly allowance starts again each month), from the rounded amounts
  shown, so they add up (tested); zero for the cheapest and rows tied with it; none for stale rows.
  The page: "My provider" (four languages), one sentence, or "… is the cheapest" (the badge's
  rule); the choice is remembered in the browser. The language's storage code became a shared
  helper (`storage.ts`, tested: blocked storage remembers nothing, any other error surfaces). The
  money rule caught a JS number (`times(12)`), and a worked example of mine had a sign error
  (5.00, not 4.99 CHF): fixed in the comment. Headless Chrome: PostFinance at 1,000 CHF costs
  CHF 12.18 more than Revolut, EUR 13.14 less arrives, CHF 146.16 a year; remembered after a
  reload; German; phone and desktop.
- **2026-11-14:** **6e-1: cost by amount** (owner's choice: plain SVG, ADR 0012). One line per
  provider, cost % at 100 / 500 / 1,000 / 2,500 / 5,000 in the chosen direction, from five
  `/v1/compare` calls (all or nothing). Following the dataviz rules: colour follows the provider
  (a fixed slot per id; a test checks every provider in the data files has its own), the
  reference palette validated on our cards in both themes, 2px lines, ringed markers, hairline
  grid, a gap where a provider can't serve an amount (Western Union at 5,000), a legend, a
  crosshair readout for mouse and keyboard, a table view. Light slots 3-5 are below 3:1 on the
  card: the legend and table are the relief (tested). Headless Chrome: phone x-axis labels
  collided (now plain amounts, the currency in the subtitle) and the readout cut names (widened);
  readout at 2,500 CHF and the German EUR→CHF table match the API.
- **2026-11-18:** **6e-2: the reference rate over time; stage 6 done.** `GET /v1/history?from&to&days`
  (1-366, default 90): the core use case `rateHistory` counts Zurich calendar days, today included
  (`day.ts`, now shared with the comparison); a separate port `MidRateHistory` (the comparison's
  port and its fakes unchanged), implemented by the Prisma repository: one rate per day, the newest
  fetch, tested on Postgres. The query checks (`query.ts`), the reference-rate DTO and the page's
  GET helper became shared code at their second use. The chart: one series (no legend, the title
  names it), the y-axis fitted to the rates, time on the x-axis, a crosshair readout by pointer and
  arrow keys, a table view, four languages. Local API: 90 days → 21 Aug … 18 Nov, `days=0` → 400;
  headless Chrome: readout 5 Nov 1.0893, ← → by day, phone and desktop, light and dark.
  **Found while running it:** `pnpm collect` failed: Frankfurter (v1 and v2, checked today) starts
  a series at the last publication on or before the start date, so a window starting on a Saturday
  or Sunday gets the Friday's rate first, and the collector's date check rejects the whole answer.
  Every run fails on the 2 days a week whose window starts on a weekend (17 and 18 Nov); the
  10-day window refetches the days later, so nothing is lost, but the newest rate lags up to 2 days.
- **2026-11-18:** **Collector fix: windows starting on a weekend** (stage 4 bug, found while running
  6e-2). The first rate of an answer may now be up to 5 days before the window
  (`MID_RATE_MAX_AGE_DAYS`, the longest normal ECB gap); any other date outside it is still
  refused. Tests: Frankfurter's real answer of today (from Sunday 8 Nov, starting Friday 6 Nov),
  the 5-day boundary, a second early rate refused; with the old rule they fail. `pnpm collect`,
  which failed this morning: succeeded, 2 new days per direction (16 and 17 Nov), 6 already
  stored. `docs/deploy.md` explains the failed runs of 17 and 18 Nov for the 4d check.
- **2026-11-18:** **Stage 7 started.** Owner's decisions: the World Bank comparison is dropped (its
  Remittance Prices Worldwide dataset, Q3 2025, CC BY 4.0, read today: corridors from Switzerland
  only to Albania, Hungary, Kosovo, Serbia and Sri Lanka, none to Switzerland; explained in the
  methodology, 7c); languages at `/en/ /de/ /fr/ /it/` (7b); response shapes as Zod schemas for
  OpenAPI (7d); an imprint with the owner's name and contact (7c).
- **2026-11-18:** **7a: security headers and a request limit** (review item of 2026-11-09). nginx
  sends CSP (`'self'` only, fonts also `data:`), HSTS, nosniff, Referrer-Policy,
  Permissions-Policy and COOP on every response, from one included file (a location's own
  `add_header` would drop server-level headers); 10 API requests a second per visitor, bursts of
  20, keyed by Cloudflare's `CF-Connecting-IP`; over the limit a 429 problem. A Testcontainers test
  runs the real config in the production nginx image with a stand-in API: headers on 200, 404 and
  cached assets, the limit per visitor, another visitor unaffected; it fails with the include
  removed and without the real-IP setting. The built page loaded in Chrome under this CSP found
  one violation: Vite inlines font files under 4 kB as `data:` URIs (now allowed for fonts). Local
  production stack: results, both charts and both fonts with no CSP violation. Noticed: no
  favicon (404), for 7e.
- **2026-11-18:** **7b: language URLs** (owner's choice, ADR 0005 amended). Pages live at `/en/
  /de/ /fr/ /it/`; the address decides the language (a shared link keeps its language); `/` gets
  the saved choice, else the browser's language, else English, replacing the address; the switcher
  pushes the same page in the other language; back and forward follow. `index.html` has hreflang
  links for the four plus `x-default`, kept on CI's `SITE_URL` and on `LOCALE_CODES` by
  `deploy/versions.test.ts`; a canonical link per language. nginx serves the page for each language
  path, 404 for others (tested per code, with the headers). Tests: `localeFromPath`, `pathIn`
  (a fix while reviewing: it cut the old prefix with the new code's length). Headless Chrome with a
  French browser: / → /fr/?x=1 (query kept, no extra history entry), switch → /de/, back → /fr/,
  forward → /de/, / again → saved /de/, a shared /it/ → Italian.
- **2026-11-18:** **Review of the unfinished 7c** (owner's request; `review.md` log). `pnpm check`
  was red (knip: 3 unused exports, fixed); two tests the code promised were missing
  (`methodology-values.test.ts`, `site.test.ts`, written, each shown to fail); two wrong facts in
  the English draft (30 → more than 30 days; logs also keep the referrer); README and ADR 0005
  updated. Owner: **no imprint page** (option 1): the privacy page names the operator with a
  name and a contact e-mail only, no postal address; the independence statement moved to the
  methodology. Waiting for the owner: name, contact e-mail and the OVH data centre country
  (`site.ts`), approval of the English texts (then de/fr/it), and the other privacy points.
- **2026-11-18:** **7c: methodology and privacy pages, in four languages.** Pages at their own
  address per language (`/de/methodik`, `/fr/confidentialite`, ADR 0005), linked from the footer;
  an unknown address under a language shows "page not found". Methodology: what is compared, the
  ECB reference rate, the cost formula with the Plan §3 example, where prices come from, what is
  not included, why there is no World Bank comparison, the open method and independence. Privacy:
  who is responsible (owner's name and e-mail; no imprint and no postal address, owner's choice),
  browser storage, server logs, the data centre (Singapore, named by `Intl` in each language),
  Cloudflare, rights under the FADP. Tests: the page's numbers equal core's, every language has the
  English pages' blocks and uses every value, no `ß` (each shown to fail once). Headless Chrome:
  all pages in four languages, hreflang per page, `/de/impressum` → not found; at 390 px no page is
  wider than the screen (the formula box scrolls). Still open for the owner: the Cloudflare and
  log-retention points in `review.md`.
  Same day: the privacy page says Cloudflare processes IP addresses also in the US, as a company
  certified under the Swiss-US Data Privacy Framework (Annex 1 of the Data Protection Ordinance,
  status 1 Dec 2025; Cloudflare's privacy policy, 4 Nov 2025). Singapore is not on Annex 1: the
  safeguard for the server's logs (OVHcloud's contract clauses) is for the owner to confirm.
- **2026-11-18:** **Check of 7a on the live site** (owner's question). All six security headers on
  pages and on a 404; 40 API requests at once: about 25 answered, the rest 429. Fixed: an unknown
  address under a language (`/de/xyz`) now gets status 404 with the page as its body (it was 200);
  nginx lists each page's word per language, checked against `pages.ts` by the nginx test (shown
  to fail with a word removed and with the 404 page removed). Found: Cloudflare adds Network Error
  Logging headers (`Nel`, `Report-To`), so browsers may report failed connections to Cloudflare;
  for the owner to turn off in Cloudflare (`review.md`).
- **2026-11-18:** **Full review** (owner's request; `review.md` log). Fixed: duplicate fee-schedule
  entries (same provider, corridor and check time) are refused by the loader; two unused cost
  fields removed; the collector uses core's `daysBefore`; Project Plan §9 and a catalog comment.
  For the owner: a manual rate's age counts from `checkedAt`, not from when it was read; data goes
  stale from 5 Dec; pin CI's third-party actions to commit SHAs; optional hardening; a simpler fee
  model. `pnpm check` green (453 tests).
- **2026-11-18:** Review items 1 and 3 (owner's OK). A manual row's age now runs from when its
  rate was read, if older than its check, and the loader refuses a rate read after its check
  (ADR 0010; tests at exactly 30 days and 30 days + 1 minute). Every GitHub Action in CI is pinned
  to a commit (releases at least 7 days old, SHAs read with `git ls-remote`), checked by
  `deploy/versions.test.ts`. `pnpm check` green (458 tests).
- **2026-11-19:** PR #32 was merged at the 7c commit; the full-review commits reached `dev`
  with PR #33 (from `step-7/methodology-legal`). Cloudflare's Network Error Logging is off
  (owner; checked live: no `Nel` header). **Logs keep no full IP address** (ADR 0013, owner's
  choice): OVH Singapore's terms have no contract clauses to name, so nginx logs the address
  shortened (IPv4 without its last part, IPv6 to two groups), drops `X-Forwarded-For`, and keeps
  only critical error lines (the others name the client). The privacy page says so in four
  languages. The nginx test reads the real container's log (fails on the old config and without
  the error-log level).
- **2026-11-19:** **7d-1: the OpenAPI description** (ADR 0014). The response shapes are Zod schemas
  (`apps/api/src/schemas.ts`); `contract.ts` derives the page's types with type-only imports (no
  Zod in the page's bundle, size unchanged). `GET /v1/openapi.json` serves OpenAPI 3.1 built with
  Zod's own `z.toJSONSchema`: 8 named schemas, the query parameters from the handlers' schemas,
  every error. Tests: each kind of real answer parses to exactly itself (a dropped field fails, shown
  once); routes, errors and references of the document; `contract.ts` stays free of runtime
  imports. Run for real: the local API with the seeded database answers the document, and its real
  comparisons (incl. an unavailable provider) match the schemas; both images build. Core exports
  `CURRENCY_CODES`. An external validator (Redocly CLI) could not be run here (blocked as a
  download); the owner can run `npx @redocly/cli@2.76.0 lint` on the served file.
- **2026-11-19:** **7d-2: the API page** (owner: option A, our own page; ADR 0014). `/<code>/api` in
  every language, linked from the footer, made from `/v1/openapi.json`: endpoints with parameters
  and answers, data types with their fields (unions per alternative, objects in place as `a.b`).
  The frame in four languages, the description's English marked `lang="en"`; no dependency,
  nothing from other sites. One page list (`PAGE_IDS` in `pages.ts`) for the footer and both page
  tests; nginx serves `/xx/api`. Tests: the page's reading of the real description
  (`api-docs.test.ts`). Headless Chrome (local API + page): German at 1280 px, English at 390 px;
  nothing wider than the screen once the field tables stack on phones; a type link jumps to its
  type. Fixed on the way (7d-1): the named schemas carried `$schema` and a fragment-only `$id`,
  which JSON Schema 2020-12 doesn't allow (test failed first). `pnpm check` green (489 tests).
  The IP-log change (`step-7/ip-logs`) and 7d-1 travel in this branch (`step-7/docs-page`), so one
  pull request brings all three to `dev`.
- **2026-11-19:** **7e: README and favicon; stage 7 done.** The README is written for a reviewer
  (the plan's "understands it in 5 minutes"): the problem, the cost formula with the Plan §3
  example (a test recomputes it), where the numbers come from and the guards, an architecture
  diagram (Mermaid), the stack, security and privacy, the 14 ADRs, quick start. Two screenshots
  (`docs/images/`, 273 KB, not in the Docker images): the comparison in English on a desktop (light)
  and in German on a phone (dark), taken from the local stack after a fresh collector run. Every
  claim checked against the code; five corrected on review (CSP also allows `data:` for fonts and
  images; only the API and page images run as non-root; Prisma queries plus tagged SQL; no claim
  about providers' advertising; ADR 0003 is about Wise data). Every relative link exists; the
  quick-start `curl` answers; the live methodology, privacy and API pages answer 200. Favicon:
  `apps/web/public/favicon.svg` (ink square, lime ⇄, paths only, with a `<title>`), linked from
  `index.html`; nginx serves it as `image/svg+xml` with the security headers; tests check the link
  and that the SVG has no script, text or outside reference. `/favicon.ico` stays a 404 for clients
  that ignore the link. Noticed: in English, euro amounts are grouped with a comma (€1,081.90) and
  franc amounts with an apostrophe (CHF 1'250.00), as `Intl`'s en-CH does; left as is.
  `pnpm check` green (492 tests).
- **2026-11-20:** **Full review after stage 7** (owner, before stage 8; `review.md`, log entry of
  today). Fixed: a connection breaking while an answer arrived left the page without a message
  (the API page stayed on "loading"); the loader now refuses a provider, corridor or reference
  rate listed twice (a provider's second entry used to win silently); a test keeps the API
  description's request limit equal to nginx's; `Money.equals` and `Rate.toString` removed (read
  only by tests). For the owner: `effect` (high, inside the Prisma CLI only, not in the API image),
  four updates past the gate, the unused min/max fee and multi-tier fee model, data stale from
  5 Dec. 4d: 16–19 Nov collected in both directions (live `/v1/history`); 20 Nov after 16:00 CET.
  `pnpm check` green (497 tests); production stack run in a throwaway project.
- **2026-11-20:** **Owner's answers to the review, built on `step-8/simplify-upgrades`.**
  (A) The `effect` advisory is accepted with its reason in `pnpm-workspace.yaml`
  (`auditConfig.ignoreGhsas`; `pnpm audit` shows it as ignored). (B) Biome 2.6.7, Vite 8.3.8,
  plugin-react 6.3.0 and knip 6.45.1 (all past the 7-day gate; only Prisma's 8.0 RC left in
  `pnpm outdated`). (C) ADR 0015: the fee model is `deducted`/`on_top` with an optional
  `maxAmount`; the minimum/maximum fee and the fee tiers are gone from core, the repository, the
  seed and the loader (which now refuses `minFee`/`maxFee` instead of dropping them silently);
  migration `20261120120000_drop_min_max_fee` drops the two columns but stops if a stored row has
  a value (checked against a throwaway Postgres: refused, columns kept). Applied to the local dev
  database; `prisma migrate diff` against the schema is empty. `pnpm check` green (497 tests).
  Owner's decision: deploys stay on `dev` until v1.0, then only `main` deploys; ADR 0006 lists what
  changes at that release (CI, `deploy.sh`, runbook, README, CLAUDE.md, branch protection).
  Production stack run in a throwaway project: the migration applied, Western Union served at
  4,700.00 CHF with its limit caveat and "not available" at 4,700.01; pages built with Vite 8.3.8
  render in headless Chrome under the CSP.
- **2026-11-21:** **4d done:** the live `/v1/history` has every working day 16–20 Nov in both
  directions, collected by the hourly service alone. **8b: operations** (owner: "make it" for the
  review's follow-ups 1–5; 6, Revolut's weekend markup, left for now). (1+2) A daily check from
  outside, `.github/workflows/monitor.yml` at 07:00 UTC: the live comparison in both directions
  (site answers; reference rate at most 4 days old; no data error; no unranked price; a reminder 7
  days before a price stops being ranked) and the newest dump in R2 at most 31 hours old (listed
  with a read-only key). A problem fails the run, and GitHub e-mails the owner. The logic is pure
  (`deploy/monitor/checks.ts`, 11 tests, each boundary broken once to see it fail); the command
  ran against the live site ("all fine" with a listing, the backup message without one, "no
  comparison" for an unreachable address). (4) Every service's logs limited to 3 × 10 MB in
  `compose.prod.yml`, as the privacy page states (a test keeps them equal in four languages). (5)
  `no-new-privileges` and no capabilities for every service; `db` adds back five for its start
  script. Run for real: fresh stack, a backup, a restart on the existing database, rclone copying
  dumps and cloudflared starting, all under the restrictions. (3) Deleting the 19 merged branches was
  blocked for me by the permission settings: the owner runs it. `pnpm check` green (510 tests).
  Owner setup needed for the monitor: a read-only R2 key and four GitHub settings (`docs/deploy.md`,
  "Monitoring").
- **2026-11-21 (2):** 8c design polish (owner's request, ADR 0016) on `step-8/design-polish`: one
  easing curve and an entry animation (pages fade in, result rows one after another, replayed on each
  answer; off under reduced motion), hovers (rows, links, fields, button arrow, logo), a sticky
  blurred header with the page links as pills and a compact language pill, a three-column footer
  (pages, data source, source code), all form controls 48px high with a CSS chevron on native
  selects, bigger headlines and section spacing, shared classes in `apps/web/src/ui.ts`. The
  Frankfurter link is one constant (`RATES_URL`) for the footer and the four methodology pages.
  Owner's follow-up: a site for customers, not recruiters. Header: Comparison and "How it works"
  (the methodology page's new link label); small footer: How it works, Privacy, one line of fine
  print. No API or source-code links on the site (the API page stays, linked from the README); the
  methodology's "open method" section is now "Independent", without the GitHub link.
- **2026-11-21 (3):** owner's next round on `step-8/menu-layout`: a frosted language menu of our own
  (keyboard: arrows, Escape, Tab), a wider frame (1280px) with the logo at the edge and bigger, the
  hero in two columns (headline left, calculator right, lime glow), and sections that fade up as they
  scroll into view (`reveal.ts`, tested; elements jumped past are shown too). Two bugs found in the
  browser and fixed: the menu's current language didn't take the focus on opening, and rows the
  reader jumped past stayed hidden.
  Checked in headless Chrome (desktop light/dark, phone dark, nav, hover, reduced motion, no
  horizontal scroll); README screenshots retaken.
- **2026-11-21 (4):** owner's decision: `main` deploys from now on, `dev` is only for development
  (ADR 0017, moving up ADR 0006's v1.0 plan). CI pushes images and deploys only after a merge into
  `main`; `scripts/deploy.sh` accepts only commits on `origin/main` (test: an unreleased `dev`
  commit is refused); docs, README, CLAUDE.md and the Project Plan updated. The first release is a
  fast-forward of `main` to `dev`, because the server's current script still accepts only `dev`
  commits. All merged branches deleted (21, plus the obsolete `step-7/review-fixes`, whose
  commits were all in `dev` already).
- **2026-12-12:** price re-check on `step-8/recheck-2026-12` (every price was due: checks of 5–13
  Nov, 30-day limit). Read with Claude in Chrome in the owner's browser (calculators need a real
  browser) and confirmed from the sources' own text (Yuh page, Revolut and PostFinance PDFs).
  Unchanged: Wise both ways (fees to the cent at 100/1,000/5,000), Yuh 0.95%, Revolut CHF 1,250 +
  1% (also in its version from 19 Dec 2026). New PostFinance reading (EUR sell 0.9426, buy 0.9202,
  11.12.2026 14:45), fees free per its price list from 1 July 2026; ECB rates of 11 Dec added to
  `mid-rates.json` so the tests measure it against its own day. Open: Western Union (the calculator
  offered only card/Google Pay, not WU Pay) and Wise's volume discount above 20,000 CHF a month
  (not modelled).
- **2026-12-28:** the 12 Dec re-check released to `main` (PR #47): until then the live site had ranked
  no provider since about 13 Dec, because the new prices were only in `dev`. A re-check counts only
  once it is released. The Wise fee tests no longer depend on the price's age (PR #49).
- **2026-12-28 (2):** **Western Union withdrawn** (owner, ADR 0018) on `step-8/withdraw-western-union`:
  a withdrawal entry, the methodology page in four languages, README and its desktop screenshot,
  plan and feasibility. A test checks that it is offered in neither direction.
- **2026-12-28 (3):** README finished (PR #52: badges, ADRs 0016–0018, author). GitHub's default branch
  is `main` (owner's decision): ADR 0017, `docs/deploy.md` and the comment in `monitor.yml` corrected.
- **2026-12-29:** **Revolut's weekend fee** on `step-8/revolut-weekend-fee` (the owner asked whether
  0.00 is right: it is, on weekdays within the monthly limit). Its row now says that weekend exchanges
  cost 1%, as data (`weekendMarkup`, migration `weekend_markup`, caveat `weekend_markup`), and the
  page says that the prices are for customers in Switzerland. The price itself is unchanged. For the
  re-check before 11 Jan: Revolut's in-app rate against the market rate at the same minute, and the
  fee document that applies since 19 Dec.
