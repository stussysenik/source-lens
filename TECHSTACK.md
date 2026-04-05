# Source Lens — Tech Stack

## Table of Contents

- [Overview](#overview)
- [Core Stack](#core-stack)
- [Architecture Layers](#architecture-layers)
- [Key Dependencies](#key-dependencies)
- [Framework Adapters](#framework-adapters)
- [Build and Dev](#build-and-dev)
- [Testing](#testing)
- [Reference Codebases](#reference-codebases)
- [Design Quality](#design-quality)
- [What We Chose Not To Use](#what-we-chose-not-to-use)

---

## Overview

Pure TypeScript monorepo. Single language, single runtime, single build system. Optimized for developer productivity and long-term maintainability over novelty.

## Core Stack

| Concern | Choice | Rationale |
|---------|--------|-----------|
| Language | TypeScript (strict) | Single runtime, ecosystem access, type safety |
| Package manager | pnpm workspaces | Fast, deterministic, monorepo-native |
| MVP surface | Vite plugin | Zero extra process, native source map + module graph access |
| Overlay UI | Solid.js | Non-interfering (doesn't conflict with inspected React/Svelte/Vue app), tiny (~7KB), fast reactivity |
| Component resolver | element-source (forked) | Already solves DOM-to-component for React, Svelte, Vue, Solid, Preact |
| React internals | bippy (via element-source) | Fiber tree traversal, `_debugSource`, owner stacks |
| Source maps | source-map-js | Pure TS, near-WASM performance, zero native deps |
| Testing | Vitest | Same Vite ecosystem, fast, native ESM |
| Editor integration | Zed (primary) | `open-in-editor` protocol, extensible to VS Code/Cursor |

## Architecture Layers

```
┌─────────────────────────────────────────────┐
│  Overlay UI (Solid.js)                      │ ← Tooltip + Panel
│  - Floating toggle / keyboard shortcut      │
│  - Hover tooltip (fast path)                │
│  - Locked inspect panel (deep path)         │
├─────────────────────────────────────────────┤
│  Evidence Ranker                            │ ← Layer 5
│  - Confidence scoring                       │
│  - Direct vs indirect classification        │
│  - Result grouping and presentation         │
├─────────────────────────────────────────────┤
│  Source Correlation Engine                   │ ← Layers 2-4
│  - Style provenance (CSS, modules, Tailwind)│
│  - Behavior provenance (event handlers)     │
│  - Bundle/source-map correlation            │
├─────────────────────────────────────────────┤
│  Component Resolver (element-source)        │ ← Layer 1
│  - React adapter (bippy/fiber)              │
│  - Svelte adapter (__svelte_meta)           │
│  - Vue adapter (__vueParentComponent)       │
├─────────────────────────────────────────────┤
│  Vite Plugin Surface                        │ ← Entry point
│  - Module graph access                      │
│  - Source map access                        │
│  - HMR integration                          │
│  - Dev server middleware                    │
└─────────────────────────────────────────────┘
```

## Key Dependencies

### Runtime (browser-side)
- `element-source` — multi-framework DOM-to-component resolution
- `bippy` — React fiber internals (transitive via element-source)
- `solid-js` — overlay UI rendering

### Build/Analysis (server-side)
- `source-map-js` — source map parsing and original position lookup
- `vite` (peer) — plugin host, module graph, source maps

### Dev
- `vitest` — unit + integration testing
- `typescript` — type checking
- `@playwright/test` — E2E testing (fixture validation)

## Framework Adapters

| Framework | Resolution Mechanism | Dev Mode Required | Build Plugin Needed |
|-----------|---------------------|-------------------|---------------------|
| React | `_reactFiber$` → fiber tree → `_debugSource` | Yes (for `_debugSource`) | No (babel-plugin-transform-react-jsx-source auto-included) |
| Svelte | `__svelte_meta` on DOM nodes | Yes (`dev: true` compiler option) | No (Svelte compiler injects in dev mode) |
| Vue | `__vueParentComponent` → `type.__file` | Yes (for `__file` injection) | No (`@vitejs/plugin-vue` injects in dev mode) |

All three frameworks inject source metadata automatically in dev mode when using Vite. No extra build plugins needed for MVP.

## Build and Dev

```bash
# Install
pnpm install

# Dev (run fixture app with Source Lens enabled)
pnpm dev

# Test
pnpm test

# Type check
pnpm typecheck

# Build
pnpm build
```

## Testing

| Level | Tool | What |
|-------|------|------|
| Unit | Vitest | Fingerprinting, ranking, source-map resolution |
| Integration | Vitest | Framework adapter resolution |
| E2E | Playwright | Hover fixture element → assert correct evidence card |
| Golden fixtures | Custom harness | Known-ownership pages per framework + style type |

## Reference Codebases

These are not vendored. They're referenced via DeepWiki for architecture patterns and source reading.

| Codebase | DeepWiki | What We Learn |
|----------|----------|---------------|
| element-source | [DeepWiki](https://app.devin.ai/wiki/aidenybai/element-source) | FrameworkResolver interface, resolution pipeline, multi-framework adapter pattern |
| bippy | [DeepWiki](https://app.devin.ai/wiki/aidenybai/bippy) | React fiber traversal, source symbolication, stack parsing |
| react-scan | [DeepWiki](https://app.devin.ai/wiki/aidenybai/react-scan) | Overlay rendering pattern, multi-bundler export strategy |
| react-grab | [DeepWiki](https://app.devin.ai/wiki/aidenybai/react-grab) | Plugin system, Solid.js overlay, MCP integration pattern |
| Lighthouse | [DeepWiki](https://app.devin.ai/wiki/GoogleChrome/lighthouse) | Gatherer/audit separation, evidence-to-scoring pipeline |
| Lighthouse CI | [DeepWiki](https://app.devin.ai/wiki/GoogleChrome/lighthouse-ci) | Assertion/budgeting pattern, CI integration |
| web-vitals | [GitHub fork](https://github.com/stussysenik/web-vitals) | Performance metric collection, attribution model |

## Design Quality

- **Impeccable skill** — installed for AI-assisted UI work to avoid generic AI aesthetics
- Anti-patterns actively avoided: gray text on colored backgrounds, purple-to-blue gradients, cards-in-cards, Inter font defaults
- Overlay UI follows progressive disclosure: minimal tooltip → detailed panel

## What We Chose Not To Use

| Option | Why Not |
|--------|---------|
| Ruby on Rails | Two runtimes for zero benefit. CDP, source maps, and DOM are all JS-native concerns. |
| Go / Zig | Source-map parsing isn't a bottleneck at dev-tool scale. `source-map-js` is near-WASM speed in pure TS. |
| WebGPU | Wrong problem shape — string/tree lookups, not parallel numeric computation. |
| Nix | Over-engineering for a solo TS project. pnpm-lock.yaml provides determinism. Addable later. |
| Chrome extension | Limits filesystem access for repo indexing. Manifest API churn. MVP is Vite plugin. |
| NestJS / AdonisJS | No separate server needed. Vite plugin runs inside the dev server. |
| Git submodules | Painful DX. Reference codebases via DeepWiki instead. |
