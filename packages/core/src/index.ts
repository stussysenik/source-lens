export type {
  EvidenceType,
  Category,
  Framework,
  SourceCandidate,
  TargetInfo,
  SourceLensResult,
  ComponentInfo,
  AncestorInfo,
  EventListenerInfo,
  RuntimeEvidence,
} from './types'

export type { Gatherer, GathererContext } from './gatherers/types'

export { resolve } from './resolve'
export { scoreCandidate, SCORING_WEIGHTS } from './ranker/score'
export { rank } from './ranker/rank'
export { resolveOriginalPosition } from './sourcemap/resolve'

export { getClientModuleSource, getClientIIFEScript } from './client'
export type { ClientScriptOptions } from './client'
