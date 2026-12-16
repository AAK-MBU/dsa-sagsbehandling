# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

DSA sagsbehandling: caseworker tool for Aarhus Kommune school-placement cases (skolebegynder = school starters, skoleskifter = school changers/new arrivals). Domain terms, UI text and many identifiers are Danish. The project is derived from a sibling system, "befordringssystemet", and many comments reference it. The README is a placeholder.

Monorepo: `backend/` (FastAPI, Python >=3.13, SQL Server via pyodbc) and `frontend/` (SvelteKit 2 / Svelte 5, Tailwind 4, adapter-node).

## Commands

Local dev, from the repo root (needs `npm install` in both root and `frontend/`, and `uv`):

```
npm run dev                      # API on :8000 (uvicorn --reload, via uv) + SvelteKit dev server, side by side
npm run dev --prefix frontend    # frontend only
uv run --directory backend uvicorn app.main:app --reload   # backend only
```

Frontend (`frontend/`): `npm run build`, `npm run check` (svelte-check + tsc), `npm run test` (Vitest: `src/**/*.test.ts`, next to the module they test).

Backend (`backend/`): `uv sync`; ruff, mypy and pytest are the `dev` dependency group: `uv run pytest` (`backend/tests`), `uv run ruff check .`, `uv run mypy app`. The app code has pre-existing ruff findings; keep new code clean. `.python-version` pins 3.13 like the Docker image (uv would otherwise pick a Python pyodbc has no wheel for). A `.pylintrc` exists too. `uv run python generate_api_key.py` makes an API key and its hash.

Tests cover only logic that needs no database (step 1 of R9). Tests against SQL Server (status procedures, views, API) do not exist yet. `.github/workflows/tests.yml` runs pytest, `npm run check` and `npm run test` on every PR; nothing blocks a merge on GitHub, so a red run means do not merge.

Docker: copy `.env.example` to `.env`. `COMPOSE_FILE` in `.env` selects the compose file. There is deliberately no `docker-compose.yml`, so plain `docker compose up` uses whichever variant `.env` names:
- `docker-compose_local.yml` builds images locally and publishes :80 and :8000.
- `docker-compose_dev.yml` and `docker-compose_prod.yml` pull `ghcr.io/aak-mbu/dsa-sagsbehandling-{api,frontend}` and join the external `edge` network behind a reverse proxy. `DSA_IMAGE_TAG` pins a build (`sha-<short>`); otherwise dev follows `develop` and prod follows `main`.
- `.github/workflows/docker-publish.yml` builds and pushes the images on push to `develop`/`main`. Pull requests only build. Images contain no environment config; it all comes from `.env` at runtime.

## Workflow

Claude Code runs on a VM with no `.env` and no database. The user pushes from the VM and pulls on their own Windows machine, which holds the `.env`, to run the change against real data. Claude cannot see that machine: ask for command output instead of assuming it.

### Git

`develop` is integration (dev server) and `main` is prod. Work arrives through PRs on GitHub.

- One branch per topic, cut from an up-to-date `develop`: `git switch develop`, `git pull`, `git switch -c <name>`. The PR targets `develop`. Keep PRs to one topic and commit in small steps.
- After the merge: `git switch develop`, `git pull`, then `git branch -d <branch>` (its safety check refuses an unmerged branch), then delete it on GitHub.
- Stage files by name. The working tree often holds changes the user has deliberately left out of the PR.
- `npm install` makes npm 11 rewrite `frontend/package-lock.json` (drops `"dev": true` flags). Restore it with `git checkout -- frontend/package-lock.json`, or install with `npm ci`.
- A PR is ready when the Tests workflow is green and, for frontend changes, `npm run build` passes.

### Docker, local

- After every `git pull`, run `docker compose up --build -d`. Without `--build` the old image keeps running.
- `.env` must say `COMPOSE_FILE=docker-compose_local.yml`. The `_dev` and `_prod` files pull prebuilt images from ghcr and ignore the local code.
- The containers hold ports 80 and 8000. `npm run dev` needs 8000 free: run `docker compose down` first. `restart: unless-stopped` brings the containers back whenever Docker Desktop starts.
- Browser storage is per origin: filters saved on `http://localhost` (Docker) do not exist on `http://localhost:5173` (`npm run dev`). After a rebuild, hard-refresh with Ctrl+Shift+R.

## Architecture

### Request path

Browser → SvelteKit server → FastAPI. The browser never talks to the API directly.

