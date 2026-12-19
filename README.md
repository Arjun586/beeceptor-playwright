# Beeceptor WebSocket Mocking — Playwright E2E Automation

A test automation project that uses Playwright to configure and test Beeceptor's WebSocket mocking feature.

The project automates the Beeceptor dashboard, connects to a real Beeceptor WebSocket endpoint, sends a message, and checks whether the expected response is returned.

## What does this project do?

The main test performs the following steps:

1. Checks the saved Beeceptor login session.
2. Finds the configured endpoint or creates it if it doesn't exist.
3. Finds the WebSocket route or creates it.
4. Creates, reuses, or updates the dynamic greeting behavior.
5. Connects to the actual Beeceptor WebSocket server.
6. Sends a greeting message.
7. Checks the complete response.
8. Closes the WebSocket connection.

The project uses the real Beeceptor server. It does not use a local WebSocket mock.

## Greeting test

The automated test currently focuses on one scenario: a dynamic greeting.

**Request sent to Beeceptor:**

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

## Technologies used

- JavaScript (ES Modules)
- Node.js
- Playwright Test
- WebSocket (`ws`)
- Beeceptor

## Getting started

### Requirements

- Node.js and npm
- A Beeceptor account
- Access to the configured Beeceptor endpoint

### 1. Install dependencies

Clone the repository and open its directory:

```bash
git clone <your-repository-url>
cd beeceptor-playwright
npm install
```

Install Chromium:

```bash
npx playwright install chromium
```

### 2. Configure the endpoint

Open `config/test.config.js`.

Set the endpoint name and WebSocket route you want to use.

```javascript
export const ENDPOINT_NAME = 'your-endpoint-name';
export const WEBSOCKET_ROUTE_PATH = '/ws/test';
```

The dashboard and WebSocket URLs are generated using this configuration and the endpoint details returned by Beeceptor.

### 3. Set up authentication

Beeceptor authentication uses an email OTP.

Generate the Playwright browser storage state:

```powershell
New-Item -ItemType Directory -Force playwright\.auth | Out-Null
```

```bash
npx playwright codegen "https://app.beeceptor.com/console/your-endpoint-name" "--save-storage=playwright/.auth/beeceptor.json"
```

Complete the email OTP login in the opened browser. Close the browser after signing in so the authentication state is saved.

The saved session is reused by the Playwright tests.

**Important:** The authentication file contains sensitive session information. Never commit it to GitHub.

### 4. Run the tests

Run the complete test suite:

```bash
npx playwright test
```

Run only the WebSocket greeting test:

```bash
npx playwright test tests/websocket-mocking.spec.js
```

Playwright runs the authentication check before the main tests.

## Project structure

```text
beeceptor-playwright/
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
├── playwright.config.js
├── .env.example
└── README.md
```

## Important notes

- The current automated WebSocket scenario covers the dynamic greeting behavior only.
- Other behaviors, such as ping and generic fallback responses, are outside the current automated test scope.
- Existing endpoints and unrelated mock configurations are not deleted.
- The WebSocket connection is closed after the test.
- Authentication state and other secrets must remain local and must not be committed.

## Current status

The main dynamic greeting workflow is implemented and has passed end-to-end testing against the real Beeceptor WebSocket server.

The test covers endpoint setup, WebSocket route setup, greeting configuration, message exchange, complete response verification, and connection closure.