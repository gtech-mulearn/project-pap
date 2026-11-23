# Docker setup: progress and guide

This file tracks the Docker setup for the Political Accountability Platform: what has been done, what is still open, and how to run and use it. **Update the progress table whenever you change the Docker setup.**

Screen-by-screen progress is in [`PROJECT_PROGRESS.md`](../PROJECT_PROGRESS.md). Branch rules are in [`GIT_WORKFLOW.md`](GIT_WORKFLOW.md).

---

## 1. Progress

| # | Item | Status | Notes |
|---|---|---|---|
| 1 | Multi-stage `Dockerfile` (`deps → lint → test → build → runner`) | ✅ Done (23 Nov 2026) | Pinned base image `node:22.22.0-alpine3.22` |
| 2 | Lint and type-check run inside the build | ✅ Done | `npm run lint` + `npm run typecheck`. Failure stops the build |
| 3 | Tests run inside the build | ⚠️ Wired, no tests yet | Uses `npm run test --if-present`. No `test` script exists, so this step does nothing yet. See [Open items](#6-open-items) |
| 4 | Small non-root runtime image | ✅ Done | Next.js `output: "standalone"`, runs as user `nextjs` (uid 1001) |
| 5 | `HEALTHCHECK` + `/api/health` endpoint | ✅ Done | `src/app/api/health/route.ts` returns `{"status":"ok"}` |
| 6 | `.dockerignore` | ✅ Done | Keeps `node_modules`, `.git`, `.env*`, `.next`, docs out of the image |
| 7 | `docker-compose.yml` for local runs | ✅ Done | Reads `.env` (optional) |
| 8 | `.env.example` template | ✅ Done | `.gitignore` updated so this file is committed |
| 9 | Checks verified outside Docker | ✅ Done | `lint`, `typecheck`, `next build` pass. Standalone server answers `/api/health` |
| 10 | `docker build` / `docker compose up` verified | ⏳ Pending | Not run yet: Docker Desktop was not running when the setup was written. **First person to run it: tick this off.** |
| 11 | CI builds the image (GitHub Actions) | ⏳ Pending | Waiting for a hosting decision. See [section 5](#5-cicd-plan-github-actions) |
| 12 | Deploy to a host | ⏳ Pending | Host not chosen yet. Setup is host-agnostic |

---

## 2. Files involved

| File | Purpose |
|---|---|
| [`Dockerfile`](../Dockerfile) | Builds the image. Lint and tests run before the production build |
| [`.dockerignore`](../.dockerignore) | Files Docker must not copy into the build (secrets, junk, build output) |
| [`docker-compose.yml`](../docker-compose.yml) | Runs the app locally with one command |
| [`.env.example`](../.env.example) | Template for your local `.env` (no real values) |
| [`src/app/api/health/route.ts`](../src/app/api/health/route.ts) | Health endpoint that Docker's `HEALTHCHECK` calls |
| [`next.config.ts`](../next.config.ts) | `output: "standalone"`, so the runtime image only has what it needs |

Project facts the setup relies on: Next.js 15 + TypeScript, npm (`package-lock.json`), Node 22 (`.nvmrc`), port 3000.

---

## 3. How to run it

### Prerequisites
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) installed and **running**.
- Check with `docker info`. It should print server details, not a "cannot connect" error.

### First time
```bash
cp .env.example .env          # create your local env file, then fill in real values
```

### Run the app (easiest)
```bash
docker compose up --build     # build the image and start it
```
Open http://localhost:3000. Health check: http://localhost:3000/api/health.

```bash
docker compose down           # stop and remove the container
docker compose up -d --build  # same as above, but runs in the background
docker compose logs -f        # follow the logs of a background run
```

### Run without compose
```bash
docker build -t project-pap .
docker run --rm -p 3000:3000 --env-file .env project-pap
```

### Run only the quality checks
These stop after the named stage. They are useful for checking code without building the full image.
```bash
docker build --target lint .  # ESLint + TypeScript type-check only
docker build --target test .  # tests only
```
If a check fails, the command exits with an error and prints the lint, type or test output.

### Check the container's health
```bash
docker ps                     # STATUS shows "(healthy)" or "(unhealthy)"
```
"(health: starting)" for the first ~15 seconds is normal.

---

## 4. How it works (beginner explanation)

A **multi-stage Dockerfile** is several small builds in a row. Later stages can copy files from earlier ones, and only the **last** stage becomes the image you ship. Everything else is thrown away.

| Stage | What it does | Why |
|---|---|---|
| `deps` | Copies only `package.json` + `package-lock.json`, then runs `npm ci` | Docker caches this step, so dependencies are reinstalled only when those two files change. Editing code doesn't trigger a reinstall |
| `source` | Adds your source code on top of `deps` | Shared starting point, so lint, test and build don't each copy the code again |
| `lint` | `npm run lint && npm run typecheck` | Stops the build on any lint or type error |
| `test` | `npm run test --if-present` | Stops the build on any failing test |
| `build` | `npm run build` | Creates the production build. It first copies a small "passed" file from `lint` and `test`; without that, Docker would skip those stages when building the final image |
| `runner` | Fresh Node image + only the built app | Small image: no source code, no dev tools, no secrets. Runs as a non-root user, listens on port 3000, checks `/api/health` every 30 s |

### Environment variables and secrets
- `.env` is **never** copied into the image (`.dockerignore` blocks it). Values are passed in when the container **starts** (`env_file` in compose, `--env-file` in `docker run`).
- To add a new variable:
  1. Add it to `.env.example` with a dummy value and a comment.
  2. Add the real value to your own `.env`.
  3. On the host, set it in the host's secrets/env settings.
- **Watch out:** Next.js writes any `NEXT_PUBLIC_*` variable into the browser JavaScript **at build time**. Anyone can see these values, so they must never contain secrets. Changing them also needs a rebuild, not just a restart.

---

## 5. CI/CD plan (GitHub Actions)

Today, [`.github/workflows/ci.yml`](../.github/workflows/ci.yml) runs lint, type-check, test and build directly on the runner, with no Docker. That stays as it is.

Once a host is chosen, add a job that builds and pushes the image. Lint and test are part of the image build, so an image can't be pushed unless they pass.

```yaml
- uses: docker/setup-buildx-action@v3
- uses: docker/login-action@v3            # GHCR, Docker Hub, ECR, GCR… pick one
  with:
    registry: ghcr.io
    username: ${{ github.actor }}
    password: ${{ secrets.GITHUB_TOKEN }}
- uses: docker/build-push-action@v6
  with:
    push: true
    tags: ghcr.io/<org>/project-pap:${{ github.sha }}
    cache-from: type=gha
    cache-to: type=gha,mode=max
```

After that, only the **deploy step** depends on the host (Cloud Run, ECS, Fly.io, a VPS with `docker compose`, Kubernetes, …). It points the host at the pushed image tag and sets env vars in the host's secret store. The Docker files don't need to change, because:
- all configuration comes from environment variables,
- the app listens on `0.0.0.0:$PORT`,
- `/api/health` works as a load balancer's health-check URL.

---

## 6. Open items

1. **Verify the Docker build.** Run `docker compose up --build` and confirm the app and `/api/health` work and `docker ps` shows `(healthy)`. Then mark item 10 ✅ with the date.
2. **Add real tests.** Playwright is installed but there are no tests and no `test` script. Once a `"test"` script is added to `package.json`, Docker and CI will run it automatically.
   - If the tests need a browser, the `test` stage will need Chromium installed, or the tests should run outside Docker.
3. **Choose a host**, then add the CI image job from [section 5](#5-cicd-plan-github-actions) and a deploy step.
4. **Keep the Node version in sync.** If `.nvmrc` changes major version, update `NODE_IMAGE` at the top of the `Dockerfile`.

---

## 7. Troubleshooting

| Problem | Fix |
|---|---|
| `failed to connect to the docker API` / `Cannot connect to the Docker daemon` | Start Docker Desktop and wait until it says "running" |
| `port is already allocated` | Something else uses port 3000. Stop it, or change compose `ports` to e.g. `"8080:3000"` and open http://localhost:8080 |
| Build fails at the `lint` stage | Run `npm run lint` and `npm run typecheck` locally, fix the errors, and build again |
| `npm ci` fails: lockfile out of sync | Run `npm install` locally and commit the updated `package-lock.json` |
| Container shows `(unhealthy)` | `docker compose logs` to see why the server isn't answering. Check that `/api/health` still exists |
| Env change not picked up | Runtime vars: `docker compose up -d` (recreates the container). `NEXT_PUBLIC_*` vars: rebuild with `--build` |