- `frontend/src/hooks.server.ts` guards every route. It probes the backend's `/me` for a session. Page navigations without a session are redirected to the OIDC login; other requests get 401. `PUBLIC_PATHS` lists the exceptions (`/callback`, `/api/auth`, `/logout`, `/health`).
- `frontend/src/routes/backend/[...path]/+server.ts` proxies browser calls to the API. `frontend/src/lib/server/backendApi.ts` is the server-side client used by `+page.server.ts` loaders.
- Both call the backend **as the signed-in user**, forwarding the session `Cookie`. They must never send `X-API-Key`. The backend checks the key first and would then treat the caller as an automated "System" user, which skips role checks and breaks audit attribution. The frontend holds no API key on purpose.
- OIDC (Entra ID) is handled by the external `oidc-auth` package (pinned git rev in `backend/pyproject.toml`). `OIDC_REDIRECT_URI` points at the frontend's `/callback`, which finishes the flow and forwards the code to the backend's `/auth/*` routes.
- The `PUBLIC_` env vars are readable in the browser. Never put secrets behind that prefix.

### Backend (`backend/app`)

Layering: `api/v1/endpoints/*` (routers) → `services/*` (logic) → `models/*` (SQLAlchemy ORM) with `schemas/*` (pydantic).

- Every router must be registered in `api/v1/api.py` with `human_dependencies` (`require_auth`: API key or OIDC session) or `rpa_dependencies` (API key only). A router included without either is open.
- Writes are gated by `require_edit`, which checks the IdP role claims against `EDIT_ROLES`. `/me` returns `can_edit` for the UI, but that only hides controls and enforces nothing.
- `main.py` middleware order is deliberate. `AuditLogMiddleware` is innermost so it can read the session and the matched route. It writes to the `PortalAuditLog` table and skips noisy paths like `/me` and `/health*`.
- `core/database.py`: `engine` is `None` until `DBCONNECTIONSTRINGDSA` is set. Without it, `get_db` returns 503 and audit rows go to stdout. `OIDC_ENABLED=false` makes every browser request a placeholder dev user, for local use only with fake data. It fails closed when unset.
- A per-connection lock timeout is set so one locked table cannot exhaust the pool and take the whole API down (see the 9 Nov 2026 outage notes in `main.py`). `/health/ready` runs `SELECT 1` through the pool, so container healthchecks use it instead of `/health`.
- The app is mounted with `root_path="/api"`.

### Case status is derived, not set

Reads go through SQL views, writes through the ORM, and status through stored procedures `usp_recalculate_skolebegynder_status` and `usp_recalculate_skoleskifter_status`. A service write updates the data and then calls the procedure. It never sets a status directly. To change status rules, edit the procedure, not Python.

"Afsluttet" differs per area. A procedure may move a case into "Afsluttet" but never out of it: only genaabn reopens a case.
- Skolebegynder (R18, migration 009): the procedure closes the case once the decision is made: skoletilbud and skoletilbudstype are set, and for "Henvist til anden skole end distriktsskolen" `krav_paa_befordring` is set too. Three types close on the type alone. Genaabn sets `genaabnet`, which keeps the case open until skoletilbud, type or befordring changes (the service clears the flag). Afslut only closes a reopened case, by clearing the flag and running the procedure.
- Skoleskifter (R32, migration 012): the procedure closes the case once the offer is sent: skoletilbud, skoletilbudstype and `dato_skoletilbud` (the day it is sent, never in the future) are set. Genaabn sets `genaabnet`, and the case stands as "Genåbnet" until the offer, type or date changes (the service clears the flag). A person can also close any case via afslut, which clears the flag.

### Database (`backend/db`)

SQL Server, schema `dsa`. There is no migration runner. The scripts are applied by hand:
- `migrations/NNN_*.sql` are numbered, idempotent and run once per target DB in order.
- `views/` and `stored_procedures/` hold the current definitions.
- `seed/dev_db_full_creation.sql` is a full schema dump for a fresh dev DB. `seed_lookup_data.sql`, `seed_test_data.sql` and `wipe_all_data.sql` are for dev data.
- When you add a model column or change a view or procedure, add a migration and update the matching file in `views/` or `stored_procedures/`.
- `db/formulars/*.yaml` define the school-change application forms.
- Siblings have one source (R33, migration 013): `view_Soeskende` over `Elev_Soeskende` (who, with history) and `Soeskende` (name, school now and later), both delivered by SAS from borgerdata. The etableringsliste's `Skolebegynder.soeskende_skolekode` is not shown; the etableringsliste only adds a sibling's coming 0. klasse, through the sibling's own skolebegynder case.

### Frontend (`frontend/src`)

- `routes/elev/[cpr]/...` is the per-pupil page (the Elevmappe), keyed by CPR number. Case UI is in `lib/components/SkolebegynderSag.svelte` and `SkoleskifterSag.svelte`.
- `lib/server/*` is server-only (auth, backend client, CSV, status pages). `lib/*.ts` holds shared helpers and per-area logic such as `skolebegynder.ts` and `skoleskifter.ts`.
- `/health` is an unauthenticated liveness route used by the container healthcheck.
