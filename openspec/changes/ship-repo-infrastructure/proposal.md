# Proposal: Ship Repo Infrastructure

**Change ID:** `ship-repo-infrastructure`
**Status:** Proposed
**Date:** 2026-04-05
**Depends on:** `implement-phase1-foundation` (applied)

---

## Problem Statement

Source Lens has a working Phase 1 implementation locally but no git history, no GitHub remote, no CI/CD, and no release automation. The repo has zero commits — everything is untracked. Before building further (universal localhost support, Phase 2 features), we need a solid foundation: version control, automated quality gates, and semantic versioning.

Without this:
- No commit history to bisect or revert
- No CI to catch type errors or test failures
- No versioning for the 3 workspace packages
- No changelog for tracking what changed between versions
- Can't reference the repo from other projects (e.g., portfolio-forever)

## Proposed Change

Ship the repo infrastructure in one pass:

1. **`.gitignore`** — node_modules, dist, .env, build artifacts, OS files, IDE config
2. **Conventional commits** — commitlint with `@commitlint/config-conventional`, husky for git hooks
3. **`multi-semantic-release`** — independent versioning per package (`@source-lens/core`, `@source-lens/vite-plugin`, `@source-lens/overlay`)
4. **GitHub Actions CI** — typecheck, test, build on every PR and push to main
5. **Release workflow** — semantic-release on main push, GitHub Releases only (no npm publish — private repo)
6. **GitHub repo** — `stussysenik/source-lens`, private
7. **Initial commit** — all existing Phase 1 code, clean history start
8. **Branch protection** — require CI pass before merge to main

## Affected Files

All new infrastructure files:

- `.gitignore`
- `.commitlintrc.json`
- `.husky/commit-msg`
- `.husky/pre-commit`
- `.releaserc.json` (root)
- `packages/core/.releaserc.json`
- `packages/vite-plugin/.releaserc.json`
- `packages/overlay/.releaserc.json`
- `.github/workflows/ci.yml`
- `.github/workflows/release.yml`
- `package.json` (add devDependencies + scripts)

Modified:
- `packages/core/package.json` (add `repository`, `publishConfig`)
- `packages/vite-plugin/package.json` (same)
- `packages/overlay/package.json` (same)

## Acceptance Criteria

| # | Criterion | Verification |
|---|-----------|-------------|
| 1 | `.gitignore` excludes node_modules, dist, .env, OS files | `git status` shows no ignored files tracked |
| 2 | Conventional commit messages enforced | `git commit -m "bad msg"` rejected by commitlint hook |
| 3 | `pnpm typecheck` runs as pre-commit hook | Commit fails if types are broken |
| 4 | GitHub repo exists at `stussysenik/source-lens` (private) | `gh repo view stussysenik/source-lens` succeeds |
| 5 | CI runs typecheck + test + build on push | GitHub Actions shows green on initial push |
| 6 | semantic-release creates GitHub Release on main push | Release tag appears after CI passes |
| 7 | Each package can version independently | Commit touching only `core` versions only `core` |
| 8 | No npm publish attempted | `.releaserc.json` has `@semantic-release/npm` disabled or absent |

## Risks

- **Husky + pnpm compatibility** — Husky v9 works with pnpm but needs `pnpm exec` in hooks. Well-documented, low risk.
- **multi-semantic-release monorepo detection** — Needs correct `workspaces` field in root package.json. Already have `pnpm-workspace.yaml`.
- **GitHub Actions pnpm caching** — Needs `pnpm/action-setup` action. Standard pattern.
