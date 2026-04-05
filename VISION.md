# Source Lens — Vision

## Table of Contents

- [One-Liner](#one-liner)
- [Problem](#problem)
- [Solution](#solution)
- [Who Is This For](#who-is-this-for)
- [Design Principles](#design-principles)
- [What Success Looks Like](#what-success-looks-like)
- [What This Is Not](#what-this-is-not)
- [Roadmap Shape](#roadmap-shape)

---

## One-Liner

Hover any element on a web page. See every source file targeting it — component, styles, handlers, layout — ranked by evidence.

## Problem

Frontend code is layered. A single button on screen might be:
- Defined in a React/Svelte/Vue component
- Styled by a CSS module, Tailwind utilities, and inherited global styles
- Wired to an event handler in a different file
- Wrapped by a layout component two levels up
- Bundled through Vite with source maps pointing elsewhere

Existing tools answer narrow questions: "which component rendered this?" (React DevTools), "which CSS rules apply?" (browser inspector), "where is this file?" (Cmd+click in editor). None answer the full question: **"what source code is targeting this exact UI region?"**

Developers context-switch between 3-5 tools to reconstruct the full picture. This is slow, error-prone, and breaks flow.

## Solution

Source Lens is a local dev companion that maps live DOM back to original source files with evidence. On hover, it surfaces a ranked evidence card showing:

1. **Component ownership** — which file defines this element
2. **Style provenance** — every CSS source affecting this element (modules, utilities, globals, inherited)
3. **Behavior sources** — event handlers and their originating files
4. **Layout ancestry** — parent wrappers and layout components
5. **Confidence scores** — how certain each attribution is, and why

It uses runtime evidence (not static guesses), resolves through source maps, and distinguishes direct ownership from indirect influence.

## Who Is This For

- Frontend developers who work across component files, stylesheets, and bundler configs daily
- Staff/senior engineers debugging unfamiliar codebases
- Designers who write code and need to locate the right file to change
- Anyone who has ever asked "where is this styled?" and spent 10 minutes finding the answer

## Design Principles

1. **Evidence over guesses** — every result cites why it was included. No magic.
2. **Runtime truth first** — what the browser actually computed, not what the code might do.
3. **Confidence is honest** — uncertain matches are labeled uncertain. Never fake certainty.
4. **Speed matters** — hover preview must feel instant (<100ms target). Deep analysis on lock.
5. **Local first** — runs on your machine, reads your files, no network dependency.
6. **Framework agnostic core** — adapters for React/Svelte/Vue, but the engine doesn't assume one.
7. **Progressive disclosure** — tooltip for quick glance, panel for full evidence.
8. **Principle of least resistance** — one command to start, obvious activation, no config ceremony.

## What Success Looks Like

A developer hovers a button on their local dev page. Within 100ms, a tooltip shows:
- `LoginButton.svelte:24` (component owner)
- `auth.module.css:12` + `text-sm font-medium` (style sources)
- `handleSubmit → auth.ts:45` (behavior)

They click to lock the element. A panel expands showing the full evidence chain: 8 contributing files, ranked by confidence, each with a "why" explanation and a click-to-open-in-Zed action.

Total time from "what targets this?" to "I'm editing the right file": under 5 seconds.

## What This Is Not

- Not a browser extension (for now) — it's a Vite plugin
- Not a production monitoring tool — local dev only
- Not an AI-powered guessing engine — evidence-based, deterministic
- Not a replacement for DevTools — a complement that answers a different question
- Not framework-locked — works across React, Svelte, Vue from the same interface

## Roadmap Shape

| Phase | Focus |
|-------|-------|
| **MVP** | React + Svelte + Vue via element-source. Full evidence card. Vite plugin. |
| **v0.2** | CSS provenance depth (Tailwind, CSS modules, design tokens). Performance hooks. |
| **v0.3** | Diff mode (compare two regions). Test/story association. |
| **v0.4** | Production source-map support. Chrome extension surface. |
| **Future** | Open source. Community framework adapters. Editor plugins. |
