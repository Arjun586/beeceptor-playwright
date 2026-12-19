
import { test, expect } from '@playwright/test';

import { WEBSOCKET_ROUTE_PATH } from '../config/test.config.js';

import { ensureEndpoint } from '../helpers/beeceptor/endpoints.js';
import { ensureWebSocketRoute } from '../helpers/beeceptor/websocket-routes.js';
import { configureGreetBehavior } from '../helpers/beeceptor/behaviours.js';

import { runGreetingTest } from '../helpers/websocket-client.js';

// Verify the complete dynamic greeting workflow.
test('Beeceptor WebSocket dynamic greeting E2E', async ({ page }) => {

    // Allow sufficient time for dashboard automation and WebSocket communication.
    test.setTimeout(90000);

    // Find or create the Beeceptor endpoint.
    const endpoint = await test.step(
        'Ensure Beeceptor endpoint exists',
        async () => {
            const result = await ensureEndpoint(page);

            expect(result.websocketUrl).toMatch(/^wss:\/\//);

            console.log('WebSocket URL:', result.websocketUrl);

            return result;
        }
    );

    // Find or create the required WebSocket route.
    await test.step(
        'Ensure WebSocket route exists',
        async () => {
            const routeRow = await ensureWebSocketRoute(page);

            await expect(routeRow.locator('code'))
                .toHaveText(WEBSOCKET_ROUTE_PATH);
        }
    );

    // Configure or reuse the dynamic greeting behavior.
    await test.step(
        'Configure greeting behavior',
        async () => {
            await configureGreetBehavior(page);
        }
    );

    // Connect to the actual Beeceptor WebSocket server.
    const response = await test.step(
        'Send greeting request and receive response',
        async () => {
            return await runGreetingTest(endpoint.websocketUrl);
        }
    );

    // Verify the complete response.
    await test.step(
        'Verify complete dynamic greeting response',
        async () => {
            const expectedResponse = {
                type: 'greeting',
                message: 'Hello Arjun!',
                topic: 'WebSocket'
            };

            expect(response).toEqual(expectedResponse);

            console.log('Complete greeting response verified.');
        }
    );
});
