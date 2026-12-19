// Centralized configuration
// Keep endpoint configuration centralized.
export const ENDPOINT_NAME = 'arjun-e2e-temp-20261219';

// Build the dashboard URL from the endpoint name.
export const ENDPOINT_URL =
    `https://app.beeceptor.com/console/${ENDPOINT_NAME}`;

// Store the endpoints management page URL.
export const ENDPOINTS_PAGE_URL =
    'https://app.beeceptor.com/endpoints';

// Store the Mock Rules button selector.
export const MOCK_RULES_SELECTOR = 'a[data-bs-target=".allRules"]';

// Store the required WebSocket route path.
export const WEBSOCKET_ROUTE_PATH = '/ws/test';


export const AUTH_STATE_PATH =
    'playwright/.auth/beeceptor.json';