import 'dotenv/config';

// Read endpoint configuration from environment variables.
export const ENDPOINT_NAME =
    process.env.BEECEPTOR_ENDPOINT_NAME || 'beeceptor-playwright-e2e';

export const WEBSOCKET_ROUTE_PATH =
    process.env.BEECEPTOR_WS_PATH || '/ws/test';

// Build dashboard URLs from the endpoint name.
export const ENDPOINT_URL =
    `https://app.beeceptor.com/console/${ENDPOINT_NAME}`;

export const ENDPOINTS_PAGE_URL =
    'https://app.beeceptor.com/endpoints';

// Keep application selectors and authentication paths centralized.
export const MOCK_RULES_SELECTOR =
    'a[data-bs-target=".allRules"]';

export const AUTH_STATE_PATH =
    'playwright/.auth/beeceptor.json';
