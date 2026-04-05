# Tooltip Redesign — FDE Edition

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the minimal 3-line tooltip with a pixel-perfect, AI-integrated, verification-badged tooltip featuring Billboard categorical colors, Phosphor icons, Fibonacci radii, and an inline LLM chat.

**Architecture:** The tooltip is an HTML string built inside `getClientModule()` in `packages/vite-plugin/src/plugin.ts`. We replace the `createStyles()` and `renderTooltip()` functions with the new design system, add a chat input bar, and extend the server API with a streaming `/ask` endpoint. All rendering stays in shadow DOM.

**Tech Stack:** Vanilla JS/CSS in shadow DOM (no Solid.js yet), Vite dev server middleware, SSE for AI streaming.

**Design reference mockup:** `.superpowers/brainstorm/66774-1775332800/content/tooltip-pixel-perfect.html`

---

```mermaid
mindmap
  root((Tooltip Redesign))
    CSS Design System
      Fibonacci radii
      Billboard palette
      Monochrome base
      Category colors
    Tooltip Structure
      Identity row
      AI chat bar
      Evidence table
      DOM breadcrumb
    Evidence Rendering
      4-column grid
      Verification badges
      Phosphor SVG icons
      Category dots
    AI Chat
      Input bar in tooltip
      Server /ask endpoint
      SSE streaming
      Inline response
    Polish
      Entry animation
      Focus ring
      Hover states
      Positioning
```

---

## File Map

| Action | File | Responsibility |
|--------|------|----------------|
| Modify | `packages/vite-plugin/src/plugin.ts:111-201` | Replace `createStyles()` with new CSS design system |
| Modify | `packages/vite-plugin/src/plugin.ts:391-446` | Replace `renderTooltip()` with new rendering logic |
| Modify | `packages/vite-plugin/src/plugin.ts:283-290` | Update DOM creation (add AI input, new structure) |
| Modify | `packages/vite-plugin/src/plugin.ts:345-389` | Extend `resolveAndShow()` to pass more data to render |
| Modify | `packages/vite-plugin/src/server.ts:40-103` | Add `/__source-lens/ask` streaming endpoint |
| Create | `packages/vite-plugin/src/icons.ts` | Phosphor SVG icon strings (5 icons) |
| Modify | `packages/core/src/types.ts` | Add `totalLines` field to `SourceCandidate` (optional) |
| Test | `fixtures/react-app/` | Visual verification in the test app |

---

### Task 1: Extract Phosphor SVG Icons

**Files:**
- Create: `packages/vite-plugin/src/icons.ts`

- [ ] **Step 1: Create the icons module**

