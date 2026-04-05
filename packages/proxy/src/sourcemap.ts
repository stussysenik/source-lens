/**
 * Source map fetching and caching for proxy mode.
 *
 * Unlike the Vite plugin (which reads source maps from Vite's module graph),
 * the proxy must fetch .map files from the target dev server over HTTP.
 * This module handles:
 *
 * 1. Extracting sourceMappingURL comments from JS responses
 * 2. Fetching and caching the actual .map file content
 * 3. Resolving original positions using @source-lens/core's source map resolver
 */

import { resolveOriginalPosition } from '@source-lens/core'

/**
 * Manages fetching and caching source maps from the target dev server.
 *
 * Source maps are cached in memory for the lifetime of the proxy session.
 * This avoids re-fetching on every resolve request, since source maps
 * only change when the target app rebuilds (which triggers an HMR update).
 */
export class SourceMapCache {
  private cache = new Map<string, string>()
  private targetOrigin: string

  constructor(targetOrigin: string) {
    this.targetOrigin = targetOrigin
  }

  /**
   * Extract the sourceMappingURL from a JavaScript response body.
   *
   * Handles both relative and absolute URLs. Relative URLs are resolved
   * against the JS file's own URL on the target server.
   *
   * @param jsSource - The JavaScript source code to scan
   * @param requestUrl - The URL path of the JS file (e.g. "/src/App.tsx")
   * @returns The resolved absolute URL of the source map, or null
   */
  extractSourceMapURL(jsSource: string, requestUrl: string): string | null {
    // Match //# sourceMappingURL=<url> at end of file
    const match = jsSource.match(/\/\/[#@]\s*sourceMappingURL=(.+?)(?:\s|$)/)
    if (!match) return null

    const mapUrl = match[1]

    // Already absolute
    if (mapUrl.startsWith('http://') || mapUrl.startsWith('https://')) {
      return mapUrl
    }

    // Data URIs — inline source maps, no fetching needed
    if (mapUrl.startsWith('data:')) {
      return mapUrl
    }

    // Resolve relative to the JS file's URL on the target server
    const base = new URL(requestUrl, this.targetOrigin)
    return new URL(mapUrl, base).href
  }

  /**
   * Fetch a source map from the target server and cache it.
   * Returns the raw JSON string content, or null on failure.
   */
  async fetchAndCache(mapUrl: string): Promise<string | null> {
    if (this.cache.has(mapUrl)) {
      return this.cache.get(mapUrl)!
    }

    // Handle inline data URI source maps
    if (mapUrl.startsWith('data:')) {
      const commaIdx = mapUrl.indexOf(',')
      if (commaIdx === -1) return null
      const header = mapUrl.slice(0, commaIdx)
      const data = mapUrl.slice(commaIdx + 1)
      const content = header.includes('base64')
        ? Buffer.from(data, 'base64').toString('utf-8')
        : decodeURIComponent(data)
      this.cache.set(mapUrl, content)
      return content
    }

    try {
      const res = await fetch(mapUrl)
      if (!res.ok) return null
      const content = await res.text()
      this.cache.set(mapUrl, content)
      return content
    } catch {
      return null
    }
  }

  /**
   * Resolve a generated position back to original source using a cached source map.
   *
   * This is the GathererContext-compatible method that the API handler calls.
   * It fetches the map if needed, then delegates to core's resolveOriginalPosition.
   */
  async resolve(
    mapUrl: string,
    line: number,
    column: number,
  ): Promise<{ file: string; line: number; column: number } | null> {
    const content = await this.fetchAndCache(mapUrl)
    if (!content) return null
    return resolveOriginalPosition(content, line, column, mapUrl)
  }

  /**
   * Clear the entire cache. Useful when the target app rebuilds.
   */
  clear() {
    this.cache.clear()
  }
}
