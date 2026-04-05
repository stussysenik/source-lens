import type { EvidenceType, SourceCandidate } from '../types'

/**
 * Confidence scoring weights per evidence type.
 * From the design spec Section 3.5 — tuned for trust hierarchy:
 * framework hooks > source maps > CSS modules > selectors > utilities > ancestors > globals > search
 */
export const SCORING_WEIGHTS: Record<EvidenceType, number> = {
  'framework-component': 0.95,
  'source-map': 0.90,
  'css-module': 0.85,
  'event-handler': 0.85,
  'css-selector-match': 0.80,
  'tailwind-utility': 0.75,
  'inline-style': 0.80,
  'parent-component': 0.50,
  'inherited-style': 0.40,
  'repo-index': 0.20,
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max)
}

/**
 * Score a single candidate. Uses base weight from evidence type,
 * then decays by ancestor distance for layout/inherited evidence.
 */
export function scoreCandidate(candidate: SourceCandidate): number {
  let score = SCORING_WEIGHTS[candidate.evidenceType] ?? 0.20

  // Decay by ancestor distance
  if (candidate.ancestorDepth != null && candidate.ancestorDepth > 0) {
    score *= Math.pow(0.85, candidate.ancestorDepth)
  }

  return clamp(score, 0, 1)
}