```typescript
// packages/vite-plugin/src/icons.ts

/** Phosphor icon SVGs for verification badges (filled, 256x256 viewBox) */
export const icons = {
  atom: '<svg viewBox="0 0 256 256" fill="currentColor"><path d="M196.12,128c24.65-34.61,37.22-70.38,19.74-87.86S162.61,27.23,128,51.88C93.39,27.23,57.62,14.66,40.14,32.14S27.23,93.39,51.88,128c-24.65,34.61-37.22,70.38-19.74,87.86,7.84,7.84,19.64,11.28,33.95,11.28,18.48,0,41.07-7.09,61.91-19.42,34.61,24.65,70.38,37.22,87.86,19.74S220.77,162.61,196.12,128ZM140,128a12,12,0,1,1-12-12A12,12,0,0,1,140,128Z"/></svg>',
  bracketsCurly: '<svg viewBox="0 0 256 256" fill="currentColor"><path d="M43.18,128a29.78,29.78,0,0,1,8,10.26c4.8,9.9,4.8,22,4.8,33.74,0,24.31,1,36,24,36a8,8,0,0,1,0,16c-17.48,0-29.32-6.14-35.2-18.26-4.8-9.9-4.8-22-4.8-33.74,0-24.31-1-36-24-36a8,8,0,0,1,0-16c23,0,24-11.69,24-36,0-11.72,0-23.84,4.8-33.74C50.68,38.14,62.52,32,80,32a8,8,0,0,1,0,16C57,48,56,59.69,56,84c0,11.72,0,23.84-4.8,33.74A29.78,29.78,0,0,1,43.18,128ZM240,120c-23,0-24-11.69-24-36,0-11.72,0-23.84-4.8-33.74C205.32,38.14,193.48,32,176,32a8,8,0,0,0,0,16c23,0,24,11.69,24,36,0,11.72,0,23.84,4.8,33.74a29.78,29.78,0,0,0,8,10.26,29.78,29.78,0,0,0-8,10.26c-4.8,9.9-4.8,22-4.8,33.74,0,24.31-1,36-24,36a8,8,0,0,0,0,16c17.48,0,29.32-6.14,35.2-18.26,4.8-9.9,4.8-22,4.8-33.74,0-24.31,1-36,24-36a8,8,0,0,0,0-16Z"/></svg>',
  crosshair: '<svg viewBox="0 0 256 256" fill="currentColor"><path d="M232,120H215.63A88.13,88.13,0,0,0,136,40.37V24a8,8,0,0,0-16,0V40.37A88.13,88.13,0,0,0,40.37,120H24a8,8,0,0,0,0,16H40.37A88.13,88.13,0,0,0,120,215.63V232a8,8,0,0,0,16,0V215.63A88.13,88.13,0,0,0,215.63,136H232a8,8,0,0,0,0-16Zm-96,79.63V184a8,8,0,0,0-16,0v15.63A72.11,72.11,0,0,1,56.37,136H72a8,8,0,0,0,0-16H56.37A72.11,72.11,0,0,1,120,56.37V72a8,8,0,0,0,16,0V56.37A72.11,72.11,0,0,1,199.63,120H184a8,8,0,0,0,0,16h15.63A72.11,72.11,0,0,1,136,199.63ZM128,96a32,32,0,1,0,32,32A32,32,0,0,0,128,96Zm0,48a16,16,0,1,1,16-16A16,16,0,0,1,128,144Z"/></svg>',
  cursorClick: '<svg viewBox="0 0 256 256" fill="currentColor"><path d="M213.66,201,174,161.35l28.84-12.07a8,8,0,0,0,1.46-14.11l-120-88a8,8,0,0,0-11.13,11.13l88,120a8,8,0,0,0,14.11-1.46L187.35,148,227,187.66a8,8,0,0,1,0,11.31l-2,2A8,8,0,0,1,213.66,201Z"/></svg>',
  treeStructure: '<svg viewBox="0 0 256 256" fill="currentColor"><path d="M160,112h48a16,16,0,0,0,16-16V64a16,16,0,0,0-16-16H176V32a8,8,0,0,0-16,0V48H128V64h32V96H136v16h24Zm48-48V96H160V64Z"/></svg>',
  chat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>',
  file: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>',
  layers: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/></svg>',
  zap: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>',
  layout: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><path d="M3 9h18"/><path d="M9 3v18"/></svg>',
  reactAtom: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="12" r="10.5"/><ellipse cx="12" cy="12" rx="4.5" ry="10.5"/><line x1="1.5" y1="12" x2="22.5" y2="12"/></svg>',
} as const

/** Maps EvidenceType to category key */
export function evidenceCategory(type: string): 'source' | 'style' | 'behavior' | 'layout' {
  switch (type) {
    case 'framework-component':
    case 'source-map':
      return 'source'
    case 'css-selector-match':
    case 'css-module':
    case 'tailwind-utility':
    case 'inline-style':
    case 'inherited-style':
      return 'style'
    case 'event-handler':
      return 'behavior'
    case 'parent-component':
      return 'layout'
    default:
      return 'source'
  }
}

/** Maps EvidenceType to badge label and icon key */
export function badgeInfo(type: string): { label: string; icon: string; verified: boolean } {
  switch (type) {
    case 'framework-component':
      return { label: 'React fiber', icon: 'atom', verified: true }
    case 'source-map':
      return { label: 'source map', icon: 'crosshair', verified: true }
    case 'css-module':
      return { label: 'CSS module', icon: 'bracketsCurly', verified: true }
    case 'css-selector-match':
      return { label: 'selector match', icon: 'crosshair', verified: false }
    case 'event-handler':
      return { label: 'event listener', icon: 'cursorClick', verified: true }
    case 'parent-component':
      return { label: 'component tree', icon: 'treeStructure', verified: false }
    case 'tailwind-utility':
      return { label: 'Tailwind', icon: 'bracketsCurly', verified: true }
    case 'inline-style':
      return { label: 'inline style', icon: 'bracketsCurly', verified: false }
    default:
      return { label: type, icon: 'crosshair', verified: false }
  }
}
```

- [ ] **Step 2: Verify TypeScript compiles**

Run: `cd /Users/s3nik/Desktop/inspect-source-code && npx tsc --noEmit -p packages/vite-plugin/tsconfig.json`
Expected: No errors

- [ ] **Step 3: Commit**

```bash
git add packages/vite-plugin/src/icons.ts
git commit -m "feat: add Phosphor SVG icons and evidence category helpers"
```

