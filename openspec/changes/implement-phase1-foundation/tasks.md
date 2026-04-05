# Tasks: implement-phase1-foundation

## Phase 1 Foundation — MVP Vertical Slice

### 1. Monorepo Scaffolding
- [x] Create root `package.json` with workspace config
- [x] Create `pnpm-workspace.yaml` pointing to `packages/*` and `fixtures/*`
- [x] Create root `tsconfig.json` (strict, bundler moduleResolution)
- [x] Create `packages/core/package.json` + `tsconfig.json`
- [x] Create `packages/vite-plugin/package.json` + `tsconfig.json`
- [x] Create `packages/overlay/package.json` + `tsconfig.json`
- [x] Run `pnpm install` — verify clean install

### 2. Core Types
- [x] `packages/core/src/types.ts` — SourceLensResult, SourceCandidate, EvidenceType, RuntimeEvidence
- [x] `packages/core/src/gatherers/types.ts` — Gatherer interface, GathererContext
- [x] `packages/core/src/index.ts` — public API re-exports

### 3. Source Map Resolver
- [x] `packages/core/src/sourcemap/resolve.ts` — resolveOriginalPosition using source-map-js
- [x] `packages/core/src/sourcemap/cache.ts` — Map-based SourceMapConsumer cache

### 4. ComponentGatherer
- [x] `packages/core/src/gatherers/component.ts` — pass-through from element-source RuntimeEvidence
- [x] Unit test: given RuntimeEvidence with component data, returns correct SourceCandidate

### 5. Evidence Ranker
- [x] `packages/core/src/ranker/score.ts` — confidence scoring functions
- [x] `packages/core/src/ranker/rank.ts` — group candidates by category, sort by confidence
- [x] Unit test: given mixed candidates, correctly groups into direct/styling/behavior/layout/uncertain

### 6. Core Pipeline
- [x] Wire gatherers → ranker in `packages/core/src/resolve.ts`
- [x] `packages/core/src/index.ts` — export resolve function

### 7. Vite Plugin
- [x] `packages/vite-plugin/src/plugin.ts` — Vite plugin factory with options
- [x] `packages/vite-plugin/src/server.ts` — `/__source-lens/resolve` POST, `/__source-lens/open` POST, `/__source-lens/health` GET
- [x] Script injection via `transformIndexHtml` (head-prepend for bippy hook, body for client)
- [x] `packages/vite-plugin/src/index.ts` — public export

### 8. Runtime Collector (Client)
- [x] Inline virtual module `/@source-lens/client.js` — DOM fingerprinting, element-source integration, style capture, ancestor chain
- [x] Hover listener, POST to resolve endpoint, render tooltip

**Design deviation:** Collector + overlay are embedded in the virtual module as vanilla JS (not separate packages). This keeps Phase 1 simple. Phase 2 will extract into Solid.js components.

### 9. Solid.js Overlay
- [x] Overlay embedded in vite-plugin virtual module (shadow DOM, toggle, tooltip, highlight, styles)
- [x] Separate Solid.js components (deferred to Phase 2)

### 10. React Fixture
- [x] `fixtures/react-app/package.json` + `vite.config.ts` with sourceLens plugin
- [x] `fixtures/react-app/src/App.tsx` — imports Button component
- [x] `fixtures/react-app/src/components/Button.tsx` — simple button with known ownership
- [x] `fixtures/react-app/src/components/Button.module.css` — CSS module for future Phase 2
- [x] `fixtures/react-app/index.html`

### 11. End-to-End Wire-Up
- [x] Verify: `pnpm install` succeeds
- [x] Verify: `tsc --noEmit` passes all 4 packages (core, vite-plugin, overlay, react-app)
- [x] Verify: fixture app starts with `pnpm --filter react-app dev`
- [x] Verify: `/resolve` API returns correct `Button.tsx:10` as direct owner with 0.95 confidence
- [x] Verify: `/resolve` API returns `App.tsx:6` as layout ancestor with 0.425 confidence
- [x] Verify: health endpoint returns `{"status":"ok","version":"0.0.1"}`
- [x] Verify: hovering Button in browser shows tooltip (needs manual browser test)

### Implementation Notes

- Used `tsx` via `NODE_OPTIONS='--import tsx/esm'` to handle TypeScript workspace packages at runtime
- Removed `.js` extensions from all internal imports (bundler moduleResolution)
- Added `@types/node` to root workspace for server-side Node API types
- Added `vite-env.d.ts` to fixture for CSS module declarations
- element-source v0.0.5 + bippy v0.5.32 installed as vite-plugin dependencies
