# Tasks: enable-universal-localhost

## Universal Localhost Inspection — Ordered Work Items

### 1. Extract client runtime from vite-plugin
- [ ] Move client JS from `plugin.ts` string template → `packages/core/src/client/runtime.ts`
- [ ] Export as `getClientScript(options)` returning the full client JS string
- [ ] Update `packages/vite-plugin/src/plugin.ts` to import from core
- [ ] Verify: fixture app still works with extracted client
- [ ] Verify: `pnpm typecheck` passes

### 2. Create packages/proxy
- [ ] `packages/proxy/package.json` — `@source-lens/proxy`, depends on `@source-lens/core`, `http-proxy`
- [ ] `packages/proxy/src/proxy.ts` — create HTTP proxy server with `http-proxy`
- [ ] `packages/proxy/src/inject.ts` — intercept HTML responses, inject Source Lens script tags
- [ ] `packages/proxy/src/sourcemap.ts` — intercept JS responses, extract sourceMappingURL, fetch and cache .map files
- [ ] `packages/proxy/src/api.ts` — mount `/__source-lens/*` endpoints (reuse patterns from vite-plugin server.ts)
- [ ] `packages/proxy/src/index.ts` — export `createSourceLensProxy(options)` factory
- [ ] Handle WebSocket upgrade for HMR passthrough
- [ ] Handle CSP header stripping/rewriting
- [ ] Handle cookie and header forwarding
- [ ] Verify: proxy starts, forwards requests to target, injects script into HTML

### 3. Create packages/cli
- [ ] `packages/cli/package.json` — `@source-lens/cli`, bin field, depends on `@source-lens/proxy`
- [ ] `packages/cli/src/bin.ts` — argument parsing (target URL, --discover, --port, --editor, --open)
- [ ] `packages/cli/src/discover.ts` — scan common ports (3000, 3001, 4173, 5173, 5174, 8080, 8888)
- [ ] Portless integration: read portless registry to resolve named hosts
- [ ] `packages/cli/src/index.ts` — programmatic API
- [ ] Auto-open browser after proxy starts
- [ ] Pretty terminal output: proxy URL, target URL, keyboard shortcuts
- [ ] Graceful shutdown (Ctrl+C cleans up proxy)
- [ ] Verify: `npx source-lens http://localhost:3000` starts proxy and shows overlay

### 4. Source map resolution in proxy mode
- [ ] Extend `packages/core/src/sourcemap/resolve.ts` with `resolveFromFetchedMap()` variant
- [ ] Proxy fetches `.map` files on first JS request, caches consumers
- [ ] Wire source map cache into proxy's `/__source-lens/resolve` endpoint
- [ ] Verify: tooltip shows original file paths (not bundled paths) when source maps available
- [ ] Verify: graceful degradation when source maps unavailable (no crash, just less evidence)

### 5. End-to-end validation with portfolio-forever
- [ ] Start portfolio-forever dev server (`bun run dev` → portless assigns port)
- [ ] Run `npx source-lens http://portfolio.localhost:<port>`
- [ ] Verify: proxy loads portfolio with Source Lens overlay
- [ ] Verify: hovering Svelte components shows component file in tooltip
- [ ] Verify: clicking file opens in Zed
- [ ] Verify: all portfolio features work through proxy (Sanity, Convex, HMR, WebSockets)

### 6. Tests
- [ ] Unit test: HTML injection (various HTML structures, with/without existing scripts)
- [ ] Unit test: source map URL extraction from JS responses
- [ ] Unit test: port discovery (mock network responses)
- [ ] Integration test: proxy end-to-end with a simple HTTP server
- [ ] Verify: `pnpm test` passes with new tests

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