---

### Task 2: Replace CSS Design System

**Files:**
- Modify: `packages/vite-plugin/src/plugin.ts:111-201` (the `createStyles()` function body)

- [ ] **Step 1: Replace the `createStyles` CSS string**

Replace the entire CSS inside `createStyles(shadow)` with the new design system. The function already injects a `<style>` element into the shadow root — keep that structure, replace only the CSS content.

New CSS (design tokens + tooltip classes):

```css
/* === Design Tokens === */
:host {
  --r-3: 3px; --r-5: 5px; --r-8: 8px; --r-13: 13px; --r-21: 21px;
  --bg: #FAFAFA; --surface: #F5F5F5;
  --border: #E5E5E5; --border-subtle: #EFEFEF;
  --text-1: #1A1A1A; --text-2: #404040; --text-3: #737373; --text-4: #A3A3A3;
  --accent: #FF4D00; --accent-text: #CC3D00;
  --accent-bg: rgba(255,77,0,0.06); --accent-border: rgba(255,77,0,0.20);
  --accent-glow: rgba(255,77,0,0.10);
  --react: #61DAFB; --react-text: #0A7EA4;
  --react-bg: rgba(97,218,251,0.08); --react-border: rgba(97,218,251,0.25);
  --c-source: #2196F3; --c-source-bg: rgba(33,150,243,0.06); --c-source-border: rgba(33,150,243,0.15);
  --c-style: #D6006E; --c-style-bg: rgba(214,0,110,0.06); --c-style-border: rgba(214,0,110,0.15);
  --c-behavior: #FF4D00; --c-behavior-bg: rgba(255,77,0,0.06); --c-behavior-border: rgba(255,77,0,0.15);
  --c-layout: #4A8A22; --c-layout-bg: rgba(74,138,34,0.06); --c-layout-border: rgba(74,138,34,0.15);
  --mono: 'SF Mono','Fira Code','JetBrains Mono','Cascadia Code',monospace;
  --ease: cubic-bezier(0.23,1,0.32,1);
  --lh: 20px;
}

/* === Toggle === */
.sl-toggle {
  position: fixed; bottom: 16px; right: 16px; z-index: 2147483647;
  width: 36px; height: 36px; border-radius: var(--r-8);
  background: var(--bg); border: 1px solid var(--border);
  cursor: pointer; font-size: 18px;
  display: flex; align-items: center; justify-content: center;
  box-shadow: 0 2px 8px rgba(0,0,0,0.08);
  transition: transform 160ms var(--ease);
}
.sl-toggle:active { transform: scale(0.95); }

/* === Highlight === */
.sl-highlight {
  position: fixed; z-index: 2147483646;
  border: 1.5px dashed var(--accent-border); background: var(--accent-bg);
  border-radius: var(--r-5); pointer-events: none;
  transition: all 0.1s var(--ease);
}

/* === Tooltip === */
.sl-tooltip {
  position: fixed; z-index: 2147483647; pointer-events: auto;
  font-family: var(--mono); font-size: 13px; line-height: var(--lh);
  background: var(--bg); border: 1px solid var(--border);
  border-radius: var(--r-21); color: var(--text-2);
  width: 488px; max-width: calc(100vw - 16px);
  box-shadow: 0 0 0 1px rgba(0,0,0,0.02), 0 2px 8px rgba(0,0,0,0.05), 0 12px 40px rgba(0,0,0,0.08);
  overflow: hidden; opacity: 0; transform: scale(0.97);
  transform-origin: top left;
  transition: opacity 200ms var(--ease), transform 200ms var(--ease);
}
.sl-tooltip.visible { opacity: 1; transform: scale(1); }

/* Identity */
.sl-id { display: flex; align-items: baseline; gap: 8px; padding: 14px 20px 12px; border-bottom: 1px solid var(--border-subtle); }
.sl-tag { font-size: 12px; color: var(--text-3); }
.sl-name { font-size: 18px; font-weight: 700; color: var(--text-1); letter-spacing: -0.02em; }
.sl-fw {
  margin-left: auto; font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em;
  color: var(--react-text); background: var(--react-bg); border: 1px solid var(--react-border);
  border-radius: var(--r-5); padding: 3px 10px; display: flex; align-items: center; gap: 5px;
}
.sl-fw svg { width: 12px; height: 12px; color: var(--react); }

/* AI Chat */
.sl-ai { margin: 12px; border: 1px solid var(--border); border-radius: var(--r-13); overflow: hidden; transition: border-color 200ms var(--ease), box-shadow 200ms var(--ease); }
.sl-ai:focus-within { border-color: var(--accent); box-shadow: 0 0 0 3px var(--accent-glow); }
.sl-ai-bar { display: flex; align-items: center; gap: 8px; padding: 10px 14px; }
.sl-ai-icon { width: 18px; height: 18px; color: var(--accent); opacity: 0.6; flex-shrink: 0; transition: opacity 160ms var(--ease); }
.sl-ai:focus-within .sl-ai-icon { opacity: 1; }
.sl-ai-input {
  flex: 1; background: transparent; border: none; font-family: var(--mono);
  font-size: 13px; line-height: var(--lh); color: var(--text-1); outline: none;
}
.sl-ai-input::placeholder { color: var(--text-4); }
.sl-ai-keys { display: flex; gap: 3px; flex-shrink: 0; }
.sl-kbd { font-size: 10px; font-weight: 600; color: var(--text-4); border: 1px solid var(--border); border-radius: var(--r-3); padding: 1px 6px; line-height: 18px; }
.sl-ai-resp {
  border-top: 1px solid var(--border-subtle); padding: 12px 14px;
  font-size: 12px; line-height: var(--lh); color: var(--text-2);
  background: var(--surface); display: none;
}
.sl-ai-resp.visible { display: block; }
.sl-ai-ref { font-size: 11px; color: var(--accent-text); background: var(--accent-bg); padding: 0 4px; border-radius: var(--r-3); border: 1px solid rgba(255,77,0,0.08); white-space: nowrap; }
.sl-ai-cursor { display: inline-block; width: 2px; height: 13px; background: var(--accent); margin-left: 1px; vertical-align: text-bottom; border-radius: 1px; animation: sl-blink 1s steps(1) infinite; }
@keyframes sl-blink { 50% { opacity: 0; } }

/* Sources header */
.sl-hdr { padding: 10px 20px 4px; display: flex; align-items: baseline; gap: 6px; }
.sl-hdr-label { font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.1em; color: var(--text-4); }
.sl-hdr-meta { font-size: 10px; color: var(--text-4); }

/* Evidence table */
.sl-table { padding: 4px 8px 8px; }
.sl-row {
  display: grid; grid-template-columns: 12px 24px 1fr 120px; grid-template-rows: var(--lh) var(--lh);
  gap: 0 8px; align-items: center; padding: 8px; border-radius: var(--r-8);
  cursor: pointer; transition: background 100ms var(--ease); min-height: 52px;
}
.sl-row:hover { background: var(--surface); }

/* Category dot */
.sl-dot { width: 8px; height: 8px; border-radius: 50%; grid-row: 1/3; align-self: center; }
.sl-dot.source { background: var(--c-source); } .sl-dot.style { background: var(--c-style); }
.sl-dot.behavior { background: var(--c-behavior); } .sl-dot.layout { background: var(--c-layout); }
.sl-dot.dim { opacity: 0.30; }

/* Row icon */
.sl-row-icon { width: 16px; height: 16px; color: var(--text-4); grid-row: 1/3; align-self: center; }

/* File + line */
.sl-file-line { grid-column: 3; grid-row: 1; display: flex; align-items: baseline; gap: 4px; font-size: 13px; line-height: var(--lh); overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.sl-file { font-weight: 700; color: var(--text-1); }
.sl-loc { font-size: 11px; color: var(--text-4); white-space: nowrap; }
.sl-prefix { color: var(--text-4); font-weight: 400; }

/* Path */
.sl-path { grid-column: 3; grid-row: 2; font-size: 11px; line-height: var(--lh); color: var(--text-4); overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }

/* Verification badge */
.sl-badge {
  grid-column: 4; grid-row: 1/3; justify-self: end; align-self: center;
  display: inline-flex; align-items: center; gap: 4px;
  font-size: 10px; font-weight: 600; padding: 3px 8px; border-radius: var(--r-5); white-space: nowrap;
}
.sl-badge svg { width: 12px; height: 12px; flex-shrink: 0; }
.sl-badge.source { color: var(--c-source); background: var(--c-source-bg); border: 1px solid var(--c-source-border); }
.sl-badge.style { color: var(--c-style); background: var(--c-style-bg); border: 1px solid var(--c-style-border); }
.sl-badge.behavior { color: var(--c-behavior); background: var(--c-behavior-bg); border: 1px solid var(--c-behavior-border); }
.sl-badge.layout { color: var(--c-layout); background: var(--c-layout-bg); border: 1px solid var(--c-layout-border); }
.sl-badge.traced { color: var(--text-3); background: rgba(0,0,0,0.02); border: 1px solid var(--border); }

/* Separator */
.sl-sep { height: 1px; background: var(--border-subtle); margin: 2px 20px; }

/* Footer */
.sl-foot { border-top: 1px solid var(--border-subtle); padding: 8px 20px; font-size: 11px; line-height: var(--lh); color: var(--text-4); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.sl-foot span { color: var(--text-3); }
```

