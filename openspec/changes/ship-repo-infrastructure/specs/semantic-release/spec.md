# Spec: Semantic Release

**Capability:** Automated versioning and changelog generation per package
**Related:** `ci-cd` (depends on), `repo-setup` (depends on)

## ADDED Requirements

### Requirement: Independent package versioning
Each workspace package MUST be versioned independently based on conventional commits touching its files.

#### Scenario: Commit touches only core package
**Given** a commit feat add style gatherer modifies only files in packages/core/
**When** semantic-release runs on main
**Then** only @source-lens/core gets a version bump (minor) and other packages remain unchanged

#### Scenario: Commit touches multiple packages
**Given** a commit modifies files in both packages/core/ and packages/vite-plugin/
**When** semantic-release runs on main
**Then** both packages get version bumps according to the commit type

### Requirement: GitHub Releases with changelogs
Each version bump MUST create a GitHub Release with an auto-generated changelog from conventional commits.

#### Scenario: Minor version release
**Given** two commits since last release: a feat and a fix
**When** semantic-release runs
**Then** a GitHub Release is created with tag and the release body contains Features and Bug Fixes sections

### Requirement: No npm publish
While the repo is private, semantic-release MUST NOT attempt to publish packages to any npm registry.

#### Scenario: Release workflow completes
**Given** semantic-release determines a version bump is needed
**When** the release workflow runs
**Then** git tags and GitHub Releases are created and no npm publish command is executed

### Requirement: Dry run capability
The system MUST support a dry-run mode that previews what semantic-release would do without creating actual releases.

#### Scenario: Dry run preview
**Given** there are unreleased commits on main
**When** pnpm release --dry-run is executed
**Then** the expected version bumps and changelog entries are printed and no tags or releases are created
