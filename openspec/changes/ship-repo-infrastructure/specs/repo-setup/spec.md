# Spec: Repo Setup

**Capability:** Repository initialization and version control hygiene

## ADDED Requirements

### Requirement: Git repository with .gitignore
The project MUST have a properly configured `.gitignore` that excludes build artifacts, dependencies, environment files, and OS/IDE files.

#### Scenario: Developer clones fresh repo
**Given** the repo is cloned from GitHub
**When** `pnpm install` is run
**Then** `git status` shows no untracked files from node_modules, dist, or .env

#### Scenario: Source Lens history file is not tracked
**Given** Source Lens has been used locally (creating `.source-lens/history.jsonl`)
**When** checking git status
**Then** the `.source-lens/` directory is ignored

### Requirement: Private GitHub repository
The project MUST be hosted as a private repository at `stussysenik/source-lens`.

#### Scenario: Repository visibility
**Given** the repo exists on GitHub
**When** an unauthenticated user tries to access it
**Then** they receive a 404

### Requirement: Conventional commit enforcement
All commits MUST follow Conventional Commits format, enforced by a git hook.

#### Scenario: Invalid commit message rejected
**Given** a developer stages changes
**When** they commit with message `"fixed stuff"`
**Then** the commit-msg hook rejects with a commitlint error

#### Scenario: Valid commit message accepted
**Given** a developer stages changes
**When** they commit with message `"feat: add style provenance gatherer"`
**Then** the commit is created successfully
