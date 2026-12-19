
import { test, expect } from '@playwright/test';

import { WEBSOCKET_ROUTE_PATH } from '../config/test.config.js';
import { ensureEndpoint } from '../helpers/beeceptor/endpoints.js';
import { ensureWebSocketRoute } from '../helpers/beeceptor/websocket-routes.js';
import { runGreetingTest } from '../helpers/websocket-client.js';
import { deleteWebSocketRoute } from '../helpers/beeceptor/websocket-routes.js';
import { randomUUID } from 'node:crypto';
import { createGreetBehavior } from '../helpers/beeceptor/behaviours.js';
import { verifyWebSocketConsoleActivity } from '../helpers/beeceptor/console.js';

function createTemporaryRoutePath() {
    const basePath = WEBSOCKET_ROUTE_PATH.replace(/\/+$/, '');
    const runId = randomUUID().replaceAll('-', '');

    return `${basePath}/e2e-${runId}`;
}

test('Beeceptor WebSocket dynamic greeting E2E', async ({ page }) => {
    test.setTimeout(120000);

    const routePath = createTemporaryRoutePath();

    let routeCreationAttempted = false;
    let executionError;

    try {
        const endpoint = await ensureEndpoint(page, routePath);

        routeCreationAttempted = true;

        const routeRow = await ensureWebSocketRoute(page, routePath);
        await expect(routeRow.locator('code')).toHaveText(routePath);

        await createGreetBehavior(page, routePath);

        const response = await runGreetingTest(endpoint.websocketUrl);

        expect(response).toEqual({
            type: 'greeting',
            message: 'Hello Arjun!',
            topic: 'WebSocket',
        });

        const greetingRequest = {
            op: 'greet',
            name: 'Arjun',
            topic: 'WebSocket',
        };

        const expectedResponse = {
            type: 'greeting',
            message: 'Hello Arjun!',
            topic: 'WebSocket',
        };

        expect(response).toEqual(expectedResponse);
        console.log('Greeting response verified.');

        await verifyWebSocketConsoleActivity(page, {
            routePath,
            expectedRequest: greetingRequest,
            expectedResponse,
        });


        console.log('Greeting response verified.');

    } catch (error) {
        executionError = error;

    } finally {
        if (routeCreationAttempted) {
            try {
                await test.step('Cleanup temporary WebSocket route', async () => {
                    await deleteWebSocketRoute(page, routePath);
                });
            } catch (cleanupError) {
                if (executionError) {
                    throw new AggregateError(
                        [executionError, cleanupError],
                        'Test and cleanup both failed.'
                    );
                }

                throw cleanupError;
            }
        }
    }

    if (executionError) {
        throw executionError;
    }
});
