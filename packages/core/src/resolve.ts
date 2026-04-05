import type { RuntimeEvidence, SourceLensResult, TargetInfo } from './types'
import type { Gatherer, GathererContext } from './gatherers/types'
import { ComponentGatherer } from './gatherers/component'
import { rank } from './ranker/rank'

/**
 * Built-in gatherers. Phase 1 only has ComponentGatherer.
 * Phase 2 adds StyleGatherer, BehaviorGatherer, etc.
 */
const defaultGatherers: Gatherer[] = [
  new ComponentGatherer(),
]

/**
 * Build the target info from runtime evidence.
 */
function buildTarget(evidence: RuntimeEvidence): TargetInfo {
  return {
    tag: evidence.tag,
    id: evidence.id,
    classes: evidence.classes,
    role: evidence.role,
    accessibleName: evidence.accessibleName,
    textSnippet: evidence.textSnippet,
    domPath: evidence.domPath,
    boundingBox: evidence.boundingBox,
  }
}

/**
 * Main resolution pipeline: RuntimeEvidence → Gatherers → Ranker → SourceLensResult.
 *
 * Runs all gatherers in parallel, then scores and groups results.
 */
export async function resolve(
  evidence: RuntimeEvidence,
  context: GathererContext,
  gatherers: Gatherer[] = defaultGatherers
): Promise<SourceLensResult> {
  const start = performance.now()

  // Run all gatherers in parallel
  const candidateArrays = await Promise.all(
    gatherers.map(g => g.gather(evidence, context))
  )

  const allCandidates = candidateArrays.flat()
  const groups = rank(allCandidates, evidence)

  const latencyMs = Math.round(performance.now() - start)

  return {
    target: buildTarget(evidence),
    ...groups,
    meta: {
      framework: evidence.detectedFramework,
      resolvedAt: Date.now(),
      latencyMs,
    },
  }
}
