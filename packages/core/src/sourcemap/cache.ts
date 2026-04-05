import { SourceMapConsumer } from 'source-map-js'

/**
 * LRU-ish cache for parsed SourceMapConsumer instances.
 * Keyed by source map URL/path. Avoids re-parsing on every hover.
 */

const MAX_ENTRIES = 100

const cache = new Map<string, SourceMapConsumer>()

export function getCachedConsumer(key: string): SourceMapConsumer | undefined {
  return cache.get(key)
}

export function setCachedConsumer(key: string, consumer: SourceMapConsumer): void {
  // Simple eviction: drop oldest when full
  if (cache.size >= MAX_ENTRIES) {
    const oldest = cache.keys().next().value!
    cache.delete(oldest)
  }
  cache.set(key, consumer)
}

export function invalidateCache(key: string): void {
  cache.delete(key)
}

export function clearCache(): void {
  cache.clear()
}
