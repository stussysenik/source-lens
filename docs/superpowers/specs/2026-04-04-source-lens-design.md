# Source Lens — Design Specification

**Date:** 2026-04-04
**Status:** Draft
**Author:** stussysenik + Claude

## Table of Contents

- [1. Context](#1-context)
- [2. Architecture Diagram](#2-architecture-diagram)
- [3. Core Architecture](#3-core-architecture)
  - [3.1 Package Structure](#31-package-structure)
  - [3.2 Vite Plugin Surface](#32-vite-plugin-surface)
  - [3.3 Runtime Collector](#33-runtime-collector)
  - [3.4 Source Correlation Engine](#34-source-correlation-engine)
  - [3.5 Evidence Ranker](#35-evidence-ranker)
  - [3.6 Overlay UI](#36-overlay-ui)
- [4. Data Flow](#4-data-flow)
- [5. Output Schema](#5-output-schema)
- [6. Gatherer/Audit Pattern](#6-gathereraudit-pattern)
- [7. Framework Adapters](#7-framework-adapters)
  - [7.1 React Adapter](#71-react-adapter)
  - [7.2 Svelte Adapter](#72-svelte-adapter)
  - [7.3 Vue Adapter](#73-vue-adapter)
- [8. Style Provenance Engine](#8-style-provenance-engine)
- [9. Behavior Provenance Engine](#9-behavior-provenance-engine)
- [10. Source Map Resolution](#10-source-map-resolution)
- [11. UX Specification](#11-ux-specification)
  - [11.1 Activation](#111-activation)
  - [11.2 Hover Mode](#112-hover-mode)
  - [11.3 Locked Inspect Mode](#113-locked-inspect-mode)
  - [11.4 Editor Integration](#114-editor-integration)
- [12. Performance Budget](#12-performance-budget)
- [13. Testing Strategy](#13-testing-strategy)
- [14. Golden Fixtures](#14-golden-fixtures)
- [15. Acceptance Criteria](#15-acceptance-criteria)
- [16. Known Limitations](#16-known-limitations)
- [17. Extension Points](#17-extension-points)
- [18. Implementation Phases](#18-implementation-phases)

---

## 1. Context

Frontend code is layered: a single UI element might be defined by a component, styled by multiple CSS sources, wired to event handlers in other files, wrapped by layout components, and bundled through source-mapped transforms. No existing tool answers the full question: "what source code is targeting this exact UI region?"

Source Lens fills this gap as a Vite plugin that maps live DOM back to original source files with ranked evidence. It builds on [element-source](https://github.com/aidenybai/element-source) for component-to-source resolution (Layer 1) and adds style provenance (Layer 2), behavior provenance (Layer 3), bundle/source-map correlation (Layer 4), and evidence ranking (Layer 5).

**Key architectural decisions:**
- Fork + extend element-source ecosystem, not clean-room rebuild
- Vite plugin as MVP surface (zero extra process, native source map access)
- Solid.js for overlay UI (non-interfering with inspected app)
- Lighthouse-inspired gatherer/audit separation for evidence collection
- Pure TypeScript, pnpm monorepo

## 2. Architecture Diagram

```mermaid
flowchart TD
    subgraph Browser["Browser (Injected Client)"]
        HV[Hover/Click Event] --> RC[Runtime Collector]
        RC --> FP[DOM Fingerprinter]
        RC --> ES[element-source<br/>Component Resolver]
        RC --> SC[Style Capture<br/>getComputedStyle + classes]
        RC --> EL[Event Listener<br/>Enumeration]
        
        FP --> REQ[POST /api/source-lens/resolve]
        ES --> REQ
        SC --> REQ
        EL --> REQ
        
        RES[Response: SourceLensResult] --> OV[Overlay UI<br/>Solid.js]
        OV --> TT[Tooltip<br/>hover mode]
        OV --> PN[Panel<br/>locked mode]
        OV --> TG[Toggle Button]
    end

    subgraph VitePlugin["Vite Plugin (Server)"]
        REQ --> GE[Gatherer Engine]
        GE --> G1[StyleGatherer<br/>CSS source maps + selectors]
        GE --> G2[BundleGatherer<br/>JS source maps + modules]
        GE --> G3[AncestorGatherer<br/>parent component chain]
        
        G1 --> RK[Evidence Ranker]
        G2 --> RK
        G3 --> RK
        
        RK --> GRP[Result Grouper<br/>direct / styling / behavior / layout]
        GRP --> RES
    end

    subgraph ViteHost["Vite Dev Server"]
        MG[Module Graph] --> GE
        SM[Source Maps] --> GE
        HMR[HMR Updates] --> INV[Invalidate Cache]
    end
```

## 3. Core Architecture

### 3.1 Package Structure

```
source-lens/
├── packages/
│   ├── core/                    # Framework-agnostic correlation engine
│   │   ├── src/
│   │   │   ├── gatherers/       # Evidence collectors
│   │   │   │   ├── types.ts     # Gatherer interface
│   │   │   │   ├── style.ts     # StyleGatherer
│   │   │   │   ├── bundle.ts    # BundleGatherer  
│   │   │   │   └── ancestor.ts  # AncestorGatherer
│   │   │   ├── ranker/
│   │   │   │   ├── types.ts     # Ranking interfaces
│   │   │   │   ├── score.ts     # Confidence scoring functions
│   │   │   │   └── rank.ts      # Evidence ranking + grouping
│   │   │   ├── sourcemap/
│   │   │   │   ├── resolve.ts   # Source map position resolution
│   │   │   │   └── cache.ts     # Parsed source map cache
│   │   │   ├── types.ts         # SourceLensResult, SourceCandidate, etc.
│   │   │   └── index.ts         # Public API
│   │   ├── package.json
│   │   └── tsconfig.json
│   │
│   ├── vite-plugin/             # Vite integration
│   │   ├── src/
│   │   │   ├── plugin.ts        # Vite plugin factory
│   │   │   ├── server.ts        # Dev server middleware (API routes)
│   │   │   ├── inject.ts        # Client-side script injection
│   │   │   └── module-graph.ts  # Vite module graph queries
│   │   ├── package.json
│   │   └── tsconfig.json
│   │
│   └── overlay/                 # Solid.js browser UI
│       ├── src/
│       │   ├── App.tsx          # Root component
│       │   ├── Tooltip.tsx      # Hover tooltip
│       │   ├── Panel.tsx        # Locked inspect panel
│       │   ├── Toggle.tsx       # Floating toggle button
│       │   ├── CandidateRow.tsx # Single evidence row
│       │   ├── ConfidenceBadge.tsx
│       │   ├── store.ts         # Reactive state
│       │   └── styles.css       # Scoped overlay styles
│       ├── package.json
│       └── tsconfig.json
│
├── fixtures/                    # Test fixture apps
│   ├── react-app/
│   ├── svelte-app/
│   └── vue-app/
│
├── tests/
│   ├── unit/
│   ├── integration/
│   └── e2e/
│
├── openspec/
├── docs/
├── VISION.md
├── TECHSTACK.md
├── README.md
└── pnpm-workspace.yaml
```

### 3.2 Vite Plugin Surface

The Vite plugin is the entry point. It:

1. **Injects the client script** into the page via `transformIndexHtml`
2. **Serves API endpoints** via `configureServer` middleware
3. **Provides source maps and module graph** to the correlation engine
4. **Invalidates cache on HMR** so results stay fresh

```typescript
// packages/vite-plugin/src/plugin.ts
import type { Plugin, ViteDevServer } from 'vite'
import { createSourceLensServer } from './server'

export interface SourceLensOptions {
  editor?: 'zed' | 'vscode' | 'cursor'
  shortcut?: string           // default: 'ctrl+shift+l'
  floatingToggle?: boolean    // default: true
  maxAncestorDepth?: number   // default: 10
  frameworks?: ('react' | 'svelte' | 'vue')[]
}

export function sourceLens(options: SourceLensOptions = {}): Plugin {
  let server: ViteDevServer

  return {
    name: 'source-lens',
    apply: 'serve',  // dev mode only

    configureServer(srv) {
      server = srv
      createSourceLensServer(srv, options)
    },

    transformIndexHtml() {
      return [
        // bippy hook must load BEFORE React — inject into head-prepend
        {
          tag: 'script',
          attrs: { type: 'module' },
          children: `import '/@source-lens/hook.js';`,
          injectTo: 'head-prepend',
        },
        // Main client loads after page — inject into body
        {
          tag: 'script',
          attrs: { type: 'module' },
          children: `import { init } from '/@source-lens/client.js';
            init(${JSON.stringify(options)});`,
          injectTo: 'body',
        },
      ]
    },

    // Serve the client bundle and overlay
    resolveId(id) {
      if (id.startsWith('/@source-lens/')) return id
    },

    load(id) {
      if (id === '/@source-lens/client.js') {
        return getClientBundle()
      }
    },
  }
}
```

**API endpoints** served by the plugin:

| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/__source-lens/resolve` | POST | Main resolution — takes runtime evidence, returns SourceLensResult |
| `/__source-lens/open` | POST | Open file in editor at line:col |
| `/__source-lens/health` | GET | Plugin status check |

### 3.3 Runtime Collector

Runs in the browser. On hover/click, captures everything the browser knows about the target element.

```typescript
// Injected client-side collector
interface RuntimeEvidence {
  // DOM identity
  tag: string
  id: string | null
  classes: string[]
  attributes: Record<string, string>
  domPath: string              // e.g. "html > body > div#app > main > button.submit"
  boundingBox: DOMRect
  textSnippet: string | null   // first 80 chars of textContent

  // Accessibility
  role: string | null
  accessibleName: string | null

  // Component ownership (from element-source)
  component: {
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
  } | null

  // Style evidence
  computedStyles: Record<string, string>    // subset of key properties
  matchedClasses: string[]                  // classes actually on element
  inlineStyles: Record<string, string> | null
  cssModuleHashes: string[]                 // classes matching module hash pattern

  // Event evidence
  eventListeners: Array<{
    type: string                // 'click', 'submit', etc.
    source: string | null       // handler.toString() snippet
    useCapture: boolean
  }>

  // Ancestor chain
  ancestors: Array<{
    tag: string
    id: string | null
    classes: string[]
    component: { name: string; filePath: string | null } | null
    depth: number
  }>

  // Framework detection
  detectedFramework: 'react' | 'svelte' | 'vue' | 'unknown'
}
```

**Key implementation details:**

- **element-source integration**: Import `resolveElementInfo` from element-source. Call it on the hovered DOM node to get component ownership. This is the highest-confidence signal.
- **Computed style subset**: Only capture layout-relevant and visually-distinctive properties (color, background, font, padding, margin, display, position, border, etc.) — not all 300+ computed properties.
- **Event listeners**: Use `getEventListeners()` if available (Chrome DevTools), otherwise enumerate known handler attributes (`onclick`, `onsubmit`, etc.) and framework-specific handler props.
- **CSS module hash detection**: Match class names against pattern `/^[a-zA-Z_][\w-]*_[a-zA-Z0-9]{5,8}$/` (typical CSS module hash format).
- **Ancestor chain**: Walk up to `maxAncestorDepth` (default 10) ancestors, running element-source on each to get component names.

### 3.4 Source Correlation Engine

Runs server-side in the Vite plugin. Receives RuntimeEvidence, produces SourceLensResult.

The engine uses a **gatherer/audit pattern** inspired by Lighthouse:

1. **Gatherers** collect raw evidence from different sources (source maps, module graph, CSS analysis)
2. **Ranker** scores and groups all evidence into the final result

```typescript
// packages/core/src/gatherers/types.ts
interface Gatherer {
  name: string
  
  /**
   * Gather evidence for the given runtime evidence.
   * Has access to Vite's module graph and source maps.
   */
  gather(
    evidence: RuntimeEvidence,
    context: GathererContext
  ): Promise<SourceCandidate[]>
}

interface GathererContext {
  // Vite module graph
  getModuleById(id: string): ModuleNode | undefined
  getModulesByFile(file: string): Set<ModuleNode>
  
  // Source map resolution
  resolveOriginalPosition(
    sourceMapUrl: string,
    line: number,
    column: number
  ): Promise<{ file: string; line: number; column: number } | null>
  
  // File system
  resolveFilePath(specifier: string): string | null
  
  // Config
  root: string                   // project root
  frameworks: string[]           // enabled frameworks
  maxAncestorDepth: number
}
```

**Built-in gatherers:**

| Gatherer | Layer | What It Does |
|----------|-------|--------------|
| `ComponentGatherer` | 1 | Passes through element-source results from RuntimeEvidence. Highest confidence. |
| `StyleGatherer` | 2 | Resolves CSS class names to stylesheet sources via source maps and module graph. Handles CSS modules, Tailwind utilities, global CSS. |
| `BehaviorGatherer` | 3 | Resolves event handler source snippets to files via source maps. Finds delegated listeners on ancestors. |
| `AncestorGatherer` | 4 | Walks ancestor component chain, marks parent layout/wrapper components. |
| `BundleGatherer` | 4 | Maps loaded script URLs to original source files via JS source maps. |

### 3.5 Evidence Ranker

Scores each SourceCandidate and groups them into the final result.

```typescript
// packages/core/src/ranker/score.ts

interface ScoringWeights {
  frameworkComponent: 0.95    // element-source direct hit
  sourceMapExact: 0.90        // source map resolved to exact line
  cssModuleMatch: 0.85        // CSS module hash resolved
  cssSelectorMatch: 0.80      // CSS selector directly matches element
  eventHandlerDirect: 0.85    // event handler on element itself
  eventHandlerDelegated: 0.60 // delegated handler on ancestor
  tailwindUtility: 0.75       // Tailwind class resolved to config
  ancestorComponent: 0.50     // parent component (decays with distance)
  inheritedStyle: 0.40        // CSS inherited from ancestor
  globalStylesheet: 0.35      // global CSS file (less specific)
  repoIndex: 0.20             // found via text search (lowest)
}

function scoreCandidate(
  candidate: SourceCandidate,
  weights: ScoringWeights
): number {
  // Base score from evidence type
  let score = weights[candidate.evidenceType]
  
  // Decay by ancestor distance (for layout/inherited)
  if (candidate.ancestorDepth) {
    score *= Math.pow(0.85, candidate.ancestorDepth)
  }
  
  // Boost for multiple evidence types pointing to same file
  // (handled at ranking level, not individual scoring)
  
  return clamp(score, 0, 1)
}
```

**Ranking rules:**
1. Score each candidate individually
2. Group by file path — if multiple evidence types point to the same file, boost confidence
3. Classify as `direct` (score >= 0.7), `styling`/`behavior`/`layout` (by evidence type), or `uncertain` (score < 0.3)
4. Sort within each group by confidence descending
5. Never collapse uncertain evidence into fake certainty — if we're not sure, say so

### 3.6 Overlay UI

Built with Solid.js. Renders in a shadow DOM container to avoid CSS conflicts with the inspected page.

**Components:**

- **`Toggle`** — Floating button, bottom-right corner. Click to enter/exit inspect mode. Visual state: inactive (dimmed), active (highlighted), locked (pulsing).
- **`Tooltip`** — Appears near cursor on hover. Shows: component name, file:line, top 2-3 candidates, confidence dots. Disappears when cursor moves away.
- **`Panel`** — Side panel that opens when element is locked. Shows full SourceLensResult grouped by category. Each row is a `CandidateRow` with file path, evidence type badge, confidence score, and "why" tooltip.
- **`CandidateRow`** — Single evidence row. Click to open in editor. Shows: file path (relative to project root), line number, evidence type icon, confidence bar, expandable "why" text.
- **`ConfidenceBadge`** — Visual confidence indicator. Green (>0.7), yellow (0.3-0.7), gray (<0.3).

**Shadow DOM isolation:**
```typescript
// Mount overlay in shadow DOM to prevent style leakage
const host = document.createElement('source-lens-root')
const shadow = host.attachShadow({ mode: 'open' })
document.body.appendChild(host)
render(() => <App />, shadow)
```

## 4. Data Flow

```
User hovers element
    │
    ▼
Runtime Collector (browser)
    ├── element-source.resolveElementInfo(node)  → component ownership
    ├── getComputedStyle(node)                   → computed styles
    ├── node.className / classList               → matched classes
    ├── getEventListeners(node) or fallback      → event handlers
    └── walk ancestors up to maxDepth            → ancestor chain
    │
    ▼
POST /__source-lens/resolve  (RuntimeEvidence payload)
    │
    ▼
Gatherer Engine (Vite server)
    ├── ComponentGatherer:  pass through element-source results
    ├── StyleGatherer:      resolve classes → CSS files via source maps
    ├── BehaviorGatherer:   resolve handler snippets → JS files via source maps
    ├── AncestorGatherer:   resolve ancestor components
    └── BundleGatherer:     resolve script URLs → original files
    │
    ▼
Evidence Ranker
    ├── Score each candidate
    ├── Group by file → boost multi-evidence files
    ├── Classify: direct / styling / behavior / layout / uncertain
    └── Sort by confidence within groups
    │
    ▼
SourceLensResult (JSON response)
    │
    ▼
Overlay UI (browser)
    ├── Tooltip (if hover mode)
    └── Panel (if locked mode)
```

## 5. Output Schema

Full TypeScript types in [README.md](../../../README.md#output-schema). Key design decisions:

- **Every candidate has a `reason` string** — human-readable explanation like "CSS module hash `_auth_1k3j2` resolved to `auth.module.css:12` via source map"
- **Confidence is a float 0.0-1.0**, not a tier — gives finer ranking without hiding nuance
- **Category is explicit** — `direct | styling | behavior | layout | uncertain` — the UI groups by this
- **`meta.latencyMs`** — always reported, enforces our performance budget

## 6. Gatherer/Audit Pattern

Borrowed from Lighthouse's architecture. The separation serves two purposes:

1. **Testability** — gatherers can be tested independently with mock module graphs
2. **Extensibility** — new evidence sources (e.g., test file association, Storybook stories) are added as new gatherers without touching ranking logic

```typescript
// Registration
const gatherers: Gatherer[] = [
  new ComponentGatherer(),
  new StyleGatherer(),
  new BehaviorGatherer(),
  new AncestorGatherer(),
  new BundleGatherer(),
]

// Pipeline
async function resolve(
  evidence: RuntimeEvidence,
  context: GathererContext
): Promise<SourceLensResult> {
  // Run all gatherers in parallel
  const candidateArrays = await Promise.all(
    gatherers.map(g => g.gather(evidence, context))
  )
  
  const allCandidates = candidateArrays.flat()
  return rank(allCandidates, evidence)
}
```

## 7. Framework Adapters

### 7.1 React Adapter

**Provided by:** element-source → bippy

**Mechanism:** `getFiberFromHostInstance(node)` finds the React fiber via `__reactFiber$` keyed properties on DOM nodes. Walk `.return` chain for owner components. Extract `_debugSource` (dev builds) or symbolicate owner stacks via `bippy/source`.

**Critical import order:** bippy **must** be imported before any React package. React reads `window.__REACT_DEVTOOLS_GLOBAL_HOOK__` exactly once during module evaluation. Our Vite plugin must inject the element-source/bippy setup script before React's bundle loads. This is handled by injecting into `<head>` with `injectTo: 'head-prepend'`.

**Dev mode requirement:** `_debugSource` is injected by `babel-plugin-transform-react-jsx-source` (included automatically in Vite's React plugin). React 19 uses `_debugStack` instead — bippy handles both.

**What we get:** Component name, file path, line, column, full owner stack.

**Gotchas:**
- React 19 uses `_debugStack` instead of `_debugSource` — element-source handles both
- Server components have `rsc://` protocol in stack frames — element-source symbolicates these
- Fiber keys use `__reactFiber$` prefix with a random suffix — must pattern match

### 7.2 Svelte Adapter

**Provided by:** element-source's `svelteResolver`

**Mechanism:** Svelte compiler injects `__svelte_meta` on DOM nodes when `dev: true`. The resolver reads this metadata and walks parent chain.

**Dev mode requirement:** Svelte must be compiled with `dev: true` (default in Vite dev mode via `@sveltejs/vite-plugin-svelte`).

**What we get:** Component file path, source location.

**Gotchas:**
- Svelte has **no DOM-to-component backlink** like React's `__reactFiber$`. This is the weakest framework for runtime inspection.
- Svelte 5 runes change compilation output but `__svelte_meta` is still available in dev mode.
- Component names may need extraction from file paths since Svelte doesn't always embed display names.

### 7.3 Vue Adapter

**Provided by:** element-source's `vueResolver`

**Mechanism:** Vue attaches `__vueParentComponent` to DOM elements. Walk the instance chain, read `type.__file` for source file.

**Dev mode requirement:** `@vitejs/plugin-vue` injects `__file` in dev mode.

**What we get:** Component name, file path (absolute), component tree.

**Gotchas:**
- Multi-root components (fragments) use a comment node placeholder — `$el` points to the comment, not the first real element
- `vite-plugin-vue-inspector` can inject `data-v-inspector` attributes with `file:line:col` — element-source checks this first as highest-confidence signal
- Vue 2 uses `__vue__` instead of `__vueParentComponent` — not supported in MVP

## 8. Style Provenance Engine

The StyleGatherer is the most complex gatherer. It resolves "which CSS files are styling this element?"

**Input:** `matchedClasses`, `inlineStyles`, `cssModuleHashes`, `computedStyles` from RuntimeEvidence.

**Resolution strategies:**

1. **CSS Module hash resolution**
   - Detect hashed class names (e.g., `_auth_1k3j2`)
   - Query Vite's module graph for CSS modules
   - Parse source maps to find original file and selector
   - Confidence: 0.85

2. **Tailwind utility resolution**
   - Detect known Tailwind patterns (`text-sm`, `flex`, `p-4`, etc.)
   - Resolve to `tailwind.config.js` or `@apply` usage in source files
   - Check Vite module graph for `@tailwind` imports
   - Confidence: 0.75

3. **Global stylesheet resolution**
   - Query Vite module graph for all loaded CSS files
   - For each, check if any selector matches the element's classes/id/tag
   - Source map back to original file
   - Confidence: 0.35 (lower because global CSS is broadly applied)

4. **Inline style detection**
   - If `inlineStyles` present, attribute to the component file
   - Confidence: 0.80 (component file is usually the source)

5. **Inherited style detection**
   - For certain computed properties (color, font-family, line-height), check if the value differs from the element's own declarations
   - If inherited, mark as `inherited-style` and attribute to ancestor
   - Confidence: 0.40 (decays with ancestor distance)

## 9. Behavior Provenance Engine

The BehaviorGatherer resolves "which files handle events on this element?"

**Input:** `eventListeners` from RuntimeEvidence.

**Resolution strategies:**

1. **Direct handler resolution**
   - Take handler function `.toString()` snippet
   - Search loaded JS modules for matching source via source maps
   - Confidence: 0.85

2. **Framework handler detection**
   - React: `onClick`, `onSubmit`, etc. props on fiber → resolve to component file
   - Svelte: `on:click` directives → resolve to component file
   - Vue: `@click`, `v-on` → resolve to component file
   - Confidence: 0.85 (same as component resolution)

3. **Delegated listener detection**
   - Walk ancestor chain, check for event listeners on parent elements
   - Common pattern: event delegation on a container
   - Confidence: 0.60 (less certain about which child the delegation targets)

## 10. Source Map Resolution

Central utility used by all gatherers.

```typescript
// packages/core/src/sourcemap/resolve.ts
import { SourceMapConsumer } from 'source-map-js'

interface OriginalPosition {
  file: string
  line: number
  column: number
}

// Cache parsed source maps for performance
const cache = new Map<string, SourceMapConsumer>()

async function resolveOriginalPosition(
  sourceMapContent: string,
  generatedLine: number,
  generatedColumn: number
): Promise<OriginalPosition | null> {
  // Parse or retrieve from cache
  let consumer = cache.get(sourceMapContent)
  if (!consumer) {
    const rawMap = JSON.parse(sourceMapContent)
    consumer = new SourceMapConsumer(rawMap)
    cache.set(sourceMapContent, consumer)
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
```

**Source map access via Vite:**
- CSS source maps: available on CSS ModuleNode via `ssrTransformResult?.map` or fetching `*.css.map`
- JS source maps: available on JS ModuleNode via `transformResult?.map`
- Both are in Vite's dev server and don't require disk reads

**Graceful degradation:** If source maps are missing, the gatherer still returns the bundled/generated file path with reduced confidence (0.30) and a reason like "source map unavailable, showing generated file."

## 11. UX Specification

### 11.1 Activation

**Floating toggle button:**
- Position: bottom-right, 16px from edges
- Appearance: small lens/magnifier icon, subtle background
- States: inactive (dimmed, 40% opacity), active (full opacity, accent border), locked (pulsing accent)
- Click toggles inspect mode on/off
- Draggable to reposition

**Keyboard shortcut:**
- Default: `Ctrl+Shift+L` (chosen to avoid conflicts with common shortcuts)
- Before registering, check `document.addEventListener` doesn't already have this combo bound
- Configurable via plugin options

### 11.2 Hover Mode

When active:
- Element under cursor gets a subtle highlight border (2px dashed, accent color, with slight background tint)
- Tooltip appears 8px below the element (or above if near viewport bottom)
- Tooltip shows:
  - Primary component name and file:line (e.g., `LoginButton.svelte:24`)
  - Top 2 style sources (e.g., `auth.module.css:12`, `text-sm`)
  - Handler indicator if events exist (e.g., `click → auth.ts:45`)
  - Confidence dots (green/yellow/gray)
- Tooltip renders within 100ms of hover (performance budget)
- Tooltip disappears immediately when cursor leaves element

### 11.3 Locked Inspect Mode

Triggered by clicking an element or pressing Enter while hovering:
- Element highlight becomes solid (not dashed)
- Side panel slides in from the right (320px wide)
- Panel content:
  - **Header:** element tag, id, classes, text snippet
  - **Direct owner** section: component file with confidence badge
  - **Styling sources** section: all CSS files, grouped by type (module, Tailwind, global, inherited)
  - **Behavior sources** section: event handlers with source files
  - **Layout ancestors** section: parent component chain
  - **Uncertain** section (collapsed by default): lower-confidence candidates
  - Each row: file path (clickable), line number, evidence type icon, confidence bar, expandable "why?"
- Press `Escape` or click outside to unlock and close panel
- Panel persists while open, allowing the user to click file paths to open in editor

### 11.4 Editor Integration

**Open-in-editor protocol:**
```typescript
// packages/vite-plugin/src/server.ts
async function openInEditor(filePath: string, line: number, column: number, editor: string) {
  const editorCommands: Record<string, string> = {
    zed: `zed "${filePath}:${line}"`,
    vscode: `code --goto "${filePath}:${line}:${column}"`,
    cursor: `cursor --goto "${filePath}:${line}:${column}"`,
  }
  
  const cmd = editorCommands[editor]
  if (cmd) {
    exec(cmd)
  }
}
```

## 12. Performance Budget

| Operation | Budget | Enforcement |
|-----------|--------|-------------|
| Hover → tooltip visible | < 100ms | Runtime collector must be synchronous or cached. Server round-trip target: 50ms. |
| Lock → panel visible | < 300ms | Full gatherer pipeline. Parallel gatherers. |
| Source map parse (cached) | < 5ms | LRU cache of parsed SourceMapConsumers |
| Source map parse (cold) | < 50ms | Acceptable for first query per file |
| Overlay paint | < 16ms | Solid.js fine-grained reactivity, minimal DOM |

**Enforcement:** `meta.latencyMs` is always included in results. Tests assert budget compliance. If budget is exceeded, log a warning (not a hard error — slow is better than broken).

**Optimization strategies:**
- Cache element-source results by DOM node (WeakMap)
- Cache source map consumers by URL (Map with LRU eviction)
- Run gatherers in parallel (Promise.all)
- On HMR update, invalidate only affected module's cache entries

## 13. Testing Strategy

### Unit Tests (Vitest)

- **Fingerprinter:** Given a DOM node mock, produces correct domPath and attribute extraction
- **Ranker:** Given a set of SourceCandidates, produces correct scores, grouping, and sort order
- **Source map resolver:** Given a source map and position, returns correct original position
- **CSS module hash detector:** Given class names, correctly identifies hashed vs non-hashed
- **Tailwind utility detector:** Given class names, correctly identifies Tailwind utilities

### Integration Tests (Vitest)

- **StyleGatherer:** Given RuntimeEvidence with CSS module classes + a mock module graph with source maps, returns correct CSS file and line
- **BehaviorGatherer:** Given RuntimeEvidence with event handlers + mock source maps, returns correct handler file
- **AncestorGatherer:** Given RuntimeEvidence with ancestor chain, returns correct parent components
- **Full pipeline:** Given RuntimeEvidence → Gatherers → Ranker → SourceLensResult, end-to-end correctness

### E2E Tests (Playwright)

- **Per-framework fixture:** Load fixture app, hover a known element, assert tooltip shows correct component file
- **Lock mode:** Click element, assert panel opens with correct grouped evidence
- **Open in editor:** Click file path, assert editor command was invoked with correct args
- **Graceful degradation:** Load app without source maps, assert tool still works with reduced confidence

### Golden Fixture Tests

For each framework x style type combination, a fixture page with known ownership:

| Fixture | Framework | Style Type | Expected Owner | Expected Style Source |
|---------|-----------|------------|----------------|---------------------|
| `react-css-module` | React | CSS Modules | `Button.tsx:12` | `button.module.css:5` |
| `react-tailwind` | React | Tailwind | `Card.tsx:8` | `text-lg font-bold` → `tailwind.config.js` |
| `react-global` | React | Global CSS | `Header.tsx:15` | `global.css:22` |
| `svelte-scoped` | Svelte | Scoped CSS | `Nav.svelte:10` | `Nav.svelte:45` (same file) |
| `svelte-tailwind` | Svelte | Tailwind | `Form.svelte:20` | `text-sm` → config |
| `vue-scoped` | Vue | Scoped CSS | `Modal.vue:8` | `Modal.vue:52` (same file) |
| `vue-css-module` | Vue | CSS Modules | `Table.vue:14` | `table.module.css:10` |

## 14. Golden Fixtures

Each fixture app is a minimal Vite project with known element ownership. Located in `fixtures/`.

```
fixtures/
├── react-app/
│   ├── src/
│   │   ├── App.tsx
│   │   ├── components/
│   │   │   ├── Button.tsx          # direct component
│   │   │   ├── Button.module.css   # CSS module
│   │   │   ├── Card.tsx            # Tailwind-styled
│   │   │   └── Header.tsx          # global CSS
│   │   ├── layouts/
│   │   │   └── AppLayout.tsx       # layout wrapper
│   │   ├── handlers/
│   │   │   └── auth.ts             # event handler source
│   │   └── global.css
│   ├── vite.config.ts              # includes sourceLens()
│   ├── expected.json               # golden truth per element
│   └── package.json
│
├── svelte-app/
│   ├── src/
│   │   ├── App.svelte
│   │   ├── components/
│   │   │   ├── Nav.svelte          # scoped styles
│   │   │   └── Form.svelte         # Tailwind + handler
│   │   └── layouts/
│   │       └── Shell.svelte
│   ├── expected.json
│   └── ...
│
└── vue-app/
    ├── src/
    │   ├── App.vue
    │   ├── components/
    │   │   ├── Modal.vue           # scoped styles
    │   │   └── Table.vue           # CSS module
    │   └── layouts/
    │       └── Default.vue
    ├── expected.json
    └── ...
```

**`expected.json` format:**
```json
{
  "button.submit": {
    "selector": "button.submit-btn",
    "expectedDirect": ["src/components/Button.tsx"],
    "expectedStyling": ["src/components/Button.module.css"],
    "expectedBehavior": ["src/handlers/auth.ts"],
    "expectedLayout": ["src/layouts/AppLayout.tsx"],
    "top1Owner": "src/components/Button.tsx"
  }
}
```

## 15. Acceptance Criteria

| # | Criterion | How to Verify |
|---|-----------|---------------|
| AC1 | Hovering a target element returns at least one correct owning component file | E2E test per framework fixture |
| AC2 | Results include at least one correct style source | E2E test per style-type fixture |
| AC3 | Results include at least one correct behavior source when handlers exist | E2E test on fixture with event handlers |
| AC4 | Results distinguish direct vs indirect contributors | Unit test on ranker grouping logic |
| AC5 | Each result includes evidence type and confidence | Type system enforces (non-optional fields) |
| AC6 | >= 80% of golden fixtures have correct top-1 owner | Aggregate E2E test pass rate |
| AC7 | >= 90% of golden fixtures include true owner in top-3 | Aggregate E2E test pass rate |
| AC8 | CSS provenance works for global CSS, CSS modules, and utility classes | Dedicated fixture per style type |
| AC9 | Tool fails gracefully when source maps are missing | E2E test with source maps disabled |
| AC10 | Tool never labels uncertain matches as certain | Unit test: candidates with score < 0.3 are always in `uncertain` group |
| AC11 | Hover → tooltip latency < 100ms | Performance test with timing assertion |
| AC12 | README documents setup, limits, and supported stacks | Manual review (exists and is accurate) |

## 16. Known Limitations

1. **Dev mode only** — All framework adapters require dev-mode metadata. Production builds strip `_debugSource`, `__svelte_meta`, `__file`.
2. **Vite only** — MVP is a Vite plugin. Webpack/Turbopack/Parcel support requires new surface adapters.
3. **Svelte weakness** — Svelte has no DOM-to-component backlink. `__svelte_meta` is the only signal, and it requires `dev: true`.
4. **Dynamic elements** — Elements created purely at runtime (e.g., `document.createElement`) won't have framework metadata.
5. **Shadow DOM** — Not supported in MVP. Shadow DOM boundaries block ancestor traversal.
6. **CSS-in-JS** — styled-components, emotion, etc. are not resolved in MVP. Their generated class names don't map through standard CSS source maps.
7. **Delegated events** — When events are delegated to a container (common in React 18+ with synthetic events), handler attribution may point to the framework runtime rather than user code.
8. **Source map quality** — Results are only as good as the source maps produced by the build tool. Misconfigured or missing source maps degrade all gatherers.
9. **Vue 2** — Not supported. Vue 2 uses `__vue__` instead of `__vueParentComponent`.

## 17. Extension Points

The architecture is designed for incremental expansion without rewriting:

| Extension | How |
|-----------|-----|
| New framework | Add a new `FrameworkResolver` to element-source (follows existing pattern) |
| New style system | Add a resolution strategy to `StyleGatherer` (e.g., CSS-in-JS, vanilla-extract) |
| New gatherer | Implement `Gatherer` interface, add to gatherers array |
| New surface | The core engine is a standalone package. Wrap it in a webpack plugin, Chrome extension, or CLI. |
| New editor | Add command template to `editorCommands` map |
| Performance mode | Add a `PerformanceGatherer` that correlates hovered element with web-vitals LCP/CLS/INP attribution |
| Test/story association | Add a `TestGatherer` that searches for co-located test/story files |

## 18. Implementation Phases

### Phase 1: Foundation (MVP vertical slice)
- [ ] Set up pnpm monorepo with packages/core, packages/vite-plugin, packages/overlay
- [ ] Install element-source + bippy as dependencies
- [ ] Build RuntimeCollector: DOM fingerprinting + element-source integration
- [ ] Build ComponentGatherer (pass-through from element-source)
- [ ] Build minimal Evidence Ranker
- [ ] Build Vite plugin: script injection + `/resolve` endpoint
- [ ] Build minimal Solid.js overlay: toggle + tooltip (hover only)
- [ ] Create one React fixture with known ownership
- [ ] End-to-end: hover React button → see component file in tooltip

### Phase 2: Style + Behavior
- [ ] Build StyleGatherer: CSS module hash resolution via Vite source maps
- [ ] Build StyleGatherer: Tailwind utility detection
- [ ] Build StyleGatherer: global CSS selector matching
- [ ] Build BehaviorGatherer: event handler resolution
- [ ] Extend tooltip to show style + behavior evidence
- [ ] Build locked inspect mode panel
- [ ] Add Svelte + Vue fixtures
- [ ] Test Svelte and Vue adapter integration

### Phase 3: Polish + Validation
- [ ] Build AncestorGatherer: parent component chain
- [ ] Build BundleGatherer: JS source map correlation
- [ ] Implement full confidence scoring with multi-evidence boosting
- [ ] Editor integration (Zed open-in-editor)
- [ ] Golden fixture test harness with expected.json
- [ ] Performance budget enforcement tests
- [ ] Graceful degradation tests (missing source maps)
- [ ] Design polish on overlay UI (use Impeccable skill)

### Phase 4: Hardening
- [ ] False positive suppression
- [ ] HMR cache invalidation
- [ ] All acceptance criteria verified
- [ ] Documentation finalized
- [ ] Evidence summary: each AC mapped to passing test
