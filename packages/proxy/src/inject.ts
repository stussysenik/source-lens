/**
 * HTML injection for Source Lens proxy mode.
 *
 * When the proxy intercepts an HTML response from the target dev server,
 * it injects two scripts before </body>:
 *
 * 1. element-source — served as a vendor file from the proxy's
 *    /__source-lens/vendor/ endpoint (since there's no Vite module
 *    resolution in proxy mode).
 *
 * 2. The Source Lens client runtime — an inline IIFE that sets up
 *    the collector, overlay, and tooltip. This is the same runtime
 *    used by the Vite plugin, adapted to work without ES module imports.
 */

export interface InjectOptions {
  editor: string
  shortcut: string
  floatingToggle: boolean
  maxAncestorDepth: number
  frameworks: string[]
}

/**
 * Given an HTML string from the target server, inject Source Lens scripts.
 * Returns the modified HTML string.
 *
 * The injection is placed before </body> when present, otherwise appended
 * to the end. This ensures the client runs after the app's DOM is ready.
 */
export function injectIntoHTML(html: string, options: InjectOptions): string {
  const optionsJSON = JSON.stringify(options)

  const injection = [
    '<!-- Source Lens Proxy -->',
    // element-source served as IIFE (global build with bundled deps).
    // Exposes ElementSource global — no bare module imports needed.
    '<script src="/__source-lens/vendor/element-source.js"></script>',
    // Bridge: expose resolveElementInfo on window for the client runtime
    `<script>`,
    `window.__sourceLensResolveElementInfo = (typeof ElementSource !== 'undefined' && ElementSource.resolveElementInfo) || function() { return Promise.resolve(null); };`,
    `window.__sourceLensOptions = ${optionsJSON};`,
    `</script>`,
    `<script src="/__source-lens/client.js" defer></script>`,
    '<!-- /Source Lens Proxy -->',
  ].join('\n')

  // Inject before </body> if present, otherwise append
  const bodyCloseIdx = html.lastIndexOf('</body>')
  if (bodyCloseIdx !== -1) {
    return html.slice(0, bodyCloseIdx) + injection + '\n' + html.slice(bodyCloseIdx)
  }
  return html + '\n' + injection
}

/**
 * Check if a response is HTML based on Content-Type header.
 * Only HTML responses should be intercepted for injection.
 */
export function isHTMLResponse(contentType: string | undefined): boolean {
  if (!contentType) return false
  return contentType.includes('text/html')
}
