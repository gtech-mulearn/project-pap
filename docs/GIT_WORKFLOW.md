# Git workflow and CI

Repository: https://github.com/gtech-mulearn/project-pap

## Branch model

| Branch | Purpose | How changes arrive |
|---|---|---|
| `master` | Production | PR from `staging` (maintainers) |
| `staging` | Pre-production testing | PR from `dev` (maintainers) |
| `dev` | Development (integration) | PR from `feature/*` (contributors) |
| `feature/<short-name>` | One task per branch, e.g. `feature/03-browse-by-place` | Pushed by the contributor |

Contributors never push to `master`, `staging` or `dev` directly.

## CI (`.github/workflows/ci.yml`)

| | |
|---|---|
| Runs on | pushes to `feature/**`, and pull requests into `dev`, `staging` or `master` |
| Node | version in `.nvmrc` (22), npm cache from `package-lock.json` |
| Steps | `npm ci` → `npm run lint` (ESLint) → `npm run typecheck` (`next typegen && tsc --noEmit`) → `npm test` (Vitest) → `npm run build` → `npm run test:e2e` (Playwright) |
| Build cache | `.next/cache` is cached between runs |
| Permissions | read-only (`contents: read`). No deployment. |
| Check name for branch protection | `Lint, type-check, test and build` |

### Security notices

A second CI job, `Security notices (npm audit)`, fails when a package has a high or critical notice. It needs no install, so run the same check with `npm audit --audit-level=high`.

- **Fix a notice** with `npm audit fix`. Never add `--force`: it can install a new major version, or a very old one (OpenNext 0.3.0).
- **When a package pins an old copy of another**, set the fixed version of the same major under `overrides` in `package.json`. Remove the line once the package asks for a fixed version itself:
  - `next` → `postcss`: Next 15 pins 8.4.31. Fixed in Next 16.
  - `miniflare` → `ws`: miniflare (part of `wrangler`, used to build and deploy) pins 8.23.1.
- **When there is no fix**, write the reason here, with the notice's link.
- **Next 16 waits until after launch.** It is a major change that needs every page tested again, and our patch in `patches/` is for Next 15. Until then, take the 15.5 security releases: change the version in `package.json`, rename the patch file, and update its name in `next.config.ts` and the E2E comments.

Dependabot (`.github/dependabot.yml`) opens a weekly pull request with updates into `dev`.

### E2E tests and the mock API

Playwright never uses a real backend, on pull requests or before a release. `playwright.config.ts` starts the production build and a mock API (`e2e/mock-api/server.mjs`), and points the app at it with `PAP_API_BASE_URL`. The run fails, with no fallback, when:

- the mock API does not start, or stops during the tests;
- the app asks for something `e2e/mock-api/fixtures.json` does not have (the error lists each request to add);
- the app server tries to reach any other machine (`e2e/mock-api/block-network.mjs`).

Of the 116 fixtures, 70 are dev API answers saved in December 2026, without portraits; some are cut: the change log (`/changes`) to 5 rows, the ward member list to 39 of 787 rows, the people directory (`/people`) to 5, the Ernakulam MP's works to 5 of 125, the election contests to 3 of 37, and three source records to 2 of the records that cite them. Five only point to another fixture (`same_as`). The other 41 are synthetic: written or put together for UI testing only. **They are not real-world records**, whatever names, sources or `verified` values they hold. Each has `"synthetic": true` beside its `data` in `fixtures.json`; the mock API does not send that marker, so answers keep the real API's shape. Mark any new made-up fixture the same way and add it here.

