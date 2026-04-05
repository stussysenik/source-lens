export interface ClientScriptOptions {
  editor?: string
  shortcut?: string
  floatingToggle?: boolean
  maxAncestorDepth?: number
  frameworks?: string[]
}

/**
 * The raw client-side JavaScript that powers Source Lens in the browser.
 *
 * This code handles:
 * - Icons (SVG strings)
 * - Evidence categorization helpers
 * - DOM evidence collector (`collectEvidence()`)
 * - Overlay UI (shadow DOM, toggle, highlight, tooltip)
 * - Tooltip rendering (`renderTooltip()`)
 * - AI question feature
 * - Copy / Pin / Save actions
 * - `init(options)` entry point
 *
 * It is stored as a template literal string because it runs in the browser,
 * not in Node — both the Vite plugin (virtual module) and the proxy
 * (HTML injection) need it as a plain JS string.
 */
const CLIENT_SOURCE = `
import { resolveElementInfo } from 'element-source';

// --- Icons ---
const ICONS = {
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
  svelte: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M20.4 4.8c-2.4-3.5-7.1-4.4-10.5-2L4.2 6.9A6.8 6.8 0 0 0 1.2 11a7 7 0 0 0 .7 4.5 6.8 6.8 0 0 0-1 3.6A7 7 0 0 0 3.6 24c2.4 3.5 7.1 4.4 10.5 2l5.7-4.1A6.8 6.8 0 0 0 22.8 18a7 7 0 0 0-.7-4.5 6.8 6.8 0 0 0 1-3.6 7 7 0 0 0-2.7-5.1Z" transform="scale(0.75) translate(4,0)"/></svg>',
  vue: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M2 3h3.5L12 14.5 18.5 3H22L12 21 2 3Zm5 0h3l2 3.5L14 3h3L12 13.5 7 3Z" opacity="0.7"/></svg>',
};

function evidenceCategory(type) {
  switch (type) {
    case 'framework-component':
    case 'source-map':
      return 'source';
    case 'css-selector-match':
    case 'css-module':
    case 'tailwind-utility':
    case 'inline-style':
    case 'inherited-style':
      return 'style';
    case 'event-handler':
      return 'behavior';
    case 'parent-component':
      return 'layout';
    default:
      return 'source';
  }
}

function badgeInfo(type, framework) {
  switch (type) {
    case 'framework-component': {
      var fwMap = {
        react:  { label: 'React fiber',   icon: 'atom' },
        svelte: { label: 'Svelte meta',   icon: 'svelte' },
        vue:    { label: 'Vue instance',  icon: 'vue' },
      };
      var fw = fwMap[framework] || { label: 'component', icon: 'atom' };
      return { label: fw.label, icon: fw.icon, verified: true };
    }
    case 'source-map':
      return { label: 'source map', icon: 'crosshair', verified: true };
    case 'css-module':
      return { label: 'CSS module', icon: 'bracketsCurly', verified: true };
    case 'css-selector-match':
      return { label: 'selector match', icon: 'crosshair', verified: false };
    case 'event-handler':
      return { label: 'event listener', icon: 'cursorClick', verified: true };
    case 'parent-component':
      return { label: 'component tree', icon: 'treeStructure', verified: false };
    case 'tailwind-utility':
      return { label: 'Tailwind', icon: 'bracketsCurly', verified: true };
    case 'inline-style':
      return { label: 'inline style', icon: 'bracketsCurly', verified: false };
    default:
      return { label: type, icon: 'crosshair', verified: false };
  }
}

// --- Overlay state ---
let active = false;
let currentTarget = null;
let tooltip = null;
let highlight = null;
let toggle = null;
let currentResult = null;
let pinned = false;

// --- DOM helpers ---
function createOverlayHost() {
  const host = document.createElement('source-lens-root');
  const shadow = host.attachShadow({ mode: 'open' });
  document.body.appendChild(host);
  return shadow;
}

function createStyles(shadow) {
  const style = document.createElement('style');
  style.textContent = \`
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
  --svelte: #FF3E00; --svelte-text: #CC3200;
  --svelte-bg: rgba(255,62,0,0.08); --svelte-border: rgba(255,62,0,0.25);
  --vue: #42B883; --vue-text: #2E7D5B;
  --vue-bg: rgba(66,184,131,0.08); --vue-border: rgba(66,184,131,0.25);
  --c-source: #2196F3; --c-source-bg: rgba(33,150,243,0.06); --c-source-border: rgba(33,150,243,0.15);
  --c-style: #D6006E; --c-style-bg: rgba(214,0,110,0.06); --c-style-border: rgba(214,0,110,0.15);
  --c-behavior: #FF4D00; --c-behavior-bg: rgba(255,77,0,0.06); --c-behavior-border: rgba(255,77,0,0.15);
  --c-layout: #4A8A22; --c-layout-bg: rgba(74,138,34,0.06); --c-layout-border: rgba(74,138,34,0.15);
  --mono: 'SF Mono','Fira Code','JetBrains Mono','Cascadia Code',monospace;
  --ease: cubic-bezier(0.23,1,0.32,1);
  --lh: 20px;
}
* { box-sizing: border-box; margin: 0; padding: 0; }
.sl-toggle {
  position: fixed; bottom: 16px; right: 16px; z-index: 2147483647;
  width: 36px; height: 36px; border-radius: var(--r-8);
  background: var(--bg); border: 1px solid var(--border);
  cursor: pointer; font-size: 18px;
  display: flex; align-items: center; justify-content: center;
  box-shadow: 0 2px 8px rgba(0,0,0,0.08);
  transition: transform 160ms var(--ease);
  user-select: none; opacity: 0.7;
}
.sl-toggle:hover { opacity: 1; }
.sl-toggle:active { transform: scale(0.95); }
.sl-toggle.active { opacity: 1; border-color: var(--accent-border); box-shadow: 0 0 0 2px var(--accent-glow); }
.sl-highlight {
  position: fixed; z-index: 2147483646; pointer-events: none;
  border: 1.5px dashed var(--accent-border); background: var(--accent-bg);
  border-radius: var(--r-5); transition: all 0.1s var(--ease);
}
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
.sl-id { display: flex; align-items: baseline; gap: 8px; padding: 14px 20px 12px; border-bottom: 1px solid var(--border-subtle); }
.sl-tag { font-size: 12px; color: var(--text-3); }
.sl-name { font-size: 18px; font-weight: 700; color: var(--text-1); letter-spacing: -0.02em; }
.sl-fw {
  margin-left: auto; font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em;
  border-radius: var(--r-5); padding: 3px 10px; display: flex; align-items: center; gap: 5px;
  color: var(--react-text); background: var(--react-bg); border: 1px solid var(--react-border);
}
.sl-fw svg { width: 12px; height: 12px; color: var(--react); }
.sl-fw.fw-svelte { color: var(--svelte-text); background: var(--svelte-bg); border-color: var(--svelte-border); }
.sl-fw.fw-svelte svg { color: var(--svelte); }
.sl-fw.fw-vue { color: var(--vue-text); background: var(--vue-bg); border-color: var(--vue-border); }
.sl-fw.fw-vue svg { color: var(--vue); }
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
.sl-hdr { padding: 10px 20px 4px; display: flex; align-items: baseline; gap: 6px; }
.sl-hdr-label { font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.1em; color: var(--text-4); }
.sl-hdr-meta { font-size: 10px; color: var(--text-4); }
.sl-table { padding: 4px 8px 8px; }
.sl-row {
  display: grid; grid-template-columns: 12px 24px 1fr 120px; grid-template-rows: var(--lh) var(--lh);
  gap: 0 8px; align-items: center; padding: 8px; border-radius: var(--r-8);
  cursor: pointer; transition: background 100ms var(--ease); min-height: 52px;
}
.sl-row:hover { background: var(--surface); }
.sl-dot { width: 8px; height: 8px; border-radius: 50%; grid-row: 1/3; align-self: center; }
.sl-dot.source { background: var(--c-source); } .sl-dot.style { background: var(--c-style); }
.sl-dot.behavior { background: var(--c-behavior); } .sl-dot.layout { background: var(--c-layout); }
.sl-dot.dim { opacity: 0.30; }
.sl-row-icon { width: 16px; height: 16px; color: var(--text-4); grid-row: 1/3; align-self: center; }
.sl-file-line { grid-column: 3; grid-row: 1; display: flex; align-items: baseline; gap: 4px; font-size: 13px; line-height: var(--lh); overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.sl-file { font-weight: 700; color: var(--text-1); }
.sl-loc { font-size: 11px; color: var(--text-4); white-space: nowrap; }
.sl-prefix { color: var(--text-4); font-weight: 400; }
.sl-path { grid-column: 3; grid-row: 2; font-size: 11px; line-height: var(--lh); color: var(--text-4); overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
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
.sl-sep { height: 1px; background: var(--border-subtle); margin: 2px 20px; }
.sl-foot { border-top: 1px solid var(--border-subtle); padding: 8px 20px; font-size: 11px; line-height: var(--lh); color: var(--text-4); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.sl-foot span { color: var(--text-3); }
.sl-actions { display: flex; gap: 4px; padding: 6px 12px; border-top: 1px solid var(--border-subtle); }
.sl-action {
  font-family: var(--mono); font-size: 10px; font-weight: 600; color: var(--text-3);
  background: transparent; border: 1px solid var(--border); border-radius: var(--r-5);
  padding: 3px 10px; cursor: pointer; display: flex; align-items: center; gap: 4px;
  transition: color 100ms var(--ease), border-color 100ms var(--ease), background 100ms var(--ease);
}
.sl-action:hover { color: var(--text-1); border-color: var(--text-4); background: var(--surface); }
.sl-action:active { transform: scale(0.97); }
.sl-action svg { width: 11px; height: 11px; }
.sl-action.copied { color: #16a34a; border-color: rgba(22,163,74,0.3); }
.sl-pinned { border-color: var(--accent-border) !important; box-shadow: 0 0 0 2px var(--accent-glow); }
  \`;
  shadow.appendChild(style);
}

// --- Collector ---
function collectEvidence(el) {
  const rect = el.getBoundingClientRect();
  const classes = Array.from(el.classList || []);

  // DOM path
  const parts = [];
  let node = el;
  while (node && node !== document.documentElement) {
    let part = node.tagName?.toLowerCase() || '';
    if (node.id) part += '#' + node.id;
    else if (node.classList?.length) part += '.' + Array.from(node.classList).join('.');
    parts.unshift(part);
    node = node.parentElement;
  }
  parts.unshift('html');

  // Ancestors
  const ancestors = [];
  let parent = el.parentElement;
  let depth = 0;
  while (parent && depth < 10) {
    ancestors.push({
      tag: parent.tagName?.toLowerCase() || '',
      id: parent.id || null,
      classes: Array.from(parent.classList || []),
      component: null,
      depth: depth + 1,
    });
    parent = parent.parentElement;
    depth++;
  }

  return {
    tag: el.tagName?.toLowerCase() || '',
    id: el.id || null,
    classes,
    attributes: {},
    domPath: parts.join(' > '),
    boundingBox: { x: rect.x, y: rect.y, width: rect.width, height: rect.height },
    textSnippet: el.textContent?.slice(0, 80)?.trim() || null,
    role: el.getAttribute('role'),
    accessibleName: el.getAttribute('aria-label') || el.title || null,
    component: null,
    computedStyles: {},
    matchedClasses: classes,
    inlineStyles: el.style?.cssText ? { raw: el.style.cssText } : null,
    cssModuleHashes: classes.filter(c => /^[a-zA-Z_][\\w-]*_[a-zA-Z0-9]{5,8}$/.test(c)),
    eventListeners: [],
    ancestors,
    detectedFramework: 'unknown',
  };
}

// --- Main logic ---
let shadow = null;

export function init(options) {
  shadow = createOverlayHost();
  createStyles(shadow);

  // Toggle button
  toggle = document.createElement('div');
  toggle.className = 'sl-toggle';
  toggle.innerHTML = '\\u{1F50D}';
  toggle.title = 'Source Lens (Ctrl+Shift+L)';
  shadow.appendChild(toggle);

  // Highlight overlay
  highlight = document.createElement('div');
  highlight.className = 'sl-highlight';
  highlight.style.display = 'none';
  shadow.appendChild(highlight);

  // Tooltip
  tooltip = document.createElement('div');
  tooltip.className = 'sl-tooltip';

  // AI input bar
  const aiContainer = document.createElement('div');
  aiContainer.className = 'sl-ai';
  const aiBar = document.createElement('div');
  aiBar.className = 'sl-ai-bar';
  const aiIconSpan = document.createElement('span');
  aiIconSpan.className = 'sl-ai-icon';
  aiIconSpan.innerHTML = ICONS.chat;
  aiBar.appendChild(aiIconSpan);
  const aiInput = document.createElement('input');
  aiInput.className = 'sl-ai-input';
  aiInput.type = 'text';
  aiInput.placeholder = 'Ask about this element...';
  aiBar.appendChild(aiInput);
  const aiKeys = document.createElement('div');
  aiKeys.className = 'sl-ai-keys';
  aiKeys.innerHTML = '<span class="sl-kbd">Tab</span><span class="sl-kbd">\\u21B5</span>';
  aiBar.appendChild(aiKeys);
  aiContainer.appendChild(aiBar);
  const aiResp = document.createElement('div');
  aiResp.className = 'sl-ai-resp';
  aiContainer.appendChild(aiResp);

  shadow.appendChild(tooltip);

  // Tooltip keyboard shortcuts
  tooltip.addEventListener('keydown', (e) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      aiInput.focus();
    }
  });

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

  // Prevent tooltip clicks from dismissing
  tooltip.addEventListener('mousedown', (e) => e.stopPropagation());

  // Toggle handler
  toggle.addEventListener('click', () => {
    active = !active;
    toggle.classList.toggle('active', active);
    if (!active) {
      highlight.style.display = 'none';
      tooltip.classList.remove('visible');
      pinned = false;
      tooltip.classList.remove('sl-pinned');
    }
  });

  // Keyboard shortcut
  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'l') {
      e.preventDefault();
      active = !active;
      toggle.classList.toggle('active', active);
      if (!active) {
        highlight.style.display = 'none';
        tooltip.classList.remove('visible');
      }
    }
  });

  // Hover handler
  let debounceTimer = null;
  document.addEventListener('mousemove', (e) => {
    if (!active || pinned) return;

    // Don't inspect our own overlay
    const path = e.composedPath();
    if (path.some(n => n instanceof HTMLElement && n.tagName === 'SOURCE-LENS-ROOT')) return;

    const el = document.elementFromPoint(e.clientX, e.clientY);
    if (!el || el === currentTarget) return;
    currentTarget = el;

    // Position highlight
    const rect = el.getBoundingClientRect();
    highlight.style.display = 'block';
    highlight.style.top = rect.top + 'px';
    highlight.style.left = rect.left + 'px';
    highlight.style.width = rect.width + 'px';
    highlight.style.height = rect.height + 'px';

    // Debounce resolve
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => resolveAndShow(el, rect), 30);
  });

  document.addEventListener('mouseleave', () => {
    if (!active) return;
    highlight.style.display = 'none';
    tooltip.classList.remove('visible');
    currentTarget = null;
  });
}

async function resolveAndShow(el, rect) {
  try {
    // Collect browser-side evidence
    const evidence = collectEvidence(el);

    // Resolve component info via element-source
    var info = await resolveElementInfo(el);

    // Fallback: if no source found, walk down to nearest child with source info.
    // This handles elements like <body>, <html>, wrapper divs that aren't
    // generated by a framework component (e.g. app.html in SvelteKit).
    if (!info || !info.source) {
      var candidate = el.firstElementChild;
      var depth = 0;
      while (candidate && depth < 5) {
        if (candidate.tagName !== 'SCRIPT' && candidate.tagName !== 'STYLE' && candidate.tagName !== 'SOURCE-LENS-ROOT') {
          var childInfo = await resolveElementInfo(candidate);
          if (childInfo && childInfo.source) {
            info = childInfo;
            break;
          }
          // Try this child's first child
          if (candidate.firstElementChild) {
            candidate = candidate.firstElementChild;
            depth++;
            continue;
          }
        }
        candidate = candidate.nextElementSibling;
      }
    }

    if (info) {
      evidence.component = {
        name: info.componentName,
        filePath: info.source?.filePath || null,
        line: info.source?.lineNumber || null,
        column: info.source?.columnNumber || null,
        stack: (info.stack || []).map(f => ({
          componentName: f.componentName,
          filePath: f.filePath,
          line: f.lineNumber,
          column: f.columnNumber,
        })),
      };
    }

    // Detect framework — check the element and its children
    {
      var detectEl = el;
      if (detectEl.__reactFiber$ || Object.keys(detectEl).some(k => k.startsWith('__reactFiber$'))) {
        evidence.detectedFramework = 'react';
      } else if (detectEl.__svelte_meta !== undefined) {
        evidence.detectedFramework = 'svelte';
      } else if (detectEl.__vueParentComponent) {
        evidence.detectedFramework = 'vue';
      } else {
        // Walk children to detect framework
        var child = detectEl.firstElementChild;
        while (child) {
          if (child.__svelte_meta !== undefined) { evidence.detectedFramework = 'svelte'; break; }
          if (child.__reactFiber$ || Object.keys(child).some(k => k.startsWith('__reactFiber$'))) { evidence.detectedFramework = 'react'; break; }
          if (child.__vueParentComponent) { evidence.detectedFramework = 'vue'; break; }
          child = child.nextElementSibling;
        }
      }

    // POST to server for full resolution
    const res = await fetch('/__source-lens/resolve', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(evidence),
    });
    const result = await res.json();

    // Render tooltip
    renderTooltip(result, rect);
  } catch (err) {
    console.warn('[source-lens] resolve failed:', err);
  }
}

function renderTooltip(result, rect) {
  if (!tooltip) return;
  currentResult = result;

  // Save and detach AI section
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
    var fwIcon = ICONS[fw] || ICONS.reactAtom;
    idHtml += '<span class="sl-fw fw-' + fw + '">' + fwIcon + ' ' + fw.toUpperCase() + '</span>';
  }
  idHtml += '</div>';
  tooltip.insertAdjacentHTML('beforeend', idHtml);

  // --- Re-attach AI section ---
  if (aiSection) {
    tooltip.appendChild(aiSection);
    // Hide previous response when hovering new element
    const resp = aiSection.querySelector('.sl-ai-resp');
    if (resp) resp.classList.remove('visible');
  }

  // --- Sources ---
  const allSources = [
    ...(result.direct || []).map(function(s) { return Object.assign({}, s, { _cat: evidenceCategory(s.evidenceType) }); }),
    ...(result.styling || []).map(function(s) { return Object.assign({}, s, { _cat: evidenceCategory(s.evidenceType) }); }),
    ...(result.behavior || []).map(function(s) { return Object.assign({}, s, { _cat: evidenceCategory(s.evidenceType) }); }),
    ...(result.layout || []).map(function(s) { return Object.assign({}, s, { _cat: evidenceCategory(s.evidenceType) }); }),
  ];

  const fileSet = new Set(allSources.map(function(s) { return s.filePath; }));

  let html = '<div class="sl-hdr"><span class="sl-hdr-label">Sources</span>';
  html += '<span class="sl-hdr-meta">' + allSources.length + ' verified \\u00B7 ' + fileSet.size + ' files</span></div>';
  html += '<div class="sl-table">';

  let prevCat = '';
  for (const s of allSources) {
    const cat = s._cat;
    const badge = badgeInfo(s.evidenceType, fw);
    const fileName = s.filePath ? s.filePath.split('/').pop() : '?';
    const line = s.line ? ':' + s.line : '';
    const dim = s.confidence < 0.5 ? ' dim' : '';
    const badgeClass = badge.verified ? cat : 'traced';

    // Separator between major groups
    if (prevCat && cat !== prevCat && (prevCat === 'source' || prevCat === 'style') && (cat === 'behavior' || cat === 'layout')) {
      html += '<div class="sl-sep"></div>';
    }
    prevCat = cat;

    const rowIcon = cat === 'source' ? ICONS.file : cat === 'style' ? ICONS.layers : cat === 'behavior' ? ICONS.zap : ICONS.layout;

    let prefix = '';
    if (cat === 'behavior') {
      const ev = s.reason ? s.reason.split(' ')[0] : '';
      if (ev) prefix = '<span class="sl-prefix">' + ev + ' \\u2192 </span>';
    } else if (cat === 'layout') {
      const pn = s.reason ? (s.reason.match(/"([^"]+)"/) || [])[1] : '';
      if (pn) prefix = '<span class="sl-prefix">' + pn + ' \\u203A </span>';
    }

    html += '<div class="sl-row" data-file="' + (s.filePath || '') + '" data-line="' + (s.line || 1) + '">';
    html += '<div class="sl-dot ' + cat + dim + '"></div>';
    html += '<span class="sl-row-icon">' + rowIcon + '</span>';
    html += '<div class="sl-file-line">' + prefix + '<span class="sl-file">' + fileName + '</span><span class="sl-loc">' + line + '</span></div>';
    html += '<span class="sl-badge ' + badgeClass + '">' + ICONS[badge.icon] + ' ' + badge.label + '</span>';
    html += '<div class="sl-path">' + (s.filePath || '') + '</div>';
    html += '</div>';
  }

  if (allSources.length === 0) {
    html += '<div style="padding:12px 20px;color:var(--text-4)">No sources found</div>';
  }

  html += '</div>';

  // DOM breadcrumb
  const domPath = result.target?.domPath || '';
  const parts = domPath.split(' > ').slice(-5);
  html += '<div class="sl-foot">' + parts.map(function(p) { return '<span>' + p + '</span>'; }).join(' \\u203A ') + '</div>';

  // Action bar: Copy, Pin, Save
  html += '<div class="sl-actions">';
  html += '<button class="sl-action" data-action="copy"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>Copy</button>';
  html += '<button class="sl-action" data-action="pin"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 17v5"/><path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"/></svg>' + (pinned ? 'Unpin' : 'Pin') + '</button>';
  html += '<button class="sl-action" data-action="save"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>Save</button>';
  html += '</div>';

  tooltip.insertAdjacentHTML('beforeend', html);

  // Click rows to open in editor
  tooltip.querySelectorAll('.sl-row').forEach(function(row) {
    row.addEventListener('click', function() {
      const file = row.getAttribute('data-file');
      const ln = row.getAttribute('data-line');
      if (file) {
        fetch('/__source-lens/open', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ filePath: file, line: parseInt(ln) }),
        });
      }
    });
  });

  // Action bar handlers
  tooltip.querySelectorAll('.sl-action').forEach(function(btn) {
    btn.addEventListener('click', function(e) {
      e.stopPropagation();
      var action = btn.getAttribute('data-action');

      if (action === 'copy') {
        var text = formatResultForCopy(result);
        navigator.clipboard.writeText(text).then(function() {
          btn.classList.add('copied');
          btn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>Copied';
          setTimeout(function() {
            btn.classList.remove('copied');
            btn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>Copy';
          }, 1500);
        });
      }

      if (action === 'pin') {
        pinned = !pinned;
        tooltip.classList.toggle('sl-pinned', pinned);
        btn.innerHTML = pinned
          ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 17v5"/><path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"/></svg>Unpin'
          : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 17v5"/><path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"/></svg>Pin';
      }

      if (action === 'save') {
        fetch('/__source-lens/save', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ result: result, timestamp: Date.now() }),
        }).then(function() {
          btn.classList.add('copied');
          btn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>Saved';
          setTimeout(function() {
            btn.classList.remove('copied');
            btn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>Save';
          }, 1500);
        });
      }
    });
  });

  // Position
  positionTooltip(rect);
}

function formatResultForCopy(result) {
  var lines = [];
  var tag = result.target?.tag || '?';
  var id = result.target?.id ? '#' + result.target.id : '';
  var name = result.direct?.[0]?.reason?.match(/"([^"]+)"/)?.[1] || '';
  var fw = result.meta?.framework || 'unknown';
  lines.push('# ' + (name || tag) + ' <' + tag + id + '>' + (fw !== 'unknown' ? ' (' + fw + ')' : ''));
  lines.push('');

  var allSources = [].concat(result.direct || [], result.styling || [], result.behavior || [], result.layout || []);
  for (var i = 0; i < allSources.length; i++) {
    var s = allSources[i];
    var badge = badgeInfo(s.evidenceType);
    var fileName = s.filePath ? s.filePath.split('/').pop() : '?';
    var line = s.line ? ':' + s.line : '';
    var check = badge.verified ? '\\u2713' : '\\u2022';
    lines.push(check + ' ' + fileName + line + ' \\u2014 ' + badge.label + ' (' + s.filePath + ')');
  }

  lines.push('');
  lines.push('DOM: ' + (result.target?.domPath || ''));
  lines.push('Inspected: ' + new Date().toISOString());
  return lines.join('\\n');
}

function positionTooltip(rect) {
  const gap = 8;
  const th = tooltip.offsetHeight || 300;
  const tw = 488;

  let top = rect.bottom + gap;
  if (top + th > window.innerHeight) top = rect.top - th - gap;
  if (top < 8) top = 8;

  let left = rect.left;
  if (left + tw > window.innerWidth) left = window.innerWidth - tw - 8;

  tooltip.style.top = Math.max(8, top) + 'px';
  tooltip.style.left = Math.max(8, left) + 'px';
  tooltip.classList.add('visible');
}

async function askAI(question, result) {
  const aiResp = tooltip.querySelector('.sl-ai-resp');
  if (!aiResp || !result) return;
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
          } catch(e) {}
        }
      }
    }
  } catch (err) {
    aiResp.innerHTML = '<span style="color:var(--text-4)">Could not reach AI</span>';
  }
}
`

/**
 * Get client as ES module source (for Vite virtual module).
 * Exports: { init }
 */
export function getClientModuleSource(): string {
  return CLIENT_SOURCE
}

/**
 * Get client as IIFE string (for proxy script injection).
 * Self-executing, calls init() with provided options.
 */
export function getClientIIFEScript(options?: ClientScriptOptions): string {
  return `(function(){${CLIENT_SOURCE}\ninit(${JSON.stringify(options || {})});})()`
}
