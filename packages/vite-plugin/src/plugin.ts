import type { Plugin, ViteDevServer } from 'vite'
import { createRequire } from 'node:module'
import { getClientModuleSource } from '@source-lens/core'
import { createSourceLensServer } from './server'

const require = createRequire(import.meta.url)

export interface SourceLensOptions {
  editor?: 'zed' | 'vscode' | 'cursor'
  shortcut?: string             // default: 'ctrl+shift+l'
  floatingToggle?: boolean      // default: true
  maxAncestorDepth?: number     // default: 10
  frameworks?: ('react' | 'svelte' | 'vue')[]
}

const defaultOptions: Required<SourceLensOptions> = {
  editor: 'zed',
  shortcut: 'ctrl+shift+l',
  floatingToggle: true,
  maxAncestorDepth: 10,
  frameworks: ['react', 'svelte', 'vue'],
}

export function sourceLens(options: SourceLensOptions = {}): Plugin {
  const opts = { ...defaultOptions, ...options }
  let server: ViteDevServer

  return {
    name: 'source-lens',
    apply: 'serve', // dev mode only

    config() {
      // Resolve element-source and bippy from the plugin's own node_modules
      // so consuming projects don't need to install them directly.
      // require.resolve gives the main entry file — that's exactly what we alias.
      const elementSourceEntry = require.resolve('element-source')
      const bippyHookEntry = require.resolve('bippy/install-hook-only')

      return {
        resolve: {
          alias: {
            'element-source': elementSourceEntry,
            'bippy/install-hook-only': bippyHookEntry,
          },
        },
      }
    },

    configureServer(srv) {
      server = srv
      createSourceLensServer(srv, opts)
    },

    transformIndexHtml() {
      return [
        // Safety: ensure bippy hook exists before React loads.
        // In Vite dev mode React Refresh usually handles this,
        // but this guarantees coverage.
        {
          tag: 'script',
          attrs: { type: 'module' },
          children: `import 'bippy/install-hook-only';`,
          injectTo: 'head-prepend' as const,
        },
        // Main client: collector + overlay init. Loads after page.
        {
          tag: 'script',
          attrs: { type: 'module' },
          children: `import { init } from '/@source-lens/client.js';\ninit(${JSON.stringify(opts)});`,
          injectTo: 'body' as const,
        },
      ]
    },

    resolveId(id) {
      if (id === '/@source-lens/client.js') {
        return '\0source-lens:client'
      }
    },

    load(id) {
      if (id === '\0source-lens:client') {
        // Return the client module source. We inline the collector + overlay init.
        return getClientModuleSource()
      }
    },
  }
}
