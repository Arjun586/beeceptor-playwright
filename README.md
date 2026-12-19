# Beeceptor WebSocket Mocking — End-to-End Automation

An internship evaluation project that uses **Playwright** to automate the Beeceptor dashboard and verify WebSocket mock behavior against a real Beeceptor endpoint.

> **Project status:** Work in progress. The Playwright foundation and authenticated dashboard access test are implemented. Dashboard configuration automation and automated WebSocket scenario tests are the next milestones.

## Assignment objective

Build an end-to-end workflow that:

1. Opens Beeceptor and authenticates to the dashboard.
2. Creates or reuses an endpoint and configures a WebSocket route and mock behaviors.
3. Connects to the actual Beeceptor WebSocket endpoint and sends test messages.
4. Verifies that Beeceptor returns the expected responses.
5. Cleans up only test-owned resources where appropriate and produces useful test results.

The goal is to test Beeceptor's actual WebSocket mocking functionality, not a locally simulated WebSocket server.

## Current implementation

- Initialized a JavaScript project using ES modules and `@playwright/test`.
- Configured the Playwright Test Runner to use Chromium.
- Added a basic Beeceptor homepage smoke test.
- Completed Beeceptor authentication manually using its email OTP flow.
- Saved the authenticated browser storage state for reuse by tests.
- Added a dashboard test that loads the saved state, opens the existing endpoint dashboard, checks that it was not redirected to login, and captures a screenshot.

The dashboard configuration and WebSocket behaviors described below have been explored and manually tested in Beeceptor. Automating their setup and verification is still pending.

## Existing Beeceptor test setup

The current development endpoint is named `websocket-test`, with the WebSocket route:

```text
/ws/test
```

The following mock scenarios have been configured and manually verified:

| Scenario | Trigger | Expected response |
|---|---|---|
| Connection established | On connect | `Connection Established` |
| Ping | Incoming JSON where `op` is `ping` | `pong` |
| Normal message | Generic incoming message | `Received from Client` |
| Dynamic greeting | Incoming JSON where `op` is `greet` | JSON greeting containing the supplied name and topic |

Example dynamic greeting request:

```json
{
  "op": "greet",
  "name": "Alex",
  "topic": "WebSocket"
}
```

Expected response shape:

```json
{
  "type": "greeting",
  "message": "Hello Alex!",
  "topic": "WebSocket"
}
```

## Planned test architecture

The intended responsibilities are:

- **Playwright:** Automates the Beeceptor dashboard, including endpoint and mock-rule configuration.
- **`ws`:** Creates a real WebSocket client connection to Beeceptor, sends messages, and receives responses.
- **Playwright Test Runner:** Orchestrates the workflow and reports test assertions and results.

The WebSocket integration will connect to the actual Beeceptor endpoint. Playwright's local WebSocket routing or a local mock server will not replace that connection.

## Tech stack

### Implemented

- JavaScript (ES modules)
- Node.js
- Playwright Test (`@playwright/test`)
- Chromium

### Planned for WebSocket integration

- `ws` — WebSocket client
- `dotenv` — local environment-variable loading, if required by the final configuration

## Getting started

### Prerequisites

- Node.js and npm
- A Beeceptor account with access to the development endpoint
- Chromium installed through Playwright

### Installation

Clone the repository and install dependencies:

```bash
git clone <your-repository-url>
cd beeceptor-playwright
npm install
npx playwright install chromium
```

### Set up the authenticated browser state

Beeceptor authentication is completed manually using the account's email OTP flow. The resulting browser state is reused by the dashboard test so that the test does not need to automate Google sign-in.

Create the authentication directory:

```powershell
New-Item -ItemType Directory -Force playwright\.auth | Out-Null
```

Generate the storage state with Playwright Codegen:

```powershell
npx playwright codegen "https://app.beeceptor.com/console/websocket-test" "--save-storage=playwright/.auth/beeceptor.json"
```

In the opened browser, complete Beeceptor's email OTP sign-in and confirm that the endpoint dashboard is visible. Close the Codegen browser to save the storage state.

The state file is local and must not be committed. If the session expires, repeat this setup to generate a fresh state file.

### Run the tests

Run the current end-to-end tests:

```bash
npm run test:e2e
```

The current Playwright configuration launches a visible Chromium browser. Test output is printed in the terminal. The dashboard test also saves a screenshot under `test-results/` for local inspection.

## Repository structure

Current structure (some directories and files are generated locally when tests run):

```text
beeceptor-playwright/
├── tests/
│   └── dashboard.spec.js
├── playwright/
│   └── .auth/                 # Local only; ignored by Git
├── .gitignore
├── package.json
├── package-lock.json
├── playwright.config.js
└── README.md
```

The structure will be extended as the WebSocket integration and dashboard setup automation are implemented.

## Security and test-data handling

- Never commit `.env` files, credentials, OTPs, cookies, or Playwright storage-state files.
- The `playwright/.auth/` directory and generated test output should remain excluded through `.gitignore`.
- Treat the saved storage-state file as a credential: anyone who obtains a still-valid file may be able to access the associated account.
- Use a dedicated test endpoint where possible.
- Avoid modifying unrelated Beeceptor endpoints or user-owned mock rules.
- Cleanup should remove only resources created by the test run.

## Roadmap

- [x] Initialize Playwright Test and Chromium.
- [x] Add a Beeceptor homepage smoke test.
- [x] Establish and save an authenticated Beeceptor browser session.
- [x] Verify authenticated access to the existing endpoint dashboard.
- [ ] Automate endpoint and WebSocket route creation or reuse.
- [ ] Automate creation and verification of the four mock behaviors.
- [ ] Integrate the `ws` client into the Playwright test workflow.
- [ ] Verify connection, ping, normal-message, and dynamic-greeting responses.
- [ ] Add appropriate cleanup, failure handling, and test reporting.
- [ ] Complete documentation and record the assignment demo.

## Notes

This repository is being developed for a time-bounded internship evaluation. The implementation prioritizes a working, understandable, and repeatable end-to-end workflow over unnecessary framework complexity.
