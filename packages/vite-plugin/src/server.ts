import type { ViteDevServer } from 'vite'
import type { IncomingMessage, ServerResponse } from 'node:http'
import type { SourceLensOptions } from './plugin'
import type { RuntimeEvidence, GathererContext } from '@source-lens/core'
import { resolve, resolveOriginalPosition } from '@source-lens/core'
import { exec } from 'node:child_process'
import path from 'node:path'
import fs from 'node:fs'

/**
 * Create the server-side middleware for Source Lens.
 * Mounts API endpoints on the Vite dev server.
 */
export function createSourceLensServer(server: ViteDevServer, options: Required<SourceLensOptions>) {
  const root = server.config.root

  function createContext(): GathererContext {
    return {
      async resolveOriginalPosition(sourceMapUrl: string, line: number, column: number) {
        const mod = server.moduleGraph.getModuleById(sourceMapUrl)
        const map = mod?.transformResult?.map
        if (!map) return null
        const mapStr = typeof map === 'string' ? map : JSON.stringify(map)
        return resolveOriginalPosition(mapStr, line, column, sourceMapUrl)
      },

      resolveFilePath(specifier: string) {
        try {
          return path.resolve(root, specifier)
        } catch {
          return null
        }
      },

      root,
      frameworks: options.frameworks,
      maxAncestorDepth: options.maxAncestorDepth,
    }
  }

  server.middlewares.use((req: IncomingMessage, res: ServerResponse, next: () => void) => {
    if (!req.url?.startsWith('/__source-lens/')) return next()

    const url = req.url

    if (url === '/__source-lens/health' && req.method === 'GET') {
      res.writeHead(200, { 'Content-Type': 'application/json' })
      res.end(JSON.stringify({ status: 'ok', version: '0.0.1' }))
      return
    }

    if (url === '/__source-lens/resolve' && req.method === 'POST') {
      let body = ''
      req.on('data', (chunk: Buffer) => { body += chunk.toString() })
      req.on('end', async () => {
        try {
          const evidence: RuntimeEvidence = JSON.parse(body)
          const context = createContext()
          const result = await resolve(evidence, context)
          res.writeHead(200, { 'Content-Type': 'application/json' })
          res.end(JSON.stringify(result))
        } catch (err: unknown) {
          const message = err instanceof Error ? err.message : 'Unknown error'
          res.writeHead(500, { 'Content-Type': 'application/json' })
          res.end(JSON.stringify({ error: message }))
        }
      })
      return
    }

    if (url === '/__source-lens/open' && req.method === 'POST') {
      let body = ''
      req.on('data', (chunk: Buffer) => { body += chunk.toString() })
      req.on('end', () => {
        try {
          const { filePath, line, column } = JSON.parse(body)
          const absPath = path.isAbsolute(filePath) ? filePath : path.resolve(root, filePath)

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
      return
    }

    if (url === '/__source-lens/save' && req.method === 'POST') {
      let body = ''
      req.on('data', (chunk: Buffer) => { body += chunk.toString() })
      req.on('end', () => {
        try {
          const data = JSON.parse(body)
          const dir = path.join(root, '.source-lens')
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
      return
    }

    if (url === '/__source-lens/ask' && req.method === 'POST') {
      let body = ''
      req.on('data', (chunk: Buffer) => { body += chunk.toString() })
      req.on('end', async () => {
        try {
          const { question, result } = JSON.parse(body)

          // SSE headers
          res.writeHead(200, {
            'Content-Type': 'text/event-stream',
            'Cache-Control': 'no-cache',
            'Connection': 'keep-alive',
          })

          // Build context from SourceLensResult
          const sources = [
            ...(result.direct || []),
            ...(result.styling || []),
            ...(result.behavior || []),
            ...(result.layout || []),
          ]
          const componentName = result.direct?.[0]?.reason?.match(/"([^"]+)"/)?.[1] || 'unknown'
          const tag = result.target?.tag || 'unknown'

          // MVP: formatted echo response (ready for Anthropic API integration)
          const response = `This <${tag}> element is rendered by the ${componentName} component at ${sources[0]?.filePath || 'unknown'}:${sources[0]?.line || '?'}. ${sources.length} source ${sources.length === 1 ? 'file was' : 'files were'} found with evidence types: ${[...new Set(sources.map((s: Record<string, unknown>) => s.evidenceType))].join(', ')}.`

          // Stream character by character
          for (const char of response) {
            res.write(`data: ${JSON.stringify({ type: 'delta', content: char })}\n\n`)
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

    next()
  })
}
