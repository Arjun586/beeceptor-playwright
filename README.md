# Beeceptor WebSocket Mocking — Playwright Automation

An end-to-end test automation project that uses Playwright to configure and test Beeceptor's WebSocket mocking functionality.

The project automates the Beeceptor dashboard, connects to a real Beeceptor WebSocket endpoint, sends messages, and verifies the responses.

## What does this project do?

The main automated test performs the following steps:

1. Checks Beeceptor authentication.
2. Finds the required endpoint or creates it if missing.
3. Finds the WebSocket route or creates it.
4. Creates, reuses, or updates the dynamic greeting behavior.
5. Connects to the actual Beeceptor WebSocket server.
6. Sends a greeting message.
7. Verifies the complete response.
8. Closes the WebSocket connection.

The project tests Beeceptor's actual WebSocket server, not a locally simulated server.

## Greeting test

The current automated scenario focuses on one behavior: a dynamic greeting.

**Request:**

```json
{
  "op": "greet",
  "name": "Arjun",
  "topic": "WebSocket"
}
```

**Expected response:**

```json
{
  "type": "greeting",
  "message": "Hello Arjun!",
  "topic": "WebSocket"
}
```

The test verifies the complete JSON response, including all fields and their values.

## Technologies

- JavaScript (ES Modules)
- Node.js
- Playwright Test
- Chromium
- WebSocket (`ws`)
- Beeceptor

## Getting started

### Prerequisites

- Node.js and npm
- A Beeceptor account
- Internet connection

### 1. Clone the repository

```bash
git clone https://github.com/Arjun586/beeceptor-playwright.git
cd arjun586-beeceptor-playwright
```

### 2. Install dependencies

```bash
npm install
```

Install Chromium:

```bash
npx playwright install chromium
```

### 3. Configure environment variables

The project uses environment variables to manage endpoint-specific configuration.

Create your local `.env` file by copying the example:

```powershell
Copy-Item .env.example .env
```

Open `.env` and update the values:

```env
BEECEPTOR_ENDPOINT_NAME=your-endpoint-name
BEECEPTOR_WS_PATH=/ws/test
```

Replace `your-endpoint-name` with an endpoint available in your Beeceptor account.

**Important:**

- `.env.example` contains the configuration template.
- `.env` contains your local configuration.
- Never commit `.env` to GitHub.
- Each developer should configure their own Beeceptor endpoint.

The project automatically loads these values using `dotenv`. You do not need to modify the JavaScript source code when changing endpoints.

## Test Data and Cleanup

The project automatically manages temporary test resources to keep the Beeceptor endpoint clean.

### How cleanup works

1. The automation creates or reuses the configured Beeceptor endpoint.
2. A unique WebSocket route is created for each test execution.
3. The greeting behavior is configured and tested.
4. After execution, the temporary greeting behavior is deleted.
5. The temporary WebSocket route is deleted.
6. The automation verifies that the route has been removed.

Cleanup runs automatically using a `finally` block, including when a test assertion or WebSocket operation fails.

### What gets deleted?

| Resource | Cleanup |
|---|---|
| Beeceptor endpoint | Preserved |
| Temporary WebSocket route | Deleted |
| Greeting behavior | Deleted |
| Existing unrelated mock rules | Preserved |

**Important:** The Beeceptor endpoint is intentionally kept and reused across test executions. Only resources created for the current test run are removed.

No separate API key or manual cleanup is required. Cleanup uses the existing authenticated Playwright browser session.

### 4. Run the tests

Run the complete test suite:

```bash
npx playwright test
```

On the first run, if no valid authentication session exists, Chromium opens for manual Beeceptor login. After successful authentication, the session is saved and reused for subsequent executions.

**First-time authentication**

If no valid saved authentication session exists, the setup will automatically open a visible Chromium browser.

1. Log in to Beeceptor using your email OTP or an available SSO option.
2. Wait until the authenticated endpoints page appears.
3. The automation will save your browser session automatically.
4. The temporary login browser will close.
5. The remaining tests will execute.

> **PREFERRED AUTHENTICATION: EMAIL OTP**
>
> Email OTP is the recommended authentication method. Google, GitHub, or other available SSO options can be used as alternatives.



You do not need to manually create an authentication file or use Playwright Codegen.

**Subsequent executions**

Simply run:

```bash
npx playwright test
```

The saved authentication session will be reused. You will not need to log in again unless the session expires or becomes invalid.

Each developer must authenticate using their own Beeceptor account.

## Run individual tests

Run only the homepage smoke test:

```bash
npx playwright test tests/smoke.spec.js
```

Run the main WebSocket test:

```bash
npx playwright test tests/websocket-mocking.spec.js
```

## Project structure

```text
arjun586-beeceptor-playwright/
│
├── config/
│   └── test.config.js
│
├── helpers/
│   ├── websocket-client.js
│   └── beeceptor/
│       ├── behaviours.js
│       ├── dashboard.js
│       ├── endpoints.js
│       └── websocket-routes.js
│
├── tests/
│   ├── auth.setup.js
│   ├── smoke.spec.js
│   └── websocket-mocking.spec.js
│
├── playwright/
│   └── .auth/                 # Generated locally; not committed
│
├── playwright.config.js
├── README.md
└── ENGINEERING_NOTES.md
```

## Important notes

- Authentication is handled automatically through a Playwright setup project.
- Each developer generates their own authenticated browser session.
- The saved session is reused until it expires or becomes invalid.
- Authentication files must never be committed to GitHub.
- Existing endpoints and unrelated mock configurations are not deleted.
- The current automated WebSocket scenario covers dynamic greeting only.
- Other behaviors, such as ping, generic fallback, and welcome messages, are outside the current automated test scope.

## Security

The Playwright authentication state contains cookies and other session information.

The following files and directories must remain excluded from Git:

```text
node_modules/
playwright/.auth/
playwright-report/
test-results/
.env
```

Never share or commit your personal authentication state.

## Current status

The dynamic greeting workflow has been implemented and tested against the real Beeceptor WebSocket server.

The automated workflow covers authentication, endpoint setup, route setup, greeting configuration, WebSocket communication, complete response verification, and connection cleanup.