# Design: Enable Universal Localhost Inspection

**Change ID:** `enable-universal-localhost`

## Architecture Diagram

```mermaid
flowchart LR
    subgraph User["Developer"]
        CLI["npx source-lens<br/>http://localhost:1355"]
    end

    subgraph Proxy["Source Lens Proxy :9876"]
        direction TB
        HP[HTTP Proxy] --> INJ[HTML Injector]
        HP --> SM[Source Map Fetcher]
        HP --> API["/__source-lens/* API"]
        INJ --> |"adds script tags"| OUT[Proxied Response]
        SM --> |"fetches .map files"| SMC[Source Map Cache]
        SMC --> API
    end

    subgraph Target["Target App :1355"]
        APP[Dev Server]
        MAPS[Source Maps]
    end

    subgraph Browser["Browser"]
        PAGE[Proxied Page] --> SLC[Source Lens Client]
        SLC --> |"POST /resolve"| API
        SLC --> |"hover events"| OV[Overlay UI]
    end

    CLI --> |"starts"| Proxy
    CLI --> |"opens"| Browser
    HP --> |"proxies to"| Target
    SM --> |"fetches"| MAPS
```

## Key Decisions

### 1. Reverse proxy over browser extension or bookmarklet

**Chosen: Reverse proxy** — intercepts HTTP traffic, injects script into HTML responses, serves API endpoints alongside. Works on any framework, any port, zero changes to target app.

**Rejected alternatives:**
- **Browser extension** — Filesystem access limitations prevent source map resolution and editor integration. Chrome Manifest V3 restrictions. User explicitly deferred this to roadmap Phase 4.
- **Bookmarklet** — Can inject client script but can't serve API endpoints. No server-side source map resolution. Cross-origin fetch limitations.
- **CDP injection** — Chrome DevTools Protocol could inject scripts, but adds Chrome-specific dependency and complexity. Can't serve API endpoints through CDP.

### 2. Shared client runtime extracted from vite-plugin

The current client runtime (~700 lines) is embedded as a string template in `packages/vite-plugin/src/plugin.ts`. For proxy mode, we need the same client code.

**Approach:** Extract the client runtime into `packages/core/src/client/` as a standalone module that both `vite-plugin` (via virtual module) and `proxy` (via injection) can use. The extracted module is framework-agnostic — it uses `element-source` for component detection and vanilla DOM APIs for everything else.

### 3. Source map resolution in proxy mode

In Vite plugin mode, source maps are resolved server-side via Vite's module graph. In proxy mode, we don't have the module graph.

**Approach:**
1. Proxy intercepts JS responses and checks for `//# sourceMappingURL=` comments
2. Fetches referenced `.map` files from the target server
3. Caches `SourceMapConsumer` instances (reuses existing `packages/core/src/sourcemap/cache.ts`)
4. The `/__source-lens/resolve` endpoint uses cached source maps for resolution

**Degradation:** If source maps aren't available (production build, disabled), the resolver falls back to client-only evidence (component detection, computed styles, event listeners). Confidence scores reflect this — `source-map` evidence type is simply absent.

### 4. Port discovery strategy

Three tiers, simplest first:

```
Tier 1: Explicit URL (default)
  npx source-lens http://localhost:3000
  npx source-lens http://portfolio.localhost:1355

Tier 2: Common port scan
  npx source-lens --discover
  → Scans: 3000, 3001, 4173, 5173, 5174, 8080, 8888
  → Shows interactive list of responding servers
  → User picks one

Tier 3: Portless integration (if available)
  npx source-lens --discover
  → Also checks portless registry file (~/.portless or similar)
  → Resolves named hosts (portfolio.localhost → port 1355)
```

Tier 1 covers 90% of use cases. Tier 2 is a nice convenience. Tier 3 is specific to the user's setup.

### 5. Proxy server: minimal Node http + http-proxy

No Express, no Koa. The proxy is simple enough for raw Node `http.createServer` + the `http-proxy` library:

```
Incoming request
  │
  ├── Path starts with /__source-lens/ → handle locally (API)
  │
  └── Everything else → proxy to target
      │
      ├── Response Content-Type: text/html
      │   └── Buffer response, inject <script> tags before </body>
      │
      └── Response Content-Type: anything else
          └── Stream through unchanged
```

`http-proxy` handles WebSocket upgrades (needed for HMR), cookie forwarding, and header passthrough.

### 6. CSP header handling

Some dev servers set `Content-Security-Policy` headers. The proxy strips or rewrites CSP to allow the injected Source Lens script. Specifically:
- Remove `script-src` restrictions that would block inline scripts
- Or add a nonce to both the CSP header and the injected script tags

Since this is a local dev tool, relaxing CSP is acceptable.

## Package Structure

```
packages/cli/
├── package.json          # @source-lens/cli, bin: { "source-lens": "./dist/bin.js" }
├── src/
│   ├── bin.ts            # CLI entry point, argument parsing
│   ├── discover.ts       # Port scanning + portless integration
│   └── index.ts          # Public API (programmatic usage)
└── tsconfig.json

packages/proxy/
├── package.json          # @source-lens/proxy
├── src/
│   ├── proxy.ts          # HTTP proxy server creation
│   ├── inject.ts         # HTML response interception + script injection
│   ├── sourcemap.ts      # Fetch and cache source maps from target
│   ├── api.ts            # /__source-lens/* endpoint handlers (reuses core)
│   └── index.ts          # Public API
└── tsconfig.json
```

## Dependency Direction

```
cli → proxy → core
         ↓
    http-proxy (npm)

vite-plugin → core (unchanged)

overlay → (standalone, Phase 2)
```

`core` remains the shared engine — both `vite-plugin` and `proxy` use its types, gatherers, ranker, and source map resolution.
