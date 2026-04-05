# Tasks: ship-repo-infrastructure

## Repo Infrastructure — Ordered Work Items

### 1. Create .gitignore
- [ ] Add node_modules, dist, build, .env, .env.local, *.pem
- [ ] Add OS files (.DS_Store, Thumbs.db)
- [ ] Add IDE files (.vscode/, .idea/, *.swp)
- [ ] Add Source Lens runtime artifacts (.source-lens/)
- [ ] Add pnpm-lock.yaml lockfile (keep tracked)
- [ ] Verify: `git status` shows clean set of trackable files

### 2. Create GitHub repo
- [ ] `gh repo create stussysenik/source-lens --private --source=.`
- [ ] Verify: `gh repo view stussysenik/source-lens` succeeds

### 3. Initial commit
- [ ] `git add` all project files (excluding .gitignore'd paths)
- [ ] `git commit -m "feat: initial Source Lens monorepo with Phase 1 foundation"`
- [ ] `git push -u origin main`
- [ ] Verify: code visible on GitHub

### 4. Install conventional commit tooling
- [ ] `pnpm add -Dw @commitlint/cli @commitlint/config-conventional`
- [ ] Create `.commitlintrc.json` extending `@commitlint/config-conventional`
- [ ] `pnpm add -Dw husky`
- [ ] `pnpm exec husky init`
- [ ] Create `.husky/commit-msg` hook running commitlint
- [ ] Create `.husky/pre-commit` hook running `pnpm typecheck`
- [ ] Verify: `git commit -m "bad"` is rejected
- [ ] Verify: `git commit -m "feat: test"` passes commitlint
- [ ] Commit: `chore: add conventional commits with commitlint and husky`

### 5. Set up multi-semantic-release
- [ ] `pnpm add -Dw multi-semantic-release @semantic-release/changelog @semantic-release/git`
- [ ] Add `workspaces` field to root `package.json` matching pnpm workspace
- [ ] Create root `.releaserc.json` with shared config
- [ ] Create per-package `.releaserc.json` (core, vite-plugin, overlay)
- [ ] Configure: GitHub Releases + changelog, no npm publish
- [ ] Add `release` script to root package.json
- [ ] Verify: `pnpm release --dry-run` shows expected version bumps
- [ ] Commit: `chore: add multi-semantic-release for independent package versioning`

### 6. Set up GitHub Actions CI
- [ ] Create `.github/workflows/ci.yml`
  - Trigger: push to main, pull_request to main
  - Steps: checkout, pnpm setup, node setup with cache, install, typecheck, test, build
- [ ] Push and verify: Actions tab shows CI running
- [ ] Verify: all 3 steps pass (typecheck, test, build)
- [ ] Commit: `ci: add GitHub Actions CI pipeline`

### 7. Set up release workflow
- [ ] Create `.github/workflows/release.yml`
  - Trigger: push to main (after CI)
  - Steps: checkout with full history, pnpm setup, install, multi-semantic-release
  - Needs: `GITHUB_TOKEN` (automatic)
- [ ] Push and verify: release workflow creates tag + GitHub Release
- [ ] Commit: `ci: add semantic-release workflow for automated releases`

### 8. Configure branch protection
- [ ] Require CI status checks before merge
- [ ] Prevent force push to main
- [ ] Verify: PR without passing CI cannot merge

### Dependencies
- Task 3 depends on tasks 1-2
- Tasks 4-5 depend on task 3
- Tasks 6-7 depend on task 4
- Task 8 depends on task 6
- Tasks 4 and 5 can run in parallel
