/**
 * Source Lens HTTP reverse proxy.
 *
 * Sits between the browser and a target dev server (e.g. localhost:3000).
 * Intercepts HTML responses to inject the Source Lens client runtime,
 * handles /__source-lens/* API endpoints locally, and passes everything
 * else through unchanged — including WebSocket upgrades for HMR.
 *
 * Architecture:
 *   Browser -> source-lens proxy (localhost:9876) -> target app (localhost:3000)
 *                       |
 *                       +-- Intercepts HTML -> injects <script> tags
 *                       +-- Serves /__source-lens/* API endpoints
 *                       +-- Serves vendor files (element-source)
 *                       +-- Passes all other requests through unchanged
 *                       +-- Upgrades WebSocket connections for HMR
 */

import http from 'node:http'
import httpProxy from 'http-proxy'
import { injectIntoHTML, isHTMLResponse } from './inject'
import { SourceMapCache } from './sourcemap'
import { handleAPI } from './api'
import { handleVendor } from './vendor'
import type { APIOptions } from './api'
import type { InjectOptions } from './inject'

export interface ProxyOptions {
  /** Target dev server URL (e.g. "http://localhost:3000") */
  target: string
  /** Port for the proxy server (default: 9876) */
  port?: number
  /** Editor for open-in-editor (default: "zed") */
  editor?: string
  /** Keyboard shortcut (default: "ctrl+shift+l") */
  shortcut?: string
  /** Show floating toggle button (default: true) */
  floatingToggle?: boolean
  /** Frameworks to detect (default: ["react", "svelte", "vue"]) */
  frameworks?: string[]
  /** Max ancestor depth for layout evidence (default: 10) */
  maxAncestorDepth?: number
  /** Project root directory (default: process.cwd()) */
  root?: string
}

export interface ProxyServer {
  /** The underlying Node HTTP server */
  server: http.Server
  /** The port the proxy is listening on */
  port: number
  /** The full URL of the proxy (e.g. "http://localhost:9876") */
  url: string
  /** Gracefully shut down the proxy server */
  close: () => Promise<void>
}

/**
 * Create and start a Source Lens reverse proxy.
 *
 * The proxy intercepts HTML responses from the target to inject the
 * Source Lens client, handles API endpoints, serves vendor files,
 * and passes everything else (including WebSocket upgrades) through.
 *
 * @example
 * ```ts
 * const proxy = await createSourceLensProxy({
 *   target: 'http://localhost:3000',
 *   port: 9876,
 *   editor: 'vscode',
 * })
 * console.log(`Source Lens proxy: ${proxy.url}`)
 * ```
 */
export async function createSourceLensProxy(options: ProxyOptions): Promise<ProxyServer> {
  const {
    target,
    port = 9876,
    editor = 'zed',
    shortcut = 'ctrl+shift+l',
    floatingToggle = true,
    frameworks = ['react', 'svelte', 'vue'],
    maxAncestorDepth = 10,
    root = process.cwd(),
  } = options

  const sourceMapCache = new SourceMapCache(target)

  const proxy = httpProxy.createProxyServer({
    target,
    ws: true,           // WebSocket support for HMR passthrough
    changeOrigin: true,  // Rewrite Host header to match target
    selfHandleResponse: true, // We intercept responses for HTML injection
  })

  /** Options passed to the HTML injector */
  const injectOptions: InjectOptions = {
    editor,
    shortcut,
    floatingToggle,
    maxAncestorDepth,
    frameworks,
  }

  /** Options passed to API endpoint handlers */
  const apiOptions: APIOptions = {
    editor,
    root,
    frameworks,
    maxAncestorDepth,
    sourceMapCache,
  }

  // --- Intercept proxy responses ---
  // HTML responses get Source Lens scripts injected.
  // All other responses pass through unchanged.
  proxy.on('proxyRes', (proxyRes, _req, res) => {
    const contentType = proxyRes.headers['content-type']

    // Clone headers, stripping ones we need to modify
    const headers = { ...proxyRes.headers }

    // Strip CSP headers that would block our injected scripts
    delete headers['content-security-policy']
    delete headers['content-security-policy-report-only']

    // Remove content-length since we may modify the body size
    delete headers['content-length']

    if (isHTMLResponse(contentType)) {
      // Buffer HTML response for injection
      const chunks: Buffer[] = []
      proxyRes.on('data', (chunk: Buffer) => chunks.push(chunk))
      proxyRes.on('end', () => {
        const body = Buffer.concat(chunks).toString('utf-8')
        const modified = injectIntoHTML(body, injectOptions)

        res.writeHead(proxyRes.statusCode || 200, headers)
        res.end(modified)
      })
    } else {
      // Stream non-HTML responses through unchanged
      res.writeHead(proxyRes.statusCode || 200, headers)
      proxyRes.pipe(res)
    }
  })

  // --- Error handling ---
  proxy.on('error', (err, _req, res) => {
    console.error('[source-lens] proxy error:', err.message)
    if (res instanceof http.ServerResponse && !res.headersSent) {
      res.writeHead(502, { 'Content-Type': 'application/json' })
      res.end(JSON.stringify({ error: 'Proxy error: ' + err.message }))
    }
  })

  // --- HTTP server ---
  const server = http.createServer((req, res) => {
    // 1. Source Lens vendor files (client.js, element-source.js)
    if (handleVendor(req, res)) return

    // 2. Source Lens API endpoints (health, resolve, open, save)
    if (handleAPI(req, res, apiOptions)) return

    // 3. Everything else -> proxy to target
    // Strip conditional request headers so the target always returns a full
    // HTML response (200) instead of 304. Without this, the browser uses its
    // cached HTML which may have stale or missing Source Lens injection.
    const accept = req.headers['accept'] || ''
    if (accept.includes('text/html')) {
      delete req.headers['if-none-match']
      delete req.headers['if-modified-since']
    }
    proxy.web(req, res)
  })

  // --- WebSocket upgrade for HMR passthrough ---
  // Dev servers (Vite, webpack, etc.) use WebSocket for Hot Module Replacement.
  // We forward these upgrade requests so HMR keeps working through the proxy.
  server.on('upgrade', (req, socket, head) => {
    proxy.ws(req, socket, head)
  })

  // --- Start listening ---
  return new Promise((resolve, reject) => {
    server.on('error', reject)
    server.listen(port, () => {
      const url = `http://localhost:${port}`
      resolve({
        server,
        port,
        url,
        close: () =>
          new Promise<void>((res) => {
            proxy.close()
            server.close(() => res())
          }),
      })
    })
  })
}
