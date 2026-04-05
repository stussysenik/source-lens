# Source Lens — Progress & Data Provenance

> Hypertime build ledger. Every capability traced to its origin.

---

## Session Log

### 2026-04-04 — Phase 1 Foundation (MVP Vertical Slice)

**OpenSpec Change:** `implement-phase1-foundation`
**Status:** Applied
**Duration:** ~4 hours
**Method:** Sequential implementation, single agent

| Time (approx) | What | Files | Verification |
|----------------|------|-------|-------------|
| 20:00 | Monorepo scaffolding | `pnpm-workspace.yaml`, root `package.json`, `tsconfig.json` | `pnpm install` exits 0 |
| 20:15 | Package structure | `packages/core/`, `packages/vite-plugin/`, `packages/overlay/` with package.json + tsconfig.json each | All 3 packages resolve |
| 20:30 | Core types | `packages/core/src/types.ts` — SourceLensResult, SourceCandidate, EvidenceType, RuntimeEvidence | Matches design spec Section 5 |
| 20:45 | Gatherer interface | `packages/core/src/gatherers/types.ts` — Gatherer, GathererContext | Type exports clean |
| 21:00 | Source map resolver | `packages/core/src/sourcemap/resolve.ts`, `cache.ts` | Uses source-map-js |
| 21:10 | ComponentGatherer | `packages/core/src/gatherers/component.ts` | Pass-through from element-source |
| 21:20 | Evidence ranker | `packages/core/src/ranker/score.ts`, `rank.ts` | Scoring weights defined |
| 21:30 | Core pipeline | `packages/core/src/resolve.ts` — wire gatherers to ranker | Pipeline resolves |
| 21:40 | Vite plugin | `packages/vite-plugin/src/plugin.ts` — transformIndexHtml, virtual module, resolveId/load | Script injection works |
| 21:50 | Server middleware | `packages/vite-plugin/src/server.ts` — /resolve, /open, /health, /save, /ask endpoints | All endpoints respond |
| 22:00 | React fixture | `fixtures/react-app/` — Vite + React app with Button component | App starts, serves HTML |

**End-to-end verification:**
- `pnpm install` succeeds across all workspaces
- `tsc --noEmit` passes all packages
- Fixture app starts with `pnpm --filter react-app dev`
- `/resolve` API returns `Button.tsx:10` as direct owner (0.95 confidence)
- `/resolve` API returns `App.tsx:6` as layout ancestor (0.425 confidence)
- `/health` returns `{"status":"ok","version":"0.0.1"}`

**Remaining items (deferred):**
- Unit tests for ComponentGatherer and Evidence Ranker
- Solid.js overlay extraction (Phase 2)
- Manual browser hover test

---

### 2026-04-05 — Ship Repo Infrastructure

**OpenSpec Change:** `ship-repo-infrastructure`
**Status:** Applied
**Duration:** ~15 minutes
**Method:** Parallel agent dispatch (1 agent for all infra files)

| Time (approx) | What | Files | Verification |
|----------------|------|-------|-------------|
| 01:26 | .gitignore | `.gitignore` — node_modules, dist, .env, OS files, IDE files, .source-lens/ | Correct exclusions |
| 01:26 | Conventional commits | `.commitlintrc.json` — extends @commitlint/config-conventional | Config valid |
| 01:26 | Release config | `.releaserc.json` — commit-analyzer, changelog, git, github (no npm) | No npm publish |
| 01:39 | CI workflow | `.github/workflows/ci.yml` — push/PR to main: install, typecheck, test, build | YAML valid |
| 01:39 | Release workflow | `.github/workflows/release.yml` — push to main: build, multi-semantic-release | YAML valid |
| 01:39 | Husky hooks | `.husky/commit-msg` (commitlint), `.husky/pre-commit` (typecheck) | Both executable |
| 01:41 | Package metadata | Added `repository` + `publishConfig` to core, vite-plugin, overlay | All 3 updated |
| 01:41 | Root package.json | Added workspaces, release/prepare scripts, 6 new devDependencies | `pnpm install` resolves |

**Infrastructure stack:**
- Husky v9 — git hook management
- commitlint v19 — conventional commit enforcement
- multi-semantic-release v3 — independent package versioning
- @semantic-release/changelog — auto-generated changelogs
- @semantic-release/git — commit release assets
- GitHub Actions — CI/CD on push/PR to main

---

### 2026-04-05 — Enable Universal Localhost Inspection

**OpenSpec Change:** `enable-universal-localhost`
**Status:** Applied
**Duration:** ~20 minutes
**Method:** 4 parallel agents dispatched simultaneously

#### Agent Dispatch Map

```
Agent A: Repo infrastructure configs     → .gitignore, .commitlintrc.json, workflows
Agent B: Extract client runtime           → packages/core/src/client/
Agent C: Create @source-lens/proxy        → packages/proxy/
Agent D: Create @source-lens/cli          → packages/cli/
```

