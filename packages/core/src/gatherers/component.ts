import type { Gatherer, GathererContext } from './types'
import type { RuntimeEvidence, SourceCandidate } from '../types'

/**
 * ComponentGatherer — passes through element-source results from RuntimeEvidence.
 *
 * This is the highest-confidence signal. element-source already resolved the
 * DOM node to a component file via framework-specific hooks (React fibers,
 * Svelte __svelte_meta, Vue __vueParentComponent). We just wrap the result
 * as a SourceCandidate.
 */
export class ComponentGatherer implements Gatherer {
  name = 'component'

  async gather(
    evidence: RuntimeEvidence,
    _context: GathererContext
  ): Promise<SourceCandidate[]> {
    const candidates: SourceCandidate[] = []

    if (!evidence.component) return candidates

    // Direct component owner — highest confidence
    if (evidence.component.filePath) {
      candidates.push({
        filePath: evidence.component.filePath,
        line: evidence.component.line,
        column: evidence.component.column,
        evidenceType: 'framework-component',
        confidence: 0.95,
        reason: evidence.component.name
          ? `Component "${evidence.component.name}" resolved via ${evidence.detectedFramework} dev hooks`
          : `Component resolved via ${evidence.detectedFramework} dev hooks`,
        category: 'direct',
      })
    }

    // Owner stack — parent components in the render tree
    for (let i = 0; i < evidence.component.stack.length; i++) {
      const frame = evidence.component.stack[i]
      if (!frame.filePath) continue

      // Skip if same as direct owner
      if (frame.filePath === evidence.component.filePath) continue

      candidates.push({
        filePath: frame.filePath,
        line: frame.line,
        column: frame.column,
        evidenceType: 'parent-component',
        confidence: 0.50 * Math.pow(0.85, i + 1),
        reason: frame.componentName
          ? `Parent component "${frame.componentName}" at depth ${i + 1}`
          : `Parent component at depth ${i + 1}`,
        category: 'layout',
        ancestorDepth: i + 1,
      })
    }

    return candidates
  }
}
