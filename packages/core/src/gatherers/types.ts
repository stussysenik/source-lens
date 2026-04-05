/**
 * Gatherer interface — Lighthouse-inspired evidence collection.
 *
 * Each gatherer collects evidence from a different source (source maps,
 * module graph, CSS analysis). The engine runs all gatherers in parallel,
 * then the ranker scores and groups the results.
 */

import type { RuntimeEvidence, SourceCandidate } from '../types'

export interface GathererContext {
  // Source map resolution
  resolveOriginalPosition(
    sourceMapUrl: string,
    line: number,
    column: number
  ): Promise<{ file: string; line: number; column: number } | null>

  // File system
  resolveFilePath(specifier: string): string | null

  // Config
  root: string
  frameworks: string[]
  maxAncestorDepth: number
}

export interface Gatherer {
  name: string

  gather(
    evidence: RuntimeEvidence,
    context: GathererContext
  ): Promise<SourceCandidate[]>
}
