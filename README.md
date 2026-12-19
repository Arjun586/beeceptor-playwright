# Beeceptor WebSocket Mocking — Playwright Automation

End-to-end Playwright automation that configures Beeceptor's WebSocket mocking feature through the dashboard, exchanges messages with a live Beeceptor WebSocket server, verifies both the client response and Beeceptor's live request console, and cleans up all temporary test rules.

## Workflow

1. **Authentication:** Validates a saved Beeceptor session headlessly and opens Chromium for manual login only if the session is missing or expired.
2. **Endpoint setup:** Reuses the configured Beeceptor endpoint or creates it if missing, then reads the actual endpoint URL from the dashboard.
3. **Isolated WebSocket route:** Creates a unique temporary route per run (`/ws/test/e2e-<uuid>`) so test runs never collide with existing rules.
4. **Dynamic behavior configuration:** Adds an `On message → Send JSON` reply rule with a body condition (`op equals greet`) and Handlebars dynamic templating.
5. **Real WebSocket exchange:** Connects to the live Beeceptor `wss://` server via `ws`, sends the greeting payload, verifies the rendered JSON response, and closes the socket cleanly.
6. **Live console verification:** Closes Mock Rules, locates the connection by its unique route path, expands the event log, and verifies the matched rule/behavior indicators, message directions, event count, and both JSON payloads.
7. **Automatic cleanup:** Deletes the temporary behavior and temporary WebSocket route inside a `finally` block (including on test failure) and verifies removal.

## Automated Scenario

The test configures and verifies a dynamic greeting behavior (other behaviors like ping, fallback, or welcome messages are out of scope for this suite).

**Request:**

```json
{
  "op": "greet",
  "name": "Arjun",
  "topic": "WebSocket"
}
```

**Configured dynamic template:**

```text
{
  "type": "greeting",
  "message": "Hello {{body "name"}}!",
  "topic": "{{body "topic"}}"
}
```

**Expected response (verified on both the WebSocket client and live console):**

```json
{
  "type": "greeting",
  "message": "Hello Arjun!",
  "topic": "WebSocket"
}
```

## Tech Stack

- JavaScript (ES Modules) & Node.js
- Playwright Test (Chromium)
- WebSocket (`ws`)
- `dotenv`
- Beeceptor

## Getting Started

### Prerequisites

- Node.js and npm
- A Beeceptor account with WebSocket mocking access

### 1. Clone and install

```bash
git clone [https://github.com/Arjun586/beeceptor-playwright.git](https://github.com/Arjun586/beeceptor-playwright.git)
cd beeceptor-playwright
npm install
npx playwright install chromium
```

### 2. Configure environment variables

Copy `.env.example` to `.env`:

```powershell
# Windows (PowerShell)
Copy-Item .env.example .env
```

```bash
# macOS / Linux
cp .env.example .env
```

Update `.env` with your Beeceptor endpoint name:

```env
BEECEPTOR_ENDPOINT_NAME=your-endpoint-name
BEECEPTOR_WS_PATH=/ws/test
```

### 3. Run the tests

```bash
# Headless run (default)
npx playwright test

# Watch in a visible browser
npx playwright test --headed

# Stability check (3 consecutive runs)
npx playwright test --repeat-each=3 --workers=1
```

## Authentication

Authentication is handled automatically by `tests/auth.setup.js`—no manual Playwright Codegen step is required.

- **First run (or expired session):** A visible Chromium window opens on Beeceptor's endpoints page. Sign in, wait for the authenticated endpoints page to load, and the session is saved to `playwright/.auth/beeceptor.json` before the E2E test runs.
- **Subsequent runs:** The saved session is validated and reused headlessly.

> **Preferred method: Email OTP.** Google, GitHub, or other SSO options also work.

## Test Data and Cleanup

Cleanup runs automatically at the end of every test—even when a test fails—using your logged-in browser session, so no API key is needed. If a test stops while a rule form is still open, cleanup closes the form first before deleting the temporary route. If cleanup fails too, both errors are reported together so the original failure is never hidden.

| Resource | Cleanup Behavior |
| --- | --- |
| Beeceptor endpoint | Preserved and reused |
| Existing unrelated mock rules | Preserved |
| Temporary greeting behavior | Deleted |
| Temporary WebSocket route | Deleted and verified removed |

## Project Structure

```text
beeceptor-playwright/
├── config/
│   └── test.config.js
├── helpers/
│   ├── websocket-client.js
│   └── beeceptor/
│       ├── behaviours.js
│       ├── console.js
│       ├── dashboard.js
│       ├── endpoints.js
│       └── websocket-routes.js
├── tests/
│   ├── auth.setup.js
│   └── websocket-mocking.spec.js
├── playwright/
│   └── .auth/                 # Generated locally; gitignored
├── .env.example
├── package.json
├── playwright.config.js
└── README.md
```

## Security

Never commit `.env`, `playwright/.auth/`, `playwright-report/`, or `test-results/`—the saved authentication file contains active session cookies.
