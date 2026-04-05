# Spec: CLI Entry Point

**Capability:** Command-line interface for launching Source Lens on any localhost app
**Related:** `proxy-injection` (depends on), `port-discovery` (uses)

## ADDED Requirements

### Requirement: Launch with explicit URL
The CLI MUST accept a URL argument that starts a proxy targeting it and opens the browser.

#### Scenario: Explicit localhost URL
**Given** a dev server is running at http://localhost:3000
**When** the user runs npx source-lens http://localhost:3000
**Then** a proxy server starts on an available port and the browser opens the proxied URL with Source Lens overlay

#### Scenario: Portless hostname
**Given** portfolio-forever runs at http://portfolio.localhost:1355
**When** the user runs npx source-lens http://portfolio.localhost:1355
**Then** the proxy targets that URL and the overlay appears on the portfolio

### Requirement: Port discovery mode
The CLI MUST support a --discover flag that scans common development ports and presents a list.

#### Scenario: Multiple dev servers running
**Given** servers are running on ports 3000 and 5173
**When** the user runs npx source-lens --discover
**Then** both servers are listed and the user can select one to start the proxy

#### Scenario: No servers found
**Given** no localhost dev servers are running
**When** the user runs npx source-lens --discover
**Then** the CLI reports no servers found and suggests using an explicit URL

### Requirement: Editor option
The CLI MUST support an --editor flag that controls which editor opens when clicking files in the overlay.

#### Scenario: Open in VS Code
**Given** the proxy is running with --editor vscode
**When** the user clicks a file path in the Source Lens tooltip
**Then** VS Code opens the file at the correct line

### Requirement: Graceful shutdown
The proxy MUST shut down cleanly on Ctrl+C, closing all connections and releasing the port.

#### Scenario: User presses Ctrl+C
**Given** the proxy is running
**When** the user presses Ctrl+C
**Then** the proxy server closes all connections and the process exits cleanly
