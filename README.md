# Source Lens

> Hover any element. See every source file targeting it.

Source Lens is a local dev companion that maps live DOM back to original source files with evidence. It surfaces component ownership, style provenance, event handlers, and layout ancestry — ranked by confidence — for any element you hover on your page. Works as a Vite plugin for deep integration, or as a universal proxy for any localhost dev server.

## Table of Contents

- [Installation](#installation)
- [Quick Start](#quick-start)
- [What It Does](#what-it-does)
- [How It Works](#how-it-works)
- [Supported Stacks](#supported-stacks)
- [Output Schema](#output-schema)
- [Usage](#usage)
- [Configuration](#configuration)
- [Architecture](#architecture)
- [Project Structure](#project-structure)
- [Development](#development)
- [Testing](#testing)
- [Known Limitations](#known-limitations)
- [Roadmap](#roadmap)
- [Data Provenance](#data-provenance)
- [References](#references)

---

## Installation

### From git (recommended for now)

```bash
git clone https://github.com/anthropics/source-lens.git
cd source-lens
pnpm install

# Build the CLI
cd packages/cli
node build.mjs

# Option A: Link globally (use from anywhere)
npm link
source-lens --help

# Option B: Run directly
node dist/bin.js http://localhost:3000
```

After linking, `source-lens` is available as a global command in any terminal.

### Quick usage (after install)

```bash
# Point at any running dev server
source-lens http://localhost:3000

# Auto-discover running dev servers
source-lens --discover

# Customize
source-lens http://localhost:5173 --editor vscode --port 8888
```

Then open the proxy URL (default `http://localhost:9876`), press **Ctrl+Shift+L** or click the floating lens icon, and hover any element.

### Options

| Flag | Default | Description |
|------|---------|-------------|
| `--port <number>` | `9876` | Proxy port |
| `--editor <name>` | `zed` | Editor: `zed`, `vscode`, `cursor` |
| `--no-open` | — | Don't auto-open browser |
| `--discover` | — | Scan for running dev servers |

---

## Quick Start

### Mode 1: Universal Proxy (zero config, any app)

```bash
source-lens http://localhost:3000
```

No config files, no plugins. Works with React, Svelte, Vue, or any framework that runs on localhost. The proxy injects Source Lens automatically.

### Mode 2: Vite Plugin (deep integration)

```typescript
// vite.config.ts
import { sourceLens } from '@source-lens/vite-plugin'

export default defineConfig({
  plugins: [sourceLens()]
})
```

Start your dev server. Press `Ctrl+Shift+L` or click the floating lens icon. Hover any element.

## What It Does

For any hovered element, Source Lens returns:

| Category | Example |
|----------|---------|
| **Component owner** | `LoginButton.svelte:24` |
| **Style sources** | `auth.module.css:12`, `text-sm font-medium` (Tailwind) |
| **Event handlers** | `handleSubmit → auth.ts:45` |
| **Layout ancestors** | `AuthLayout.svelte:8` → `AppShell.svelte:15` |
| **Confidence** | Each result shows why it was included and how certain the attribution is |

Results distinguish **direct ownership** (this file defines the element) from **indirect influence** (this file styles/wraps/handles it).

## How It Works

1. **Runtime collection** — On hover, captures DOM fingerprint, computed styles, matched classes, event listeners, and framework component boundaries
2. **Component resolution** — Uses [element-source](https://github.com/aidenybai/element-source) to map DOM nodes to component files via framework-specific hooks (React fibers, Svelte `__svelte_meta`, Vue `__vueParentComponent`)
3. **Style provenance** — Traces CSS class names, inline styles, and computed values back to source stylesheets via source maps
4. **Behavior provenance** — Identifies event handlers on the element and its ancestors, resolves to source files
5. **Evidence ranking** — Ranks all candidates by runtime certainty, source-map confidence, and ancestor distance. Separates direct from indirect.
6. **Presentation** — Tooltip on hover (fast path), expandable panel on click/lock (deep path)

**Vite Plugin mode** uses the Vite module graph and server-side source maps for full evidence depth. **Proxy mode** injects a client runtime script into HTML responses and resolves source maps from the upstream dev server -- lighter evidence, but zero configuration.

## Supported Stacks

### Frameworks (MVP)
- React (17, 18, 19) — via fiber tree + `_debugSource`
- Svelte (4, 5) — via `__svelte_meta` (dev mode)
- Vue (3) — via `__vueParentComponent` + `type.__file`

### Bundlers
- Vite (deep, native plugin)
- Any dev server (proxy mode -- lighter evidence, zero config)

### Style Systems
- Global CSS
- CSS Modules
- Tailwind CSS utility classes
- Inline styles

### Editors
- Zed (primary)
- VS Code / Cursor (via `open-in-editor` protocol)

## Output Schema

```typescript
interface SourceLensResult {
  target: {
    tag: string
    id: string | null
    classes: string[]
    role: string | null
    accessibleName: string | null
    textSnippet: string | null
    domPath: string
    boundingBox: { x: number; y: number; width: number; height: number }
  }

  direct: SourceCandidate[]    // Files that define/own this element
  styling: SourceCandidate[]   // Files that style this element
  behavior: SourceCandidate[]  // Files that handle events on this element
  layout: SourceCandidate[]    // Parent/wrapper component files
  uncertain: SourceCandidate[] // Likely contributors, lower confidence

  meta: {
    framework: 'react' | 'svelte' | 'vue' | 'unknown'
    resolvedAt: number          // timestamp
    latencyMs: number           // total resolution time
  }
}

interface SourceCandidate {
  filePath: string
  line: number | null
  column: number | null
  evidenceType: EvidenceType
  confidence: number            // 0.0 - 1.0
  reason: string                // human-readable "why"
  category: 'direct' | 'styling' | 'behavior' | 'layout' | 'uncertain'
}

type EvidenceType =
  | 'framework-component'       // from framework dev hooks
  | 'source-map'                // resolved via source map
  | 'css-selector-match'        // CSS rule matched this element
  | 'css-module'                // CSS module hash resolved
  | 'tailwind-utility'          // Tailwind class traced to config
  | 'inline-style'              // style attribute present
  | 'event-handler'             // addEventListener or framework handler
  | 'parent-component'          // ancestor in component tree
  | 'inherited-style'           // CSS inherited from ancestor
  | 'repo-index'                // found via code search (lowest confidence)
```

## Usage

### Hover Mode (default)
Hover any element to see a tooltip with the top source candidates.

### Locked Inspect Mode
Click an element (or press `Enter` while hovering) to lock it. A side panel opens with the full evidence card. The overlay stays visible while you read/click results.

### Open in Editor
Click any file path in the results to open it in Zed at the exact line.

### Keyboard Shortcuts
| Shortcut | Action |
|----------|--------|
| `Ctrl+Shift+L` | Toggle Source Lens on/off |
| `Enter` (while hovering) | Lock current element |
| `Escape` | Unlock / close panel |

## Configuration

### Vite Plugin Options

```typescript
// vite.config.ts
sourceLens({
  // Editor to open files in (default: auto-detect)
  editor: 'zed',

  // Keyboard shortcut to toggle (default: 'ctrl+shift+l')
  shortcut: 'ctrl+shift+l',

  // Show floating toggle button (default: true)
  floatingToggle: true,

  // Maximum ancestor depth for layout chain (default: 10)
  maxAncestorDepth: 10,

  // Frameworks to enable (default: auto-detect)
  frameworks: ['react', 'svelte', 'vue'],
})
```

### CLI Options (Proxy Mode)

```bash
source-lens <url>              # Proxy a running dev server
source-lens --discover         # Find running dev servers
source-lens --port 9876        # Custom proxy port
source-lens --editor zed       # Editor for open-in-file
source-lens --no-open          # Don't auto-open browser
```

## Architecture

See [TECHSTACK.md](./TECHSTACK.md) for the full technical stack and [docs/](./docs/) for the design specification.

```
Mode 1: Vite Plugin                    Mode 2: Proxy
┌──────────────────────┐              ┌──────────────────────┐
│ vite.config.ts       │              │ npx source-lens      │
│ + sourceLens()       │              │ --target :3000       │
│                      │              │                      │
│ Deep integration:    │              │ Lightweight:         │
│ - Module graph       │              │ - Script injection   │
│ - Server source maps │              │ - Client source maps │
│ - Full evidence      │              │ - Component detect   │
└──────────────────────┘              └──────────────────────┘
        Both share @source-lens/core
```

```
┌─ Browser ──────────────────────────────────┐
│  Overlay UI (Solid.js)                     │
│  ├─ Floating toggle button                 │
│  ├─ Hover tooltip                          │
│  └─ Locked inspect panel                   │
│                                            │
│  Shared Client Runtime (@source-lens/core) │
│  ├─ DOM fingerprint                        │
│  ├─ element-source (component resolution)  │
│  ├─ Computed style capture                 │
│  └─ Event listener enumeration             │
├────────────────────────────────────────────┤
│  Vite Plugin (server-side)                 │
│  ├─ Source map access                      │
│  ├─ Module graph queries                   │
│  ├─ Style provenance resolution            │
│  ├─ Evidence ranking engine                │
│  └─ Dev server API endpoints               │
├────────────────────────────────────────────┤
│  Proxy Server (@source-lens/proxy)         │
│  ├─ HTTP reverse proxy to upstream         │
│  ├─ HTML injection (client script)         │
│  ├─ Source map fetch + cache               │
│  └─ Port discovery                         │
└────────────────────────────────────────────┘
```

## Project Structure

```
source-lens/
├── packages/
│   ├── core/              # Source correlation engine
│   │   └── src/
│   │       ├── client/    # Shared client runtime (overlay, collector, tooltip)
│   │       ├── gatherers/ # Evidence collectors
│   │       ├── ranker/    # Confidence scoring
│   │       ├── sourcemap/ # Source map resolution
│   │       └── types.ts
│   ├── vite-plugin/       # Vite deep integration
│   ├── proxy/             # HTTP reverse proxy for universal mode
│   ├── cli/               # CLI entry point (npx source-lens)
│   └── overlay/           # Solid.js UI (Phase 2)
├── fixtures/
│   └── react-app/         # Test fixture
├── .github/workflows/     # CI + Release automation
├── openspec/              # Change proposals and specs
└── docs/
```

## Development

```bash
pnpm install       # Install all workspace deps
pnpm dev           # Run fixture app with Source Lens
pnpm typecheck     # TypeScript strict check across all packages
pnpm test          # Run Vitest
pnpm build         # Build all packages
pnpm release       # Run multi-semantic-release (CI only)
```

## Testing

- **Unit tests** — Fingerprinting, ranking, source-map resolution
- **Integration tests** — Framework adapter resolution per framework
- **E2E tests** — Hover fixture element → assert correct evidence card
- **Golden fixtures** — Known-ownership pages per framework + style type, with expected results

## Known Limitations

- **Dev mode only** — Requires framework dev-mode metadata (`_debugSource`, `__svelte_meta`, `__file`). Production builds strip this.
- **Proxy mode limitations** — No module graph access, relies on client-side source maps (may not always be available), no HMR-aware cache invalidation.
- **Svelte source mapping** — Svelte has the weakest runtime DOM-to-component hooks. Relies on `__svelte_meta` which requires `dev: true` compiler option.
- **Dynamic elements** — Elements created purely at runtime (not from a template/JSX) may not have source metadata.
- **Shadow DOM** — Not supported in MVP.

## Roadmap

See [VISION.md](./VISION.md) for the full roadmap. Proxy mode (`npx source-lens`) shipped in Phase 1.

## Data Provenance

Source Lens follows evidence-based development. Every capability is traceable to a specific proposal, timestamp, and build session.

| Timestamp (UTC) | Change ID | What Was Built | Evidence |
|-----------------|-----------|----------------|----------|
| 2026-04-04T20:00Z | `implement-phase1-foundation` | Monorepo scaffolding, core types, Vite plugin, runtime collector, evidence ranker, React fixture, end-to-end wire-up | OpenSpec applied. 11 task groups, all verified. |
| 2026-04-05T01:00Z | `ship-repo-infrastructure` | .gitignore, conventional commits (commitlint + husky), multi-semantic-release, GitHub Actions CI/CD, release automation | OpenSpec applied. 8 task groups. |
| 2026-04-05T01:30Z | `enable-universal-localhost` | Client runtime extraction to core, `@source-lens/proxy` (HTTP reverse proxy), `@source-lens/cli` (CLI entry), port discovery, source map cache | OpenSpec applied. 6 task groups, 4 parallel agents. |

### Build Methodology
- **OpenSpec proposals** define scope, acceptance criteria, and risks before code is written
- **Parallel agent dispatch** -- independent workstreams (infra, client extraction, proxy, CLI) built concurrently
- **Evidence chain** -- every source attribution carries `EvidenceType`, confidence score, and human-readable reason
- **Typecheck gate** -- `pnpm typecheck` must pass across all packages before any commit

## References

| Resource | Link | What We Learn |
|----------|------|---------------|
| element-source | [DeepWiki](https://app.devin.ai/wiki/aidenybai/element-source) | Multi-framework DOM-to-component resolution |
| bippy | [DeepWiki](https://app.devin.ai/wiki/aidenybai/bippy) | React fiber traversal and source symbolication |
| react-scan | [DeepWiki](https://app.devin.ai/wiki/aidenybai/react-scan) | Overlay rendering and multi-bundler export patterns |
| react-grab | [DeepWiki](https://app.devin.ai/wiki/aidenybai/react-grab) | Plugin system and Solid.js overlay architecture |
| Lighthouse | [DeepWiki](https://app.devin.ai/wiki/GoogleChrome/lighthouse) | Gatherer/audit evidence separation pattern |
| web-vitals | [GitHub](https://github.com/GoogleChrome/web-vitals) | Performance metric attribution model |
| Chrome DevTools Protocol | [Docs](https://chromedevtools.github.io/devtools-protocol/) | DOM, CSS, Debugger protocol domains |
| Source Maps | [web.dev](https://web.dev/articles/source-maps) | Source map spec and tooling |
