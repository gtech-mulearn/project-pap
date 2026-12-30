# Political Accountability Platform (frontend)

Public records about elected representatives in Kerala, in English and Malayalam, with the source of every value. A Next.js site that reads the PAP API, plus a staff console at `/admin`.

## Run it

1. Use the Node version in `.nvmrc`, then `npm ci`.
2. Copy `.env.example` to `.env` and fill in `PAP_API_BASE_URL`. Without it no page has data.
3. `npm run dev`, then open http://localhost:3000. With Docker instead: [docs/DOCKER.md](docs/DOCKER.md).

## Check it

| Command | What it does |
|---|---|
| `npm run lint` | ESLint, with the layer, import and class-name rules |
| `npm run knip` | Unused files, exports and packages, and import cycles |
| `npm run typecheck` | Generates the route types, then TypeScript |
| `npm test` | Unit and component tests (Vitest) |
| `npm run test:e2e` | Playwright against a mock API; run `npm run build` first |
| `npm run verify` | All of the above |

CI runs the same checks on every pull request.

## Learn more

- [docs/architecture.md](docs/architecture.md): folders, which may import which, and the rules for new code
- [docs/GIT_WORKFLOW.md](docs/GIT_WORKFLOW.md): branches, pull requests and the E2E mock API
- [PROJECT_PROGRESS.md](PROJECT_PROGRESS.md): history of the screens

## Deploy and roll back

The live site is the Cloudflare Worker `project-pap`: https://project-pap.pap-demo.workers.dev. The `name` in `wrangler.jsonc` must stay the same as the Worker's name in the Cloudflare dashboard. With another name, a command-line deploy creates a second site and leaves the live one unchanged.

### Deploy

**Normal way:** merge a pull request into `dev`. Cloudflare then builds and deploys the live site. The result is the `Workers Builds: project-pap` check on the merge commit.

The build reads `PAP_MEDIA_URL`, the server people's photos come from. When it changes, set it in the Cloudflare dashboard as a **build** variable (the Worker's Settings → Build) and deploy again. Photos from any other server are blocked and people's initials show instead.

**From the command line** (needs access to the Cloudflare account):

1. Use Node 22 (`nvm use`), switch to an up-to-date `dev` with no local changes, and run `npm ci`.
2. Check that `PAP_API_BASE_URL` in `.env` is the API the live site should use, and that `PAP_MEDIA_URL` is that API's media server (needed when it is not the dev one). The build reads both.
3. Sign in: `npx wrangler login`.
4. Deploy: `npm run cf:deploy`. It runs all the checks first and stops if one fails. See [Before a production release](docs/GIT_WORKFLOW.md#before-a-production-release).

**After every deploy**, open the home page and [`/api/health`](https://project-pap.pap-demo.workers.dev/api/health), which should show `{"status":"ok"}`.

### Roll back

1. Find the last good version: `npx wrangler deployments list`.
2. Put it back: `npx wrangler rollback <version-id>`.
3. Check the site as after a deploy.
4. Revert the bad pull request on `dev`. Otherwise the next merge deploys the fault again.

A rollback changes only the website, not the API or its data.
