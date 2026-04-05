# Proposal: Enable Universal Localhost Inspection

**Change ID:** `enable-universal-localhost`
**Status:** Proposed
**Date:** 2026-04-05
**Depends on:** `ship-repo-infrastructure` (proposed), `implement-phase1-foundation` (applied)
**Design Spec Ref:** `docs/superpowers/specs/2026-04-04-source-lens-design.md` — expands beyond Vite-only surface

---

## Problem Statement

Source Lens currently only works as a Vite plugin — it must be added to a project's `vite.config.ts` to function. This means:

1. **Only Vite apps** — Can't inspect Next.js (Webpack/Turbopack), Nuxt, Astro, or any non-Vite dev server
2. **Requires code changes** — Developer must modify their project config to use Source Lens
3. **Dynamic ports** — Tools like `portless` assign dynamic ports (e.g., `portfolio.localhost:1355`), so the target URL isn't known in advance
4. **No "just point at any localhost" workflow** — The user wants to run `source-lens http://localhost:3000` and immediately start inspecting, without touching the target project

The user's portfolio (`portfolio-forever`) is SvelteKit + Vite, but the goal is **any localhost app**. The Vite plugin remains the deep-integration path, but we need a universal entry point.

## Proposed Change

Add a **standalone CLI** (`packages/cli`) and a **reverse proxy with script injection** (`packages/proxy`) that together enable Source Lens on any localhost application:

### Architecture: Two Modes

```
Mode 1: Vite Plugin (existing)              Mode 2: Proxy (new)
┌──────────────────────────┐                ┌──────────────────────────┐
│ App's vite.config.ts     │                │ npx source-lens          │
│ + sourceLens() plugin    │                │ --target localhost:1355  │
│                          │                │                          │
│ Deep integration:        │                │ Lightweight integration: │
│ - Module graph access    │                │ - Script injection       │
│ - Server-side source maps│                │ - Client-side source maps│
│ - Gatherer pipeline      │                │ - element-source only    │
│ - Full evidence chain    │                │ - Component detection    │
└──────────────────────────┘                └──────────────────────────┘
```

### New Packages

1. **`packages/cli`** (`@source-lens/cli`) — CLI entry point
   - `npx source-lens <url>` or `npx source-lens --discover`
   - Parses target URL, starts proxy, opens browser
   - Uses `portless`-style hostname patterns or explicit URLs

2. **`packages/proxy`** (`@source-lens/proxy`) — HTTP reverse proxy
   - Proxies all requests to the target dev server
   - Injects Source Lens client script into HTML responses
   - Serves Source Lens API endpoints (`/__source-lens/*`)
   - Fetches and caches source maps from the target server for resolution
   - Minimal server: Node `http` + `http-proxy` (no Express)

### Data Flow (Proxy Mode)

```
Browser → source-lens proxy (localhost:9876) → target app (localhost:1355)
                    │
                    ├── Intercepts HTML → injects <script> tags
                    ├── Serves /__source-lens/* API endpoints
                    ├── Fetches .map files from target for source map resolution
                    └── Passes all other requests through unchanged
```

### Port Discovery

Three strategies, tried in order:

1. **Explicit URL**: `npx source-lens http://portfolio.localhost:1355`
2. **Port scan**: `npx source-lens --discover` scans common dev ports (3000, 3001, 4173, 5173, 5174, 8080, 8888) + portless registry
3. **Portless integration**: Read portless config/registry to resolve `portfolio.localhost` → actual port

### What Proxy Mode Loses vs Vite Plugin Mode

| Capability | Vite Plugin | Proxy Mode |
|-----------|-------------|------------|
| Component detection (element-source) | Full | Full (client-side) |
| Source map resolution | Server-side via Vite module graph | Client-side fetch of `.map` files |
| CSS provenance (Phase 2) | Deep (stylesheet modules, Tailwind config) | Basic (computed styles, class matching) |
| Behavior provenance (Phase 2) | Deep (module graph tracing) | Basic (event listener enumeration) |
| Module graph access | Yes | No |
| HMR-aware cache invalidation | Yes | No (poll-based) |
| Zero config for target app | No (requires plugin install) | Yes |

**The proxy mode is intentionally lighter.** It prioritizes "works everywhere, zero config" over "maximum evidence depth." Users who want full depth use the Vite plugin.

## Affected Files

New packages:
- `packages/cli/` — CLI entry, argument parsing, process management
- `packages/proxy/` — HTTP proxy, HTML injection, source map fetching

Modified:
- `pnpm-workspace.yaml` — already includes `packages/*`
- `packages/vite-plugin/src/plugin.ts` — extract client script to shared module
- `packages/core/` — may need `resolveFromFetchedSourceMap()` variant

Shared extraction:
- `packages/core/src/client/` — extract client runtime from vite-plugin virtual module into reusable module

## Acceptance Criteria

| # | Criterion | Verification |
|---|-----------|-------------|
| 1 | `npx source-lens http://localhost:3000` starts proxy and opens browser | Manual test with any running localhost app |
| 2 | Proxy serves target app's pages with Source Lens overlay injected | Browse proxied URL, see toggle button |
| 3 | Hovering element shows component info (React/Svelte/Vue) | Hover a component in proxied app, see tooltip |
| 4 | Source map resolution works via fetched .map files | Tooltip shows original file paths, not bundled paths |
| 5 | `--discover` flag scans and lists running localhost servers | Run with flag, see list of detected ports |
| 6 | Editor open action works from proxy mode | Click file in tooltip, opens in Zed |
| 7 | Non-HTML requests pass through unchanged | API calls, images, fonts work normally |
| 8 | Works with portfolio-forever on dynamic port | `npx source-lens http://portfolio.localhost:1355` shows overlay |

## Risks

- **CORS / cookie passthrough** — Proxy must forward cookies and handle CORS headers correctly. Some apps validate `Host` header strictly — proxy needs to preserve or rewrite it.
- **WebSocket proxying** — SvelteKit uses WebSocket for HMR. Proxy must handle `Upgrade` headers. `http-proxy` supports this but needs explicit configuration.
- **Source map availability** — Not all dev servers expose `.map` files. When unavailable, gracefully degrade to client-only evidence.
- **element-source in non-dev builds** — `__reactFiber$`, `__svelte_meta`, etc. only exist in dev mode. Proxy mode only works against dev servers (which is the intended use case).
- **Content-Security-Policy** — Some apps set strict CSP that blocks injected inline scripts. Proxy may need to strip or modify CSP headers.