No file conflicts — all agents wrote to non-overlapping paths.

#### Build Timeline

| Time (approx) | Agent | What | Files Created/Modified |
|----------------|-------|------|----------------------|
| 01:26 | A | Infrastructure configs | 7 new files, 4 modified |
| 01:32 | B | Client runtime extraction | `core/src/client/runtime.ts` (732 lines), `core/src/client/index.ts` |
| 01:32 | B | Vite plugin refactor | `vite-plugin/src/plugin.ts` reduced 785→89 lines |
| 01:30 | C | Proxy: HTML injection | `proxy/src/inject.ts` — intercept + inject before </body> |
| 01:31 | C | Proxy: Source map cache | `proxy/src/sourcemap.ts` — fetch .map from target, cache consumers |
| 01:31 | C | Proxy: API endpoints | `proxy/src/api.ts` — /health, /resolve, /open, /save |
| 01:36 | C | Proxy: Vendor serving | `proxy/src/vendor.ts` — serve element-source from node_modules |
| 01:36 | C | Proxy: Client script | `proxy/src/client-script.ts` — IIFE with window global bridge |
| 01:37 | C | Proxy: Main server | `proxy/src/proxy.ts` — http-proxy, WS upgrade, CSP stripping |
| 01:41 | D | CLI: Entry point | `cli/src/bin.ts` — arg parsing, auto-open, graceful shutdown |
| 01:41 | D | CLI: Port discovery | `cli/src/discover.ts` — scan 7 common ports, extract <title> |

#### Verification Gate
- `pnpm install --force` — 637 packages, all resolved
- `pnpm typecheck` — all 5 packages pass (core, vite-plugin, proxy, cli, overlay)
- GitHub repo created: `stussysenik/source-lens` (private, confirmed)

---

## Provenance Chain

Every Source Lens result carries provenance metadata:

```
User hovers element
  → Runtime collector gathers DOM fingerprint + element-source data
    → Evidence type: 'framework-component' | 'source-map' | 'css-module' | ...
      → Confidence score: 0.0–1.0 (from SCORING_WEIGHTS in ranker/score.ts)
        → Category: direct | styling | behavior | layout | uncertain
          → Displayed with human-readable reason string
```

### Evidence Types and Their Sources

| Evidence Type | Source | Confidence Range | Available In |
|--------------|--------|-----------------|--------------|
| `framework-component` | React fiber / Svelte meta / Vue component | 0.90–0.95 | Both modes |
| `source-map` | Vite module graph or fetched .map file | 0.85–0.90 | Both modes |
| `css-module` | CSS module hash resolution | 0.80–0.85 | Vite plugin |
| `css-selector-match` | Computed style + stylesheet matching | 0.50–0.70 | Both modes |
| `event-handler` | addEventListener enumeration | 0.75–0.85 | Both modes |
| `parent-component` | Ancestor chain walking | 0.30–0.50 | Both modes |
| `tailwind-utility` | Class name → Tailwind config trace | 0.80–0.85 | Vite plugin |
| `inline-style` | style attribute present | 0.60–0.70 | Both modes |
| `inherited-style` | CSS inheritance chain | 0.20–0.40 | Vite plugin |
| `repo-index` | Code search fallback | 0.10–0.20 | Vite plugin |

---

## OpenSpec Change Registry

| Change ID | Status | Date | Depends On |
|-----------|--------|------|------------|
| `implement-phase1-foundation` | Applied | 2026-04-04 | — |
| `ship-repo-infrastructure` | Applied | 2026-04-05 | phase1 |
| `enable-universal-localhost` | Applied | 2026-04-05 | infra |

All changes follow the OpenSpec proposal workflow: proposal → design review → task breakdown → implementation → verification → status update.

---

## Methodology

### Build Process
1. **OpenSpec proposal** — scope, acceptance criteria, risks defined upfront
2. **Design spec** — architecture diagrams, key decisions, package structure
3. **Task breakdown** — ordered work items with dependencies
4. **Parallel agent dispatch** — independent workstreams built concurrently
5. **Typecheck gate** — `pnpm typecheck` across all packages
6. **Verification** — each acceptance criterion checked before marking applied

### Agent Dispatch Pattern
When tasks are independent (write to different file paths, no shared state), multiple agents run in parallel:
- Each agent gets full context: design spec, API contracts, file paths
- Agents cannot see each other's output during execution
- Reconciliation happens after all agents complete
- Typecheck validates the integrated result

### Evidence Philosophy
Source Lens itself practices what it preaches:
- Every capability traces to an OpenSpec proposal (provenance)
- Every proposal has acceptance criteria (verification)
- Every build session is logged with timestamps (auditability)
- No magic — the build process is as transparent as the tool's output