- [ ] **Step 2: Verify the fixture app builds**

Run: `cd /Users/s3nik/Desktop/inspect-source-code && pnpm dev`
Expected: Dev server starts, no CSS parse errors in console

- [ ] **Step 3: Commit**

```bash
git add packages/vite-plugin/src/plugin.ts
git commit -m "feat: replace tooltip CSS with Billboard design system

Fibonacci radii (3/5/8/13/21), Billboard categorical colors,
Red Orange #FF4D00 accent, 4-column grid, 20px line-height rhythm."
```

---

### Task 3: Build New Tooltip DOM Structure

**Files:**
- Modify: `packages/vite-plugin/src/plugin.ts:283-290` (DOM creation in `init()`)

- [ ] **Step 1: Update tooltip DOM creation in `init()`**

Replace the simple `tooltip = document.createElement('div')` with a richer structure:

```javascript
// Create tooltip container
tooltip = document.createElement('div');
tooltip.className = 'sl-tooltip';

// AI input bar
const aiContainer = document.createElement('div');
aiContainer.className = 'sl-ai';
const aiBar = document.createElement('div');
aiBar.className = 'sl-ai-bar';
aiBar.innerHTML = '<span class="sl-ai-icon">' + ICONS.chat + '</span>';
const aiInput = document.createElement('input');
aiInput.className = 'sl-ai-input';
aiInput.type = 'text';
aiInput.placeholder = 'Ask about this element...';
aiBar.appendChild(aiInput);
aiBar.innerHTML += '<div class="sl-ai-keys"><span class="sl-kbd">Tab</span><span class="sl-kbd">↵</span></div>';
aiContainer.appendChild(aiBar);
const aiResp = document.createElement('div');
aiResp.className = 'sl-ai-resp';
aiContainer.appendChild(aiResp);

tooltip.appendChild(aiContainer);
shadow.appendChild(tooltip);

// Tab to focus AI input
tooltip.addEventListener('keydown', (e) => {
  if (e.key === 'Tab') {
    e.preventDefault();
    aiInput.focus();
  }
});

// Enter to submit question
aiInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && aiInput.value.trim()) {
    e.preventDefault();
    askAI(aiInput.value.trim(), currentResult);
    aiInput.value = '';
  }
  if (e.key === 'Escape') {
    aiInput.blur();
  }
});

// Prevent tooltip interactions from dismissing it
tooltip.addEventListener('mousedown', (e) => e.stopPropagation());
```

