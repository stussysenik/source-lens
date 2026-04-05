/**
 * @source-lens/proxy — HTTP reverse proxy for Source Lens.
 *
 * Enables Source Lens on any localhost dev server without requiring
 * a Vite plugin or build tool integration. Just point the proxy
 * at your dev server and open the proxy URL in your browser.
 *
 * @example
 * ```ts
 * import { createSourceLensProxy } from '@source-lens/proxy'
 *
 * const proxy = await createSourceLensProxy({
 *   target: 'http://localhost:3000',
 *   port: 9876,
 *   editor: 'vscode',
 * })
 *
 * console.log(`Open ${proxy.url} in your browser`)
 * ```
 */

export { createSourceLensProxy } from './proxy'
export type { ProxyOptions, ProxyServer } from './proxy'
export { injectIntoHTML, isHTMLResponse } from './inject'
export type { InjectOptions } from './inject'
export { SourceMapCache } from './sourcemap'
