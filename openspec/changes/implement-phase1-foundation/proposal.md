# Proposal: Implement Phase 1 Foundation (MVP Vertical Slice)

**Change ID:** `implement-phase1-foundation`
**Status:** Applied
**Date:** 2026-04-04
**Design Spec Ref:** `docs/superpowers/specs/2026-04-04-source-lens-design.md` — Section 18, Phase 1

---

## Problem Statement

Source Lens has a comprehensive design spec but zero implementation. The project directory contains only documentation files (VISION.md, TECHSTACK.md, README.md, design spec). No monorepo structure, no packages, no source files, no dependencies.

To validate the architecture and get a working vertical slice, we need the foundation: monorepo scaffolding, core types, the Vite plugin surface, a runtime collector, the component gatherer, a minimal evidence ranker, and a Solid.js overlay — all wired end-to-end so that hovering a React element shows its component file in a tooltip.

## Proposed Change

Implement the Phase 1 Foundation as defined in the design spec:

1. **Monorepo scaffolding** — pnpm workspace with `packages/core`, `packages/vite-plugin`, `packages/overlay`
2. **Core types** — `SourceLensResult`, `SourceCandidate`, `RuntimeEvidence`, `Gatherer` interface, `GathererContext`
3. **Vite plugin** — Script injection via `transformIndexHtml`, `/resolve` API endpoint, virtual module serving
4. **Runtime collector** — DOM fingerprinting, element-source integration, computed style capture, event listener enumeration, ancestor chain walking
5. **ComponentGatherer** — Pass-through from element-source results (highest confidence signal)
6. **Minimal evidence ranker** — Score candidates, group by category, sort by confidence
7. **Solid.js overlay** — Floating toggle button + hover tooltip (no panel yet)
8. **React fixture** — Minimal Vite+React app with known element ownership for E2E validation
9. **End-to-end wire-up** — Hover React button in fixture, see component file in tooltip

## Affected Files

All new files — nothing exists yet:

- `pnpm-workspace.yaml`, `package.json` (root)
- `packages/core/` — types, gatherers, ranker, sourcemap resolver
- `packages/vite-plugin/` — plugin entry, server middleware, client injection
- `packages/overlay/` — Solid.js toggle, tooltip, app shell
- `fixtures/react-app/` — minimal React fixture
- `tsconfig.json` (root + per-package)

## Acceptance Criteria

| # | Criterion | Verification |
|---|-----------|-------------|
| 1 | pnpm monorepo builds with `pnpm install` | CI: `pnpm install` exits 0 |
| 2 | `pnpm typecheck` passes across all packages | CI: `pnpm --filter ./packages/* exec tsc --noEmit` |
| 3 | Core types match the design spec output schema | Manual review against spec Section 5 |
| 4 | Vite plugin injects client script into HTML | Unit test: transformIndexHtml returns correct tags |
| 5 | Runtime collector captures DOM fingerprint + element-source data | Integration test in fixture |
| 6 | ComponentGatherer returns correct component file for React element | Unit test with mock evidence |
| 7 | Evidence ranker groups and sorts candidates correctly | Unit test |
| 8 | Overlay toggle activates/deactivates inspect mode | Manual test in fixture |
| 9 | Hovering React element shows component file in tooltip | E2E: hover button → tooltip shows `Button.tsx` |

## Risks

- **element-source API surface** — We're depending on its public API matching what DeepWiki documents. May need to adapt if the actual exports differ.
- **bippy import order** — Must load before React. The `head-prepend` injection strategy needs to work with Vite's module loading order.
- **Solid.js shadow DOM** — Rendering Solid in a shadow DOM root is non-standard. May need testing to confirm reactivity works.
