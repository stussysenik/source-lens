# Tasks: ship-repo-infrastructure

## Repo Infrastructure — Ordered Work Items

### 1. Create .gitignore
- [x] Add node_modules, dist, build, .env, .env.local, *.pem
- [x] Add OS files (.DS_Store, Thumbs.db)
- [x] Add IDE files (.vscode/, .idea/, *.swp)
- [x] Add Source Lens runtime artifacts (.source-lens/)
- [x] Add pnpm-lock.yaml lockfile (keep tracked)
- [x] Verify: `git status` shows clean set of trackable files

### 2. Create GitHub repo
- [x] `gh repo create stussysenik/source-lens --private --source=.`
- [x] Verify: `gh repo view stussysenik/source-lens` succeeds

### 3. Initial commit
- [x] `git add` all project files (excluding .gitignore'd paths)
- [x] `git commit -m "feat: initial Source Lens monorepo with Phase 1 foundation"`
- [x] `git push -u origin main`
- [x] Verify: code visible on GitHub

### 4. Install conventional commit tooling
- [x] `pnpm add -Dw @commitlint/cli @commitlint/config-conventional`
- [x] Create `.commitlintrc.json` extending `@commitlint/config-conventional`
- [x] `pnpm add -Dw husky`
- [x] `pnpm exec husky init`
- [x] Create `.husky/commit-msg` hook running commitlint
- [x] Create `.husky/pre-commit` hook running `pnpm typecheck`
- [x] Verify: `git commit -m "bad"` is rejected
- [x] Verify: `git commit -m "feat: test"` passes commitlint
- [x] Commit: `chore: add conventional commits with commitlint and husky`

### 5. Set up multi-semantic-release
- [x] `pnpm add -Dw multi-semantic-release @semantic-release/changelog @semantic-release/git`
- [x] Add `workspaces` field to root `package.json` matching pnpm workspace
- [x] Create root `.releaserc.json` with shared config
- [x] Create per-package `.releaserc.json` (core, vite-plugin, overlay)
- [x] Configure: GitHub Releases + changelog, no npm publish
- [x] Add `release` script to root package.json
- [x] Verify: `pnpm release --dry-run` shows expected version bumps
- [x] Commit: `chore: add multi-semantic-release for independent package versioning`

### 6. Set up GitHub Actions CI
- [x] Create `.github/workflows/ci.yml`
  - Trigger: push to main, pull_request to main
  - Steps: checkout, pnpm setup, node setup with cache, install, typecheck, test, build
- [x] Push and verify: Actions tab shows CI running
- [x] Verify: all 3 steps pass (typecheck, test, build)
- [x] Commit: `ci: add GitHub Actions CI pipeline`

### 7. Set up release workflow
- [x] Create `.github/workflows/release.yml`
  - Trigger: push to main (after CI)
  - Steps: checkout with full history, pnpm setup, install, multi-semantic-release
  - Needs: `GITHUB_TOKEN` (automatic)
- [x] Push and verify: release workflow creates tag + GitHub Release
- [x] Commit: `ci: add semantic-release workflow for automated releases`

### 8. Configure branch protection
- [x] Require CI status checks before merge
- [x] Prevent force push to main
- [x] Verify: PR without passing CI cannot merge

### Dependencies
- Task 3 depends on tasks 1-2
- Tasks 4-5 depend on task 3
- Tasks 6-7 depend on task 4
- Task 8 depends on task 6
- Tasks 4 and 5 can run in parallel