Note: `ICONS` is a constant object holding SVG strings, injected from icons.ts at the top of `getClientModule()`. `currentResult` is a module-level variable storing the latest `SourceLensResult`. `askAI` is defined in Task 5.

- [ ] **Step 2: Verify tooltip mounts in shadow DOM**

Run: `pnpm dev`, toggle overlay, hover an element.
Expected: Tooltip appears (unstyled content is OK at this point).

- [ ] **Step 3: Commit**

```bash
git add packages/vite-plugin/src/plugin.ts
git commit -m "feat: build new tooltip DOM with AI chat input bar"
```

---

### Task 4: Replace `renderTooltip()` with New Rendering

**Files:**
- Modify: `packages/vite-plugin/src/plugin.ts:391-446`

- [ ] **Step 1: Replace `renderTooltip` with the new grid renderer**

```javascript
function renderTooltip(result, rect) {
  if (!tooltip) return;
  currentResult = result;

  // Clear everything except the AI section
  const aiSection = tooltip.querySelector('.sl-ai');
  tooltip.innerHTML = '';

  // --- Identity row ---
  const tag = result.target?.tag || '?';
  const id = result.target?.id ? '#' + result.target.id : '';
  const name = result.direct?.[0]?.reason?.match(/"([^"]+)"/)?.[1] || '';
  const fw = result.meta?.framework || 'unknown';

  let idHtml = '<div class="sl-id">';
  idHtml += '<span class="sl-tag">&lt;' + tag + id + '&gt;</span>';
  if (name) idHtml += '<span class="sl-name">' + name + '</span>';
  if (fw !== 'unknown') {
    idHtml += '<span class="sl-fw">' + ICONS.reactAtom + ' ' + fw.toUpperCase() + '</span>';
  }
  idHtml += '</div>';
  tooltip.insertAdjacentHTML('beforeend', idHtml);

  // --- AI section (re-attach) ---
  if (aiSection) tooltip.appendChild(aiSection);

  // --- Sources ---
  const allSources = [
    ...(result.direct || []).map(s => ({ ...s, _cat: evidenceCategory(s.evidenceType) })),
    ...(result.styling || []).map(s => ({ ...s, _cat: evidenceCategory(s.evidenceType) })),
    ...(result.behavior || []).map(s => ({ ...s, _cat: evidenceCategory(s.evidenceType) })),
    ...(result.layout || []).map(s => ({ ...s, _cat: evidenceCategory(s.evidenceType) })),
  ];

  const fileSet = new Set(allSources.map(s => s.filePath));

  let html = '<div class="sl-hdr"><span class="sl-hdr-label">Sources</span>';
  html += '<span class="sl-hdr-meta">' + allSources.length + ' verified · ' + fileSet.size + ' files</span></div>';
  html += '<div class="sl-table">';

  let prevCategory = '';
  for (const s of allSources) {
    const cat = s._cat;
    const badge = badgeInfo(s.evidenceType);
    const fileName = s.filePath?.split('/').pop() || s.filePath || '?';
    const line = s.line ? ':' + s.line : '';
    const lineOf = s.line ? ' of ' + (s.totalLines || '?') : '';
    const dim = s.confidence < 0.5 ? ' dim' : '';
    const badgeClass = badge.verified ? cat : 'traced';

    // Separator between categories
    if (prevCategory && cat !== prevCategory &&
        (prevCategory === 'source' || prevCategory === 'style') &&
        (cat === 'behavior' || cat === 'layout')) {
      html += '<div class="sl-sep"></div>';
    }
    prevCategory = cat;

    // Row icon based on category
    const rowIcon = cat === 'source' ? ICONS.file
      : cat === 'style' ? ICONS.layers
      : cat === 'behavior' ? ICONS.zap
      : ICONS.layout;

    // Prefix (for behavior: "onClick →", for layout: "ParentName ›")
    let prefix = '';
    if (cat === 'behavior') {
      const eventName = s.reason?.split(' ')[0] || '';
      if (eventName) prefix = '<span class="sl-prefix">' + eventName + ' → </span>';
    } else if (cat === 'layout') {
      const parentName = s.reason?.match(/"([^"]+)"/)?.[1] || '';
      if (parentName) prefix = '<span class="sl-prefix">' + parentName + ' › </span>';
    }

    html += '<div class="sl-row" data-file="' + (s.filePath || '') + '" data-line="' + (s.line || 1) + '">';
    html += '<div class="sl-dot ' + cat + dim + '"></div>';
    html += '<span class="sl-row-icon">' + rowIcon + '</span>';
    html += '<div class="sl-file-line">' + prefix + '<span class="sl-file">' + fileName + '</span><span class="sl-loc">' + line + lineOf + '</span></div>';
    html += '<span class="sl-badge ' + badgeClass + '">' + ICONS[badge.icon] + ' ' + badge.label + '</span>';
    html += '<div class="sl-path">' + (s.filePath || '') + '</div>';
    html += '</div>';
  }

  if (allSources.length === 0) {
    html += '<div style="padding:12px 20px;color:var(--text-4)">No sources found</div>';
  }

  html += '</div>';

  // --- DOM breadcrumb ---
  const domPath = result.target?.domPath || '';
  const parts = domPath.split(' > ').slice(-5);
  html += '<div class="sl-foot">' + parts.map(p => '<span>' + p + '</span>').join(' › ') + '</div>';

  tooltip.insertAdjacentHTML('beforeend', html);

  // --- Click rows to open in editor ---
  tooltip.querySelectorAll('.sl-row').forEach(row => {
    row.addEventListener('click', () => {
      const file = row.getAttribute('data-file');
      const line = row.getAttribute('data-line');
      if (file) {
        fetch('/__source-lens/open', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ filePath: file, line: parseInt(line) }),
        });
      }
    });
  });

  // --- Position tooltip ---
  positionTooltip(rect);
}

function positionTooltip(rect) {
  const gap = 8;
  const tooltipHeight = tooltip.offsetHeight || 300;
  const tooltipWidth = 488;

  let top = rect.bottom + gap;
  if (top + tooltipHeight > window.innerHeight) {
    top = rect.top - tooltipHeight - gap;
  }
  if (top < 8) top = 8;

  let left = rect.left;
  if (left + tooltipWidth > window.innerWidth) {
    left = window.innerWidth - tooltipWidth - 8;
  }

  tooltip.style.top = Math.max(8, top) + 'px';
  tooltip.style.left = Math.max(8, left) + 'px';
  tooltip.classList.add('visible');
}
```

