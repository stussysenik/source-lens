# Design: Ship Repo Infrastructure

**Change ID:** `ship-repo-infrastructure`

## Architecture Diagram

```mermaid
flowchart TD
    subgraph Local["Local Development"]
        DEV[Developer] --> |"git commit"| HUSKY[Husky Hooks]
        HUSKY --> |"commit-msg"| CLINT[commitlint<br/>conventional format]
        HUSKY --> |"pre-commit"| TC[pnpm typecheck]
        CLINT --> |pass| GIT[Git Commit Created]
        TC --> |pass| GIT
        GIT --> |"git push"| GH[GitHub Remote]
    end

    subgraph GitHub["GitHub Actions"]
        GH --> |"push/PR"| CI[CI Workflow]
        CI --> LINT[Typecheck]
        CI --> TEST[Vitest]
        CI --> BUILD[Build]
        LINT & TEST & BUILD --> |all pass| GREEN[CI Green]

        GH --> |"push to main"| REL[Release Workflow]
        REL --> |"after CI"| MSR[multi-semantic-release]
        MSR --> |"core changed?"| RC[Release @source-lens/core]
        MSR --> |"vite-plugin changed?"| RV[Release @source-lens/vite-plugin]
        MSR --> |"overlay changed?"| RO[Release @source-lens/overlay]
        RC & RV & RO --> TAG[Git Tags + GitHub Releases + Changelogs]
    end
```

## Key Decisions

### 1. multi-semantic-release over alternatives

**Chosen:** `multi-semantic-release` — wraps semantic-release to handle monorepo workspaces. Each package gets independent semver based on conventional commits scoped to its files.

**Rejected:**
- `@changesets/cli` — More manual (write changeset files), user specifically requested semantic-release
- Single-package semantic-release — Versions all packages together, loses independent lifecycle
- `release-please` — Google's approach, good but different commit convention and more opinionated

### 2. GitHub Releases only, no npm publish

Private repo → no npm registry. semantic-release will:
- Analyze conventional commits since last release
- Determine semver bump (patch/minor/major)
- Create git tag (`@source-lens/core@1.2.3`)
- Create GitHub Release with auto-generated changelog
- Skip `@semantic-release/npm` publish step

When the project goes public, we add `@semantic-release/npm` to each package's `.releaserc.json`.

### 3. Husky v9 + commitlint

Husky v9 is the simplest git hook manager. Combined with `@commitlint/config-conventional`:
- `commit-msg` hook → validates conventional commit format
- `pre-commit` hook → runs `pnpm typecheck`

No lint-staged (no linter configured yet). Can be added later.

### 4. CI matrix: pnpm + Node 22

Single CI job, not matrix — project is simple enough. Uses:
- `pnpm/action-setup@v4` for pnpm
- `actions/setup-node@v4` with Node 22 and pnpm cache
- Sequential: install → typecheck → test → build

### 5. Branch protection

After initial push, configure:
- Require CI status checks to pass before merge
- No force push to main
- No direct push to main (after initial setup)
