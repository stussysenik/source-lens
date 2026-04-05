import type { Category, SourceCandidate, SourceLensResult, RuntimeEvidence } from '../types'
import { scoreCandidate } from './score'

/**
 * Classify a scored candidate into a result category.
 * Direct = high confidence evidence that this file defines the element.
 * Uncertain = low confidence, might be relevant but we're not sure.
 * Otherwise, classify by evidence type.
 */
function classify(candidate: SourceCandidate): Category {
  if (candidate.confidence < 0.3) return 'uncertain'
  if (candidate.confidence >= 0.7 && candidate.evidenceType === 'framework-component') return 'direct'

  switch (candidate.evidenceType) {
    case 'framework-component':
    case 'source-map':
      return 'direct'
    case 'css-selector-match':
    case 'css-module':
    case 'tailwind-utility':
    case 'inline-style':
    case 'inherited-style':
      return 'styling'
    case 'event-handler':
      return 'behavior'
    case 'parent-component':
      return 'layout'
    case 'repo-index':
      return 'uncertain'
    default:
      return 'uncertain'
  }
}

/**
 * Boost confidence when multiple evidence types point to the same file.
 * Two independent signals confirming the same file is stronger than one.
 */
function boostMultiEvidence(candidates: SourceCandidate[]): SourceCandidate[] {
  const byFile = new Map<string, SourceCandidate[]>()
  for (const c of candidates) {
    const existing = byFile.get(c.filePath)
    if (existing) {
      existing.push(c)
    } else {
      byFile.set(c.filePath, [c])
    }
  }

  return candidates.map(c => {
    const group = byFile.get(c.filePath)!
    if (group.length > 1) {
      // Small boost for multi-evidence (capped at 1.0)
      const boost = Math.min(0.05 * (group.length - 1), 0.10)
      return { ...c, confidence: Math.min(c.confidence + boost, 1.0) }
    }
    return c
  })
}

/**
 * Rank all candidates: score, boost, classify, group, sort.
 */
export function rank(
  candidates: SourceCandidate[],
  evidence: RuntimeEvidence
): Pick<SourceLensResult, 'direct' | 'styling' | 'behavior' | 'layout' | 'uncertain'> {
  // 1. Score each candidate
  const scored = candidates.map(c => ({
    ...c,
    confidence: scoreCandidate(c),
  }))

  // 2. Boost multi-evidence files
  const boosted = boostMultiEvidence(scored)

  // 3. Classify into categories
  const classified = boosted.map(c => ({
    ...c,
    category: classify(c),
  }))

  // 4. Group by category
  const groups: Record<Category, SourceCandidate[]> = {
    direct: [],
    styling: [],
    behavior: [],
    layout: [],
    uncertain: [],
  }

  for (const c of classified) {
    groups[c.category].push(c)
  }

  // 5. Sort each group by confidence descending
  for (const group of Object.values(groups)) {
    group.sort((a, b) => b.confidence - a.confidence)
  }

  return groups
}