| Synthetic fixture | What it stands for |
|---|---|
| `/parties/pap-party:in/inc` | INC party page, with two made-up people whose party is not on record or has no name yet |
| `/people/{deepak-joy,p-c-jayan,v-e-abdul-gafoor}` | Person pages holding only the offices in the recorded lists |
| `/people/anwar-sadath`, `/people/pap-person:01a2a130-c31c-76b9-b5e7-452e3906b82d`, `/people/pap-person:synthetic-anwar-sadath` | A slug shared with a made-up duplicate record: the "shared slug" answer, the person in office, the duplicate |
| `/people/seena`, `/people/pap-person:01a2a697-eaf6-7733-8997-01c7727c4f31`, `/people/pap-person:synthetic-seena` | A name two people in office share: the "shared slug" answer, the recorded person, a made-up one |
| `/people/seena-teacher` | A made-up councillor whose slug nobody shares |
| `/people/test-councillor-synthetic` | A made-up councillor for Kalamassery municipality ward 1 |
| `/people/not-a-person`, `/people/pap-person%3Asynthetic-seena` | "Not found" answers |
| `/promises/pap-promise:synthetic-1` | A placeholder party promise at its own address |
| `/promises?manifesto=pap-manifesto:eci/in/2024-04/pc-general#pap-party:in/inc@en` | 120 placeholder promises for paging and the filters: half with no record, 40 on health, 40 on education, 12 naming the Ernakulam seat (`places`, which the mock API filters by and never sends) |
| `/places/ocd-division/country:in/state:kl/delimitation:2008/ac:76` | Aluva constituency, with one of those made-up people as its MP |
| `/places/ocd-division/country:in/state:kl/mty:252224/wards`, `/places/ocd-division/country:in/state:kl/mty:252224/delimitation:2025/{ward:1,ward:2}` | Kalamassery municipality: its ward list (wards 1 and 2 only) and those wards; ward 2 has the same two made-up people |
| `/people/pap-person:01a2a697-8aa7-7363-ad26-612d48ae2eab` | Kochi mayor's page: a placeholder, "Test Mayor (synthetic)", at the real page's address |
| `/places/ocd-division/country:in/state:kl/delimitation:2008/ac:81` | Thripunithura constituency |
| `/places?parent=ocd-division/country:in/state:kl/delimitation:2008/ac:81` | Thripunithura's local bodies |
| `/places/ocd-division/country:in/state:kl/gp:221041/delimitation:2025/ward:1` | Alangad ward 1 |
| `/works?proposed_by=pap-person:01a2a130-f4db-72db-bffd-9348e4e12333`, `/works/pap-work:synthetic-no-place` | A made-up work of the Ernakulam MP with no place on record: the list and its own page |
| `/contributions?order=newest`, `/contributions?after=synthetic-contribution-3&order=newest`, `/contributions?action=corrected&order=newest`, `/contributions?after=nonsense&order=newest` | Made-up entries of the contributions list, about recorded records: two pages, the corrections, and the answer to a place that is not in the list |
| `/map/config`, `/map/shapes?…` | The home page map (#113), as if it were switched on: the 7 seats, the local bodies of Paravur and Thripunithura (two without a shape), and Chendamangalam's wards. Names and IDs are the real API's; the lines are the K-SMART draft, rounded to about 11 m |
| `/reader/me` | Reader sign-in state |
| `/reader/settings` | Reader settings |
| `/records/2caa67bcfed6` | Source record: Form 20, Paravur |
| `/records/f3b241513014` | Source record: Chief Minister page |
| `/search?q=Kalamassery`, `/search?q=seena` | Search results |

`e2e/pages.spec.ts` opens one page of each type in English and Malayalam and checks its heading, source link, width at 390 px and accessibility (#129). Add a row there for each new page type. Its `known` lists hold the accessibility faults of #56: delete them with the fix.

Run locally: `npm run build`, then `npm run test:e2e`. If port 3100 or 3101 is taken, set `E2E_PORT` (the mock API uses the next port).

### Before a production release

Only `npm run cf:deploy` runs `npm run verify` first: lint, type-check, unit tests, build and all E2E tests. If it fails, that command does not deploy.

**This does not fully protect production.** These are not guaranteed to run the checks:

- `npm run cf:upload`;
- `wrangler` or `opennextjs-cloudflare` commands run directly;
- builds started from the Cloudflare dashboard (their build command is set there, not in this repository).

`verify` tests the Next.js build, not the Cloudflare bundle, and does not check the real backend. The staff console is part of that build, but no E2E test covers it.

## State on 18 Nov 2026

- GitHub has only `main`, with 1 commit (`01a2d33`, README.md).
- The local project has branch `dev`, with 1 commit (`65b893e`, Create Next App), plus uncommitted work.
- **The two histories are unrelated.** They are joined once, with `git merge --allow-unrelated-histories`. That keeps both histories, with no rebase, reset or force-push.

## Steps for a repository maintainer (admin access required)

The contributor cannot do these steps.

1. **Rename `main` to `master`.**
   - On GitHub: **Code → Branches** (`/gtech-mulearn/project-pap/branches`), then **⋯** next to `main` → **Rename branch** → `master` → **Rename branch**.
   - GitHub keeps the history, retargets open PRs, and redirects old links.
2. **Create `staging` from `master`.**
   - On the same Branches page: **New branch** → name `staging`, source `master`.
3. **Create `dev` from `master`.**
   - **New branch** → name `dev`, source `master`.
4. **Give the contributor permission to push `feature/*` branches.**
   - This needs the **Write** role (Settings → Collaborators and teams), unless they already have it.
   - Pushing branches to this repository is needed because work is submitted from feature branches, not from a fork.
5. **(Recommended) Protect `dev`, `staging` and `master`.**
   - In **Settings → Rules → Rulesets** (or Branches → Add rule), for each branch:
     - Require a pull request before merging.
     - Require the status check `Lint, type-check, test and build` to pass. It appears after CI has run once.
     - Block force pushes and deletions.
6. **(Optional) Make `dev` the default branch.** In **Settings → General → Default branch**, so new PRs target `dev` by default.

Command-line equivalent for steps 2–3, run by someone with write access to those branches:

```powershell
git fetch origin
```

```powershell
git push origin origin/master:refs/heads/staging
```

```powershell
git push origin origin/master:refs/heads/dev
```

## Steps for the contributor (after the maintainer is done)

### 1. Commit the current work on a feature branch

`git switch -c` carries the uncommitted changes onto the new branch.

```powershell
git fetch origin
```

```powershell
git switch -c feature/01-02-home-and-search
```

```powershell
git add -A
```

```powershell
git commit -m "Implement 01 Home and 02 Search results, add CI workflow"
```

### 2. Join GitHub's history (one time only)

```powershell
git merge origin/dev --allow-unrelated-histories -m "Merge origin/dev into feature branch (join histories)"
```

Both sides have a `README.md`, so expect a conflict there.

1. Open `README.md` and keep the content you want, for example the `# project-pap` heading on top of the project notes.
2. Run:

```powershell
git add README.md
```

```powershell
git commit --no-edit
```

3. Check that everything still passes:

```powershell
npm run lint; npm run typecheck; npm run build
```

### 3. Push the feature branch and open the PR

```powershell
git push -u origin feature/01-02-home-and-search
```

1. On GitHub, use **Compare & pull request**. Set **base: `dev`** and **compare: `feature/01-02-home-and-search`**.
2. Fill in the description and create the PR.
3. CI runs on the push and again on the PR. The maintainer merges once it is green and reviewed.

### 4. After the PR is merged: point local `dev` at GitHub's `dev`

`origin/dev` now contains your old local commit, so this is a fast-forward. Nothing is reset or lost.

```powershell
git fetch origin
```

```powershell
git switch dev
```

```powershell
git merge --ff-only origin/dev
```

```powershell
git branch --set-upstream-to=origin/dev dev
```

### 5. Every later task

```powershell
git switch dev
```

```powershell
git pull --ff-only
```

```powershell
git switch -c feature/03-browse-by-place
```

Work and commit, then:

```powershell
git push -u origin feature/03-browse-by-place
```

Then open a PR with base `dev`.

- You don't need a local `staging` or `master`. If you want to inspect them, `git switch staging` creates a local copy that tracks `origin/staging`.
- Never push to `dev`, `staging` or `master` directly, and never force-push a branch that others use.
