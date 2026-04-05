/**
 * Core types for Source Lens.
 *
 * These mirror the output schema in the design spec (Section 5).
 * Every source attribution carries evidence — no magic, no guesses.
 */

// --- Evidence types: how we know a file is involved ---

export type EvidenceType =
  | 'framework-component'   // from framework dev hooks (element-source)
  | 'source-map'            // resolved via source map
  | 'css-selector-match'    // CSS rule matched this element
  | 'css-module'            // CSS module hash resolved
  | 'tailwind-utility'      // Tailwind class traced to config
  | 'inline-style'          // style attribute present
  | 'event-handler'         // addEventListener or framework handler
  | 'parent-component'      // ancestor in component tree
  | 'inherited-style'       // CSS inherited from ancestor
  | 'repo-index'            // found via code search (lowest confidence)

export type Category = 'direct' | 'styling' | 'behavior' | 'layout' | 'uncertain'

export type Framework = 'react' | 'svelte' | 'vue' | 'unknown'

// --- Source candidate: a single file attribution ---

export interface SourceCandidate {
  filePath: string
  line: number | null
  column: number | null
  evidenceType: EvidenceType
  confidence: number          // 0.0 - 1.0
  reason: string              // human-readable "why"
  category: Category
  ancestorDepth?: number      // for layout/inherited evidence
}

// --- Target: what DOM element was inspected ---

export interface TargetInfo {
  tag: string
  id: string | null
  classes: string[]
  role: string | null
  accessibleName: string | null
  textSnippet: string | null
  domPath: string
  boundingBox: { x: number; y: number; width: number; height: number }
}

// --- Final result: grouped evidence card ---

export interface SourceLensResult {
  target: TargetInfo

  direct: SourceCandidate[]     // files that define/own this element
  styling: SourceCandidate[]    // files that style this element
  behavior: SourceCandidate[]   // files that handle events on this element
  layout: SourceCandidate[]     // parent/wrapper component files
  uncertain: SourceCandidate[]  // likely contributors, lower confidence

  meta: {
    framework: Framework
    resolvedAt: number           // timestamp
    latencyMs: number            // total resolution time
  }
}

// --- Runtime evidence: what the browser collected ---

export interface ComponentInfo {
  name: string | null
  filePath: string | null
  line: number | null
  column: number | null
  stack: Array<{
    componentName: string | null
    filePath: string | null
    line: number | null
    column: number | null
  }>
}

export interface AncestorInfo {
  tag: string
  id: string | null
  classes: string[]
  component: { name: string; filePath: string | null } | null
  depth: number
}

export interface EventListenerInfo {
  type: string               // 'click', 'submit', etc.
  source: string | null      // handler.toString() snippet
  useCapture: boolean
}

export interface RuntimeEvidence {
  // DOM identity
  tag: string
  id: string | null
  classes: string[]
  attributes: Record<string, string>
  domPath: string
  boundingBox: { x: number; y: number; width: number; height: number }
  textSnippet: string | null

  // Accessibility
  role: string | null
  accessibleName: string | null

  // Component ownership (from element-source)
  component: ComponentInfo | null

  // Style evidence
  computedStyles: Record<string, string>
  matchedClasses: string[]
  inlineStyles: Record<string, string> | null
  cssModuleHashes: string[]

  // Event evidence
  eventListeners: EventListenerInfo[]

  // Ancestor chain
  ancestors: AncestorInfo[]

  // Framework detection
  detectedFramework: Framework
}
