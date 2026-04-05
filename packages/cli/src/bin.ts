#!/usr/bin/env node

/**
 * Source Lens CLI
 *
 * Usage:
 *   npx source-lens <target-url>          Start proxy for a specific URL
 *   npx source-lens --discover            Scan for running dev servers
 *   npx source-lens --help                Show help
 *
 * Options:
 *   --port <number>     Proxy port (default: 9876)
 *   --editor <name>     Editor: zed, vscode, cursor (default: zed)
 *   --no-open           Don't auto-open browser
 */

import { createSourceLensProxy } from '@source-lens/proxy'
import { discoverServers } from './discover'

interface CLIOptions {
  target: string | null
  port: number
  editor: string
  open: boolean
  discover: boolean
}

function parseArgs(args: string[]): CLIOptions {
  const opts: CLIOptions = {
    target: null,
    port: 9876,
    editor: 'zed',
    open: true,
    discover: false,
  }

  for (let i = 0; i < args.length; i++) {
    const arg = args[i]
    if (arg === '--help' || arg === '-h') {
      printHelp()
      process.exit(0)
    }
    if (arg === '--discover') {
      opts.discover = true
      continue
    }
    if (arg === '--port' && args[i + 1]) {
      opts.port = parseInt(args[++i], 10)
      continue
    }
    if (arg === '--editor' && args[i + 1]) {
      opts.editor = args[++i]
      continue
    }
    if (arg === '--no-open') {
      opts.open = false
      continue
    }
    // Positional: treat as target URL
    if (!arg.startsWith('--') && !opts.target) {
      // Add protocol if missing
      opts.target = arg.startsWith('http') ? arg : `http://${arg}`
    }
  }

  return opts
}

function printHelp() {
  console.log(`
  source-lens -- Inspect any localhost app

  Usage:
    source-lens <url>              Proxy a running dev server
    source-lens --discover         Find running dev servers

  Options:
    --port <number>    Proxy port (default: 9876)
    --editor <name>    zed, vscode, cursor (default: zed)
    --no-open          Don't open browser automatically
    --help             Show this help

  Examples:
    source-lens http://localhost:3000
    source-lens localhost:5173
    source-lens portfolio.localhost:1355
`)
}

async function main() {
  const args = process.argv.slice(2)
  const opts = parseArgs(args)

  if (opts.discover) {
    console.log('\n  \uD83D\uDD0D Scanning for dev servers...\n')
    const servers = await discoverServers()
    if (servers.length === 0) {
      console.log('  No dev servers found on common ports.\n')
      process.exit(0)
    }
    console.log('  Found:')
    for (const s of servers) {
      console.log(`    ${s.url}  ${s.title ? `-- ${s.title}` : ''}`)
    }
    console.log()
    process.exit(0)
  }

  if (!opts.target) {
    console.error('  Error: No target URL provided.\n  Run `source-lens --help` for usage.\n')
    process.exit(1)
  }

  try {
    const proxy = await createSourceLensProxy({
      target: opts.target,
      port: opts.port,
      editor: opts.editor,
    })

    console.log(`
  ┌─────────────────────────────────────────┐
  │  Source Lens                             │
  │                                         │
  │  Proxy:   ${proxy.url.padEnd(30)}│
  │  Target:  ${opts.target.padEnd(30)}│
  │  Editor:  ${opts.editor.padEnd(30)}│
  │                                         │
  │  Press Ctrl+C to stop                   │
  └─────────────────────────────────────────┘
`)

    if (opts.open) {
      // Open browser (macOS: open, Linux: xdg-open, Windows: start)
      const { exec } = await import('node:child_process')
      const platform = process.platform
      const cmd = platform === 'darwin' ? 'open' : platform === 'win32' ? 'start' : 'xdg-open'
      exec(`${cmd} ${proxy.url}`)
    }

    // Graceful shutdown
    const shutdown = async () => {
      console.log('\n  Shutting down...')
      await proxy.close()
      process.exit(0)
    }

    process.on('SIGINT', shutdown)
    process.on('SIGTERM', shutdown)

  } catch (err) {
    console.error(`  Error: ${err instanceof Error ? err.message : err}`)
    process.exit(1)
  }
}

main()
