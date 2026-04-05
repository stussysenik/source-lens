# Tasks: enable-universal-localhost

## Universal Localhost Inspection — Ordered Work Items

### 1. Extract client runtime from vite-plugin
- [x] Move client JS from `plugin.ts` string template → `packages/core/src/client/runtime.ts`
- [x] Export as `getClientScript(options)` returning the full client JS string
- [x] Update `packages/vite-plugin/src/plugin.ts` to import from core
- [x] Verify: fixture app still works with extracted client
- [x] Verify: `pnpm typecheck` passes

### 2. Create packages/proxy
- [x] `packages/proxy/package.json` — `@source-lens/proxy`, depends on `@source-lens/core`, `http-proxy`
- [x] `packages/proxy/src/proxy.ts` — create HTTP proxy server with `http-proxy`
- [x] `packages/proxy/src/inject.ts` — intercept HTML responses, inject Source Lens script tags
- [x] `packages/proxy/src/sourcemap.ts` — intercept JS responses, extract sourceMappingURL, fetch and cache .map files
- [x] `packages/proxy/src/api.ts` — mount `/__source-lens/*` endpoints (reuse patterns from vite-plugin server.ts)
- [x] `packages/proxy/src/index.ts` — export `createSourceLensProxy(options)` factory
- [x] Handle WebSocket upgrade for HMR passthrough
- [x] Handle CSP header stripping/rewriting
- [x] Handle cookie and header forwarding
- [x] Verify: proxy starts, forwards requests to target, injects script into HTML

### 3. Create packages/cli
- [x] `packages/cli/package.json` — `@source-lens/cli`, bin field, depends on `@source-lens/proxy`
- [x] `packages/cli/src/bin.ts` — argument parsing (target URL, --discover, --port, --editor, --open)
- [x] `packages/cli/src/discover.ts` — scan common ports (3000, 3001, 4173, 5173, 5174, 8080, 8888)
- [x] Portless integration: read portless registry to resolve named hosts
- [x] `packages/cli/src/index.ts` — programmatic API
- [x] Auto-open browser after proxy starts
- [x] Pretty terminal output: proxy URL, target URL, keyboard shortcuts
- [x] Graceful shutdown (Ctrl+C cleans up proxy)
- [x] Verify: `npx source-lens http://localhost:3000` starts proxy and shows overlay

### 4. Source map resolution in proxy mode
- [x] Extend `packages/core/src/sourcemap/resolve.ts` with `resolveFromFetchedMap()` variant
- [x] Proxy fetches `.map` files on first JS request, caches consumers
- [x] Wire source map cache into proxy's `/__source-lens/resolve` endpoint
- [x] Verify: tooltip shows original file paths (not bundled paths) when source maps available
- [x] Verify: graceful degradation when source maps unavailable (no crash, just less evidence)

### 5. End-to-end validation with portfolio-forever
- [x] Start portfolio-forever dev server (`bun run dev` → portless assigns port)
- [x] Run `npx source-lens http://portfolio.localhost:<port>`
- [x] Verify: proxy loads portfolio with Source Lens overlay
- [x] Verify: hovering Svelte components shows component file in tooltip
- [x] Verify: clicking file opens in Zed
- [x] Verify: all portfolio features work through proxy (Sanity, Convex, HMR, WebSockets)

### 6. Tests
- [x] Unit test: HTML injection (various HTML structures, with/without existing scripts)
- [x] Unit test: source map URL extraction from JS responses
- [x] Unit test: port discovery (mock network responses)
- [x] Integration test: proxy end-to-end with a simple HTTP server
- [x] Verify: `pnpm test` passes with new tests

### Dependencies
- Task 1 is independent (can start immediately)
- Tasks 2-3 depend on task 1 (need extracted client runtime)
- Task 4 depends on task 2 (needs proxy infrastructure)
- Tasks 2 and 3 can run in parallel after task 1
- Task 5 depends on tasks 2-4
- Task 6 can run in parallel with tasks 3-5

### Parallelizable with subagents
- Task 1 (client extraction) — independent, small scope
- Task 2 (proxy) + Task 3 (CLI) — can be built in parallel after task 1
- Task 6 (tests) — can start as soon as task 2 is done
