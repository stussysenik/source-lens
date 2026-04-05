import { SourceMapConsumer } from 'source-map-js'
import { getCachedConsumer, setCachedConsumer } from './cache'

export interface OriginalPosition {
  file: string
  line: number
  column: number
}

/**
 * Resolve a generated position back to the original source via source map.
 *
 * @param sourceMapContent - Raw JSON string of the source map
 * @param generatedLine - 1-based line in generated file
 * @param generatedColumn - 0-based column in generated file
 * @param cacheKey - Optional cache key (defaults to first 64 chars of content)
 */
export async function resolveOriginalPosition(
  sourceMapContent: string,
  generatedLine: number,
  generatedColumn: number,
  cacheKey?: string
): Promise<OriginalPosition | null> {
  const key = cacheKey ?? sourceMapContent.slice(0, 64)

  let consumer = getCachedConsumer(key)
  if (!consumer) {
    const rawMap = JSON.parse(sourceMapContent)
    consumer = new SourceMapConsumer(rawMap)
    setCachedConsumer(key, consumer)
  }

  const pos = consumer.originalPositionFor({
    line: generatedLine,
    column: generatedColumn,
  })

  if (!pos.source) return null

  return {
    file: pos.source,
    line: pos.line ?? 0,
    column: pos.column ?? 0,
  }
}
