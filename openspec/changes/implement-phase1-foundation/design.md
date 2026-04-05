# Design: Phase 1 Foundation

**Change ID:** `implement-phase1-foundation`

## Architecture Diagram

```mermaid
mindmap
  root((Phase 1 Foundation))
    Monorepo
      pnpm-workspace.yaml
      Root package.json
      Root tsconfig.json
    packages/core
      types.ts — SourceLensResult, SourceCandidate, RuntimeEvidence
      gatherers/types.ts — Gatherer interface, GathererContext
      gatherers/component.ts — ComponentGatherer
      ranker/score.ts — confidence scoring
      ranker/rank.ts — grouping + sorting
      sourcemap/resolve.ts — source map position lookup
      sourcemap/cache.ts — LRU cache
      index.ts — public API
    packages/vite-plugin
      plugin.ts — Vite plugin factory
      server.ts — API middleware
      inject.ts — client script injection
      client.ts — runtime collector (browser-side)
    packages/overlay
      App.tsx — Solid.js root
      Toggle.tsx — floating button
      Tooltip.tsx — hover tooltip
      store.ts — reactive state
      styles.css — scoped styles
    fixtures/react-app
      vite.config.ts
      src/App.tsx
      src/components/Button.tsx
      src/components/Button.module.css
```

## Key Decisions

### 1. Package boundaries

The three packages have strict dependency directions:

```
overlay → (standalone, bundled into vite-plugin at build time)
vite-plugin → core (server-side resolution)
core → (standalone, no Vite dependency)
```

`core` must never import from `vite` — it receives a `GathererContext` interface that the vite-plugin implements.

### 2. Client/server split

The runtime collector runs in the browser. It POSTs `RuntimeEvidence` to the Vite plugin's server middleware. The server runs gatherers and returns `SourceLensResult`. This keeps heavy source-map parsing server-side.

### 3. Virtual modules for client injection

The Vite plugin serves client code via virtual modules (`/@source-lens/client.js`, `/@source-lens/hook.js`). This avoids filesystem paths leaking into the browser and lets us control load order.

### 4. Overlay isolation

The Solid.js overlay renders in a shadow DOM to prevent CSS leakage. It uses a custom element `<source-lens-root>` as the host.

### 5. Minimal first

Phase 1 only implements:
- ComponentGatherer (no StyleGatherer, BehaviorGatherer, etc.)
- Hover tooltip (no locked panel)
- React fixture only (no Svelte/Vue)
- Basic scoring (no multi-evidence boosting)

This keeps the vertical slice narrow enough to validate the architecture without drowning in scope.
