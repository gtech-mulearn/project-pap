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
| Steps | `npm ci` → `npm run lint` (ESLint) → `npm run typecheck` (`next typegen && tsc --noEmit`) → `npm run test --if-present` → `npm run build` |
| Build cache | `.next/cache` is cached between runs |
| Permissions | read-only (`contents: read`). No deployment. |
| Check name for branch protection | `Lint, type-check, test and build` |

Tests: no `test` script exists yet, so the test step is skipped. Once a `"test"` script is added to `package.json` (e.g. Playwright), CI runs it automatically.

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
