# Spec: CI/CD Pipeline

**Capability:** Automated quality gates and deployment pipeline
**Related:** `repo-setup` (depends on), `semantic-release` (feeds into)

## ADDED Requirements

### Requirement: Quality gate pipeline on every change
Every push to main and every pull request MUST run typecheck, test, and build. All three MUST pass.

#### Scenario: PR with type error
**Given** a PR introduces a TypeScript error in `packages/core/src/types.ts`
**When** CI runs on the PR
**Then** the typecheck step fails and the PR is blocked from merge

#### Scenario: Clean PR passes CI
**Given** a PR with valid TypeScript, passing tests, and successful build
**When** CI runs on the PR
**Then** all three steps pass and the PR shows a green check

### Requirement: pnpm caching for fast CI
CI MUST cache pnpm dependencies to avoid redundant installs.

#### Scenario: Repeat CI run
**Given** CI has run once and cached node_modules
**When** a new commit pushes with no dependency changes
**Then** pnpm install completes in under 10 seconds using cache

### Requirement: Branch protection on main
The main branch MUST require passing CI status checks before merge. Force pushes to main MUST be blocked.

#### Scenario: Merge without CI
**Given** a PR with failing CI
**When** attempting to merge via GitHub UI
**Then** the merge button is disabled with required checks have not passed
