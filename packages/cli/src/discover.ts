/**
 * Scans common dev server ports to find running applications.
 */

const COMMON_PORTS = [3000, 3001, 4173, 5173, 5174, 8080, 8888]

interface DiscoveredServer {
  url: string
  port: number
  title: string | null
}

export async function discoverServers(): Promise<DiscoveredServer[]> {
  const found: DiscoveredServer[] = []

  const checks = COMMON_PORTS.map(async (port) => {
    try {
      const controller = new AbortController()
      const timeout = setTimeout(() => controller.abort(), 1000)

      const res = await fetch(`http://localhost:${port}`, {
        signal: controller.signal,
        redirect: 'follow',
      })
      clearTimeout(timeout)

      let title: string | null = null
      if (res.headers.get('content-type')?.includes('text/html')) {
        const html = await res.text()
        const match = html.match(/<title[^>]*>([^<]+)<\/title>/i)
        if (match) title = match[1].trim()
      }

      found.push({ url: `http://localhost:${port}`, port, title })
    } catch {
      // Port not listening — skip
    }
  })

  await Promise.all(checks)
  return found.sort((a, b) => a.port - b.port)
}
