# Spec: Proxy Injection

**Capability:** Reverse proxy that injects Source Lens into any localhost app
**Related:** `cli-entry` (used by), `port-discovery` (independent)

## ADDED Requirements

### Requirement: HTML response injection
The proxy MUST intercept HTML responses and inject Source Lens client script tags.

#### Scenario: Standard HTML page
**Given** the target server responds with a full HTML page
**When** the proxy forwards the response
**Then** the response includes script tags for bippy hook in head and Source Lens client before body close
**And** the original HTML content is preserved unchanged

#### Scenario: Non-HTML response passthrough
**Given** the target server responds with JSON
**When** the proxy forwards the response
**Then** the response is passed through unchanged with no injection

### Requirement: API endpoint serving
The proxy MUST serve Source Lens API endpoints locally, not forwarded to the target.

#### Scenario: Health check
**Given** the proxy is running
**When** a request hits /__source-lens/health
**Then** the proxy responds with status ok directly without forwarding

#### Scenario: Resolve endpoint
**Given** the proxy has cached source maps from the target
**When** the client POSTs RuntimeEvidence to /__source-lens/resolve
**Then** the proxy runs the core resolution pipeline and returns a SourceLensResult

### Requirement: Transparent proxying
Non-HTML non-API requests MUST be proxied transparently with headers cookies and status codes preserved.

#### Scenario: API call passthrough
**Given** the proxied page makes a fetch to /api/data
**When** the proxy receives the request
**Then** it forwards to the target with original headers and returns the response unchanged

#### Scenario: Static asset passthrough
**Given** the page requests /assets/image.png
**When** the proxy receives the request
**Then** the image is served from the target unchanged

### Requirement: WebSocket upgrade support
The proxy MUST handle WebSocket upgrade requests for HMR and real-time features.

#### Scenario: SvelteKit HMR
**Given** the target is a SvelteKit dev server with HMR
**When** the browser opens a WebSocket connection through the proxy
**Then** the WebSocket is upgraded and proxied to the target and HMR works normally

### Requirement: Source map fetching and caching
The proxy MUST fetch source maps referenced in JS responses and cache them for resolution.

#### Scenario: JS file with source map
**Given** the target serves app.js with a sourceMappingURL comment
**When** the proxy sees this response for the first time
**Then** it fetches the map file from the target and caches the parsed SourceMapConsumer

#### Scenario: No source map available
**Given** the target serves a JS file without a sourceMappingURL
**When** the proxy processes the response
**Then** no fetch is attempted and resolve returns results without source-map evidence

### Requirement: CSP header handling
The proxy MUST modify Content-Security-Policy headers to allow injected scripts.

#### Scenario: Strict CSP on target
**Given** the target sends a strict Content-Security-Policy
**When** the proxy forwards the HTML response
**Then** the CSP header is modified to allow Source Lens inline scripts while preserving other policies
