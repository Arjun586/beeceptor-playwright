# Beeceptor WebSocket Mocking — Playwright Automation

End-to-end Playwright automation that configures Beeceptor's WebSocket mocking feature through the dashboard, exchanges messages with a live Beeceptor WebSocket server, verifies both the client response and Beeceptor's live request console, and cleans up all temporary test rules.

## Workflow

1. **Sign in:** Reuses your saved Beeceptor login automatically and opens a browser window only if the session is missing or expired.
2. **Open endpoint:** Opens your Beeceptor endpoint (or creates it if missing) and reads its live URL from the dashboard.
3. **Create a temporary route:** Adds a unique WebSocket route for each run so tests never interfere with existing rules.
4. **Add a reply rule:** Sets up a rule that checks for a greeting message and replies with a dynamic JSON response using values from the request.
5. **Send and verify a message:** Connects to the live WebSocket route, sends the greeting message, checks the response, and closes the connection.
6. **Check the live console:** Finds the connection in Beeceptor's dashboard and confirms both messages were logged and matched the rule.
7. **Clean up:** Removes the temporary rule and WebSocket route after every run—even if a step fails—and confirms they were deleted.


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
- Beeceptor account with access to an existing Team endpoint supporting WebSocket mocking


### 1. Clone and install

```bash
git clone https://github.com/Arjun586/beeceptor-playwright.git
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


## Test Results

Verified across three consecutive Chromium executions (`npx playwright test --repeat-each=3 --workers=1`):

| Step | Project | Duration | Result |
| --- | --- | ---: | --- |
| Auth setup (`auth.setup.js`) | `auth-setup` | 1.4 s | Passed |
| E2E Run 1 (`websocket-mocking.spec.js`) | `chromium` | 13.5 s | Passed |
| E2E Run 2 (`websocket-mocking.spec.js`) | `chromium` | 13.9 s | Passed |
| E2E Run 3 (`websocket-mocking.spec.js`) | `chromium` | 13.5 s | Passed |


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

## Security and Limitations

### Security

- No login details or API keys are stored in the code.
- Keep `.env`, `playwright/.auth/`, `playwright-report/`, and `test-results/` private and out of Git—they contain your saved login session and test outputs.

### Limitations

- **Manual sign-in when expired:** Saved login sessions are reused automatically, but you need to sign in manually the first time or whenever the session expires.
- **Dashboard changes:** If Beeceptor updates its dashboard design, some test steps may need updating.
- **Interrupted runs:** Temporary routes are deleted automatically after each run, though a browser crash or manual stop can leave a test route behind.
- **Single scenario:** This test focuses on one dynamic greeting reply and does not cover every WebSocket feature in Beeceptor.
