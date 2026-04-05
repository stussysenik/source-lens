/**
 * Bundle the Source Lens CLI into a single distributable file.
 *
 * Uses esbuild to inline all workspace packages (@source-lens/proxy,
 * @source-lens/core) so the published npm package is self-contained.
 *
 * Runtime npm dependencies (element-source, http-proxy, source-map-js)
 * are kept external — they live in node_modules and are resolved at runtime.
 */

import { build } from 'esbuild'

const shared = {
  bundle: true,
  platform: 'node',
  target: 'node20',
  format: 'esm',
  sourcemap: true,
  // Keep runtime deps external — they must be installed via package.json dependencies.
  // Everything from @source-lens/* (workspace packages) gets inlined.
  external: [
    'element-source',
    'http-proxy',
    'source-map-js',
  ],
}

// Bundle the CLI entry point (bin.ts)
// The shebang (#!/usr/bin/env node) is preserved from src/bin.ts by esbuild.
await build({
  ...shared,
  entryPoints: ['src/bin.ts'],
  outfile: 'dist/bin.js',
})

// Bundle the library entry point (index.ts)
await build({
  ...shared,
  entryPoints: ['src/index.ts'],
  outfile: 'dist/index.js',
})

console.log('Built dist/bin.js and dist/index.js')
