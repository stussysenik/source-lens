# Spec: Port Discovery

**Capability:** Automatic detection of running localhost dev servers
**Related:** `cli-entry` (used by)

## ADDED Requirements

### Requirement: Common port scanning
The discovery module MUST probe common development server ports to find running services.

#### Scenario: Dev server on standard port
**Given** a React dev server is running on port 3000
**When** port discovery runs
**Then** port 3000 is listed as active

#### Scenario: Multiple servers detected
**Given** servers run on ports 3000 and 5173
**When** port discovery runs
**Then** both are listed with their ports

### Requirement: Portless registry integration
When portless is installed the discovery module MUST read its registry to resolve named hostnames to ports.

#### Scenario: Portless-managed app
**Given** portless has registered portfolio to port 1355
**When** port discovery runs with portless integration
**Then** portfolio.localhost:1355 appears in the list with the name portfolio

#### Scenario: Portless not installed
**Given** portless is not installed
**When** port discovery runs
**Then** it falls back to common port scanning only without error

### Requirement: Scan timeout
Each port probe MUST have a timeout to prevent slow scans.

#### Scenario: Unresponsive port
**Given** port 8080 is open but the server takes 10 seconds to respond
**When** port discovery probes with a 2-second timeout
**Then** port 8080 is skipped and the overall scan completes within 5 seconds
