/**
 * Vendor file serving for proxy mode.
 *
 * In Vite plugin mode, dependencies like element-source are resolved via
 * Vite's module system. In proxy mode, we need to serve them ourselves.
 * This module resolves vendor packages from node_modules and serves them
 * at /__source-lens/vendor/* endpoints.
 *
 * Served files:
 *   /__source-lens/vendor/element-source.js — component detection library
 *   /__source-lens/client.js — the Source Lens client runtime (IIFE)
 */

import type { IncomingMessage, ServerResponse } from 'node:http'
import { createRequire } from 'node:module'
import fs from 'node:fs'
import { getClientScript } from './client-script'

const require = createRequire(import.meta.url)

/** Cache vendor file contents in memory to avoid repeated disk reads. */
const vendorCache = new Map<string, string>()

/**
 * Try to handle a request for vendor files or the client script.
 *
 * Returns true if the request was handled, false if it should be proxied.
 */
export function handleVendor(
  req: IncomingMessage,
  res: ServerResponse,
): boolean {
  const url = req.url

  // --- Client runtime script ---
  if (url === '/__source-lens/client.js') {
    const script = getClientScript()
    res.writeHead(200, {
      'Content-Type': 'application/javascript',
      'Cache-Control': 'no-cache',
    })
    res.end(script)
    return true
  }

  // --- Vendor: element-source ---
  if (url === '/__source-lens/vendor/element-source.js') {
    try {
      if (!vendorCache.has('element-source')) {
        // Resolve element-source's main entry from this package's node_modules.
        // element-source exports an ES module, so we serve the file as-is.
        const entryPath = require.resolve('element-source')
        const content = fs.readFileSync(entryPath, 'utf-8')
        vendorCache.set('element-source', content)
      }
      res.writeHead(200, {
        'Content-Type': 'application/javascript',
        'Cache-Control': 'public, max-age=3600',
      })
      res.end(vendorCache.get('element-source'))
    } catch (err) {
      // element-source not installed — serve a no-op stub so the client
      // doesn't break. Component detection just won't work.
      console.warn('[source-lens] element-source not found, serving stub')
      res.writeHead(200, { 'Content-Type': 'application/javascript' })
      res.end('export function resolveElementInfo() { return Promise.resolve(null); }')
    }
    return true
  }

  return false
}