Note: `evidenceCategory` and `badgeInfo` functions from `icons.ts` are inlined into the client module string. `ICONS` is an object holding SVG string constants.

- [ ] **Step 2: Test with the fixture app**

Run: `pnpm dev`, open http://localhost:5173, toggle overlay, hover the buttons.
Expected: Full tooltip with identity row, AI chat bar, evidence grid with category dots + Phosphor badge icons + file paths, and DOM breadcrumb.

- [ ] **Step 3: Commit**

```bash
git add packages/vite-plugin/src/plugin.ts
git commit -m "feat: pixel-perfect tooltip rendering with Billboard grid

4-column evidence table, category-colored Phosphor badges,
verification labels, click-to-open-in-editor, DOM breadcrumb."
```

---

### Task 5: Add AI Chat Streaming Endpoint

**Files:**
- Modify: `packages/vite-plugin/src/server.ts`
- Modify: `packages/vite-plugin/src/plugin.ts` (add `askAI` function to client module)

- [ ] **Step 1: Add `/__source-lens/ask` SSE endpoint to server.ts**

Add this before the closing `return` of the middleware function:

```typescript
if (url === '/__source-lens/ask' && req.method === 'POST') {
  let body = ''
  req.on('data', (chunk: Buffer) => { body += chunk.toString() })
  req.on('end', async () => {
    try {
      const { question, result } = JSON.parse(body)

      // Set SSE headers
      res.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
      })

      // Build context from the SourceLensResult
      const sources = [
        ...(result.direct || []),
        ...(result.styling || []),
        ...(result.behavior || []),
        ...(result.layout || []),
      ]
      const context = sources.map((s: any) =>
        `${s.filePath}:${s.line || '?'} (${s.evidenceType}, confidence: ${s.confidence}): ${s.reason}`
      ).join('\n')

      const prompt = `You are Source Lens, a dev tool. The user is inspecting a <${result.target?.tag}> element (component: ${result.direct?.[0]?.reason?.match(/"([^"]+)"/)?.[1] || 'unknown'}).

Sources found:
${context}

Answer concisely (2-3 sentences max). Reference specific files and line numbers.

Question: ${question}`

      // For MVP: echo a formatted response (no LLM dependency yet)
      // TODO: integrate with Anthropic API when user configures API key
      const response = `This element is defined at ${sources[0]?.filePath || 'unknown'}:${sources[0]?.line || '?'}. ${sources.length} source files were found with evidence types: ${[...new Set(sources.map((s: any) => s.evidenceType))].join(', ')}.`

      // Stream character by character with small delays
      const chars = response.split('')
      for (let i = 0; i < chars.length; i++) {
        res.write(`data: ${JSON.stringify({ type: 'delta', content: chars[i] })}\n\n`)
      }
      res.write(`data: ${JSON.stringify({ type: 'done' })}\n\n`)
      res.end()
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unknown error'
      res.writeHead(500, { 'Content-Type': 'application/json' })
      res.end(JSON.stringify({ error: message }))
    }
  })
  return
}
```

- [ ] **Step 2: Add `askAI` client function to `getClientModule()`**

```javascript
async function askAI(question, result) {
  const aiResp = tooltip.querySelector('.sl-ai-resp');
  if (!aiResp) return;
  aiResp.classList.add('visible');
  aiResp.innerHTML = '<span class="sl-ai-cursor"></span>';

  try {
    const res = await fetch('/__source-lens/ask', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question, result }),
    });

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let text = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      const chunk = decoder.decode(value);
      const lines = chunk.split('\\n');
      for (const line of lines) {
        if (line.startsWith('data: ')) {
          try {
            const data = JSON.parse(line.slice(6));
            if (data.type === 'delta') {
              text += data.content;
              // Wrap code refs in styled spans
              const formatted = text.replace(
                /([\\w.-]+\\.(?:tsx?|jsx?|css|svelte|vue)(?::\\d+)?)/g,
                '<span class="sl-ai-ref">$1</span>'
              );
              aiResp.innerHTML = formatted + '<span class="sl-ai-cursor"></span>';
            }
            if (data.type === 'done') {
              const cursor = aiResp.querySelector('.sl-ai-cursor');
              if (cursor) cursor.remove();
            }
          } catch {}
        }
      }
    }
  } catch (err) {
    aiResp.innerHTML = '<span style="color:var(--text-4)">Could not reach AI</span>';
  }
}
```

- [ ] **Step 3: Test the AI chat**

Run: `pnpm dev`, hover a button, press Tab to focus AI input, type "What is this?", press Enter.
Expected: AI response area appears with streaming text.

- [ ] **Step 4: Commit**

```bash
git add packages/vite-plugin/src/server.ts packages/vite-plugin/src/plugin.ts
git commit -m "feat: add AI chat with SSE streaming in tooltip

Tab to focus, Enter to ask, streams response character by character.
MVP uses formatted echo — ready for Anthropic API integration."
```

---

### Task 6: Wire Icons into Client Module

**Files:**
- Modify: `packages/vite-plugin/src/plugin.ts` (top of `getClientModule()`)

- [ ] **Step 1: Inject icon SVGs and helper functions into the client module string**

At the top of the `getClientModule()` return string (after the `import` statement), add:

```javascript
const ICONS = {
  atom: '${icons.atom}',
  bracketsCurly: '${icons.bracketsCurly}',
  crosshair: '${icons.crosshair}',
  cursorClick: '${icons.cursorClick}',
  treeStructure: '${icons.treeStructure}',
  chat: '${icons.chat}',
  file: '${icons.file}',
  layers: '${icons.layers}',
  zap: '${icons.zap}',
  layout: '${icons.layout}',
  reactAtom: '${icons.reactAtom}',
};

function evidenceCategory(type) { /* ... inlined from icons.ts ... */ }
function badgeInfo(type) { /* ... inlined from icons.ts ... */ }
```

Import `icons`, `evidenceCategory`, and `badgeInfo` from `./icons.ts` at the top of `plugin.ts` (server-side) and inline their logic into the client string template.

- [ ] **Step 2: Add import to plugin.ts**

```typescript
import { icons, evidenceCategory, badgeInfo } from './icons'
```

- [ ] **Step 3: Verify everything renders**

Run: `pnpm dev`, hover elements.
Expected: Phosphor icons visible in badges, correct category colors.

- [ ] **Step 4: Commit**

```bash
git add packages/vite-plugin/src/plugin.ts
git commit -m "feat: wire Phosphor icons into client module"
```

---

### Task 7: Visual QA and Polish

**Files:**
- Modify: `packages/vite-plugin/src/plugin.ts` (minor CSS/rendering tweaks)

- [ ] **Step 1: Test positioning edge cases**

Open the fixture app, hover elements near:
- Bottom of viewport → tooltip should appear above
- Right edge → tooltip should shift left
- Top-left corner → tooltip stays within viewport

Fix any positioning bugs in `positionTooltip()`.

- [ ] **Step 2: Test AI chat interaction**

- Tab focuses input ✓
- Enter submits and shows response ✓
- Escape blurs input ✓
- Clicking inside tooltip doesn't dismiss it ✓
- Response area hides when hovering a new element ✓

- [ ] **Step 3: Test click-to-open**

Click a source row → file opens in configured editor (Zed by default).

- [ ] **Step 4: Verify no console errors**

Open browser DevTools, check for:
- No JS errors in console
- No CSS warnings
- Shadow DOM isolation working (no style leaks)

- [ ] **Step 5: Commit final polish**

```bash
git add -A
git commit -m "fix: tooltip positioning, interaction polish, edge case fixes"
```

---

### Task 8: Update `totalLines` in Data Model (Optional Enhancement)

**Files:**
- Modify: `packages/core/src/types.ts:28-37`
- Modify: `packages/core/src/gatherers/component.ts`

This is optional — the tooltip shows "of ?" when `totalLines` is unavailable. To populate it:

- [ ] **Step 1: Add `totalLines` to SourceCandidate**

```typescript
// In types.ts, add to SourceCandidate interface:
totalLines?: number  // total lines in the source file
```

- [ ] **Step 2: Populate in ComponentGatherer**

Read file line count when creating a `SourceCandidate`:

```typescript
import { readFileSync } from 'fs'

// After resolving filePath:
const absPath = path.resolve(context.root, candidate.filePath)
try {
  candidate.totalLines = readFileSync(absPath, 'utf-8').split('\n').length
} catch {}
```

- [ ] **Step 3: Commit**

```bash
git add packages/core/src/types.ts packages/core/src/gatherers/component.ts
git commit -m "feat: add totalLines to SourceCandidate for file context"
```
