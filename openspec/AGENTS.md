# OpenSpec — Source Lens

## Project Overview

Source Lens is a local dev companion that maps live DOM back to original source files with evidence. Built as a Vite plugin with a Solid.js overlay, it surfaces component ownership, style provenance, event handlers, and layout ancestry for any hovered element.

## Spec Location

- **Design spec:** `docs/superpowers/specs/2026-04-04-source-lens-design.md`
- **Vision:** `VISION.md`
- **Tech stack:** `TECHSTACK.md`
- **README:** `README.md`

## How to Create a Change Proposal

1. Create a new file in `openspec/proposals/` named `YYYY-MM-DD-<topic>.md`
2. Include: problem statement, proposed change, affected files, acceptance criteria
3. Reference the design spec sections that are impacted
4. Get approval before implementing

## How to Apply a Change

1. Implement the approved proposal
2. Update the design spec if architecture changed
3. Update README if user-facing behavior changed
4. Update TECHSTACK.md if stack changed
5. Run full test suite
6. Mark proposal as applied

## Project Guidelines

- **Evidence over guesses** — every source attribution must cite why
- **Runtime truth first** — what the browser computed, not what code might do
- **Confidence is honest** — uncertain = labeled uncertain
- **Performance budget** — hover tooltip < 100ms, panel < 300ms
- **Small testable modules** — gatherer/audit separation
- **No framework lock-in in core** — adapters are explicit and replaceable
