/**
 * API endpoint handlers for Source Lens proxy mode.
 *
 * These mirror the endpoints from the Vite plugin's server.ts but work
 * standalone with raw Node HTTP. The proxy intercepts requests to
 * /__source-lens/* and handles them locally instead of forwarding
 * to the target dev server.
 *
 * Endpoints:
 *   GET  /__source-lens/health    — health check
 *   POST /__source-lens/resolve   — resolve element evidence to source files
 *   POST /__source-lens/open      — open file in editor
 *   POST /__source-lens/save      — save inspection to history file
 */

import type { IncomingMessage, ServerResponse } from 'node:http'
import type { RuntimeEvidence, GathererContext } from '@source-lens/core'
import { resolve } from '@source-lens/core'
import { exec } from 'node:child_process'
import path from 'node:path'
import fs from 'node:fs'
import type { SourceMapCache } from './sourcemap'

export interface APIOptions {
  editor: string
  root: string
  frameworks: string[]
  maxAncestorDepth: number
  sourceMapCache: SourceMapCache
}

/**
 * Read the full request body as a string.
 * Small helper to avoid repeating the stream-to-string pattern.
 */
function readBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    let body = ''
    req.on('data', (chunk: Buffer) => { body += chunk.toString() })
    req.on('end', () => resolve(body))
    req.on('error', reject)
  })
}

/**
 * Try to handle a request as a Source Lens API call.
 *
 * Returns true if the request was handled (caller should not proxy it).
 * Returns false if the URL doesn't match any API endpoint (caller should proxy it).
 */
export function handleAPI(
  req: IncomingMessage,
  res: ServerResponse,
  options: APIOptions,
): boolean {
  const url = req.url
  if (!url?.startsWith('/__source-lens/')) return false

  // --- Health check ---
  if (url === '/__source-lens/health' && req.method === 'GET') {
    res.writeHead(200, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify({ status: 'ok', mode: 'proxy', version: '0.0.1' }))
    return true
  }

  // --- Resolve evidence to source files ---
  if (url === '/__source-lens/resolve' && req.method === 'POST') {
    readBody(req).then(async (body) => {
      try {
        const evidence: RuntimeEvidence = JSON.parse(body)

        const context: GathererContext = {
          async resolveOriginalPosition(sourceMapUrl: string, line: number, column: number) {
            return options.sourceMapCache.resolve(sourceMapUrl, line, column)
          },
          resolveFilePath(specifier: string) {
            try {
              return path.resolve(options.root, specifier)
            } catch {
              return null
            }
          },
          root: options.root,
          frameworks: options.frameworks,
          maxAncestorDepth: options.maxAncestorDepth,
        }

        const result = await resolve(evidence, context)
        res.writeHead(200, { 'Content-Type': 'application/json' })
        res.end(JSON.stringify(result))
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'Unknown error'
        res.writeHead(500, { 'Content-Type': 'application/json' })
        res.end(JSON.stringify({ error: message }))
      }
    })
    return true
  }

  // --- Open file in editor ---
  if (url === '/__source-lens/open' && req.method === 'POST') {
    readBody(req).then((body) => {
      try {
        const { filePath, line, column } = JSON.parse(body)
        const absPath = path.isAbsolute(filePath) ? filePath : path.resolve(options.root, filePath)

        const editorCommands: Record<string, string> = {
          zed: `zed "${absPath}:${line || 1}"`,
          vscode: `code --goto "${absPath}:${line || 1}:${column || 1}"`,
          cursor: `cursor --goto "${absPath}:${line || 1}:${column || 1}"`,
        }

        const cmd = editorCommands[options.editor]
        if (cmd) {
          exec(cmd, (err) => {
            if (err) console.warn('[source-lens] editor open failed:', err.message)
          })
        }

        res.writeHead(200, { 'Content-Type': 'application/json' })
        res.end(JSON.stringify({ ok: true }))
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'Unknown error'
        res.writeHead(500, { 'Content-Type': 'application/json' })
        res.end(JSON.stringify({ error: message }))
      }
    })
    return true
  }

  // --- Save inspection to history ---
  if (url === '/__source-lens/save' && req.method === 'POST') {
    readBody(req).then((body) => {
      try {
        const data = JSON.parse(body)
        const dir = path.join(options.root, '.source-lens')
        if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true })
        const file = path.join(dir, 'history.jsonl')
        fs.appendFileSync(file, JSON.stringify(data) + '\n')
        res.writeHead(200, { 'Content-Type': 'application/json' })
        res.end(JSON.stringify({ ok: true, file }))
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'Unknown error'
        res.writeHead(500, { 'Content-Type': 'application/json' })
        res.end(JSON.stringify({ error: message }))
      }
    })
    return true
  }

  // 404 for unknown source-lens endpoints
  res.writeHead(404, { 'Content-Type': 'application/json' })
  res.end(JSON.stringify({ error: 'Not found' }))
  return true
}
