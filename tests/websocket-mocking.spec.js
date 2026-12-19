import { randomUUID } from 'node:crypto';
import { test, expect } from '@playwright/test';

import { WEBSOCKET_ROUTE_PATH } from '../config/test.config.js';
import { ensureEndpoint } from '../helpers/beeceptor/endpoints.js';
import {
    ensureWebSocketRoute,
    deleteWebSocketRoute,
} from '../helpers/beeceptor/websocket-routes.js';
import { createGreetBehavior } from '../helpers/beeceptor/behaviours.js';
import { verifyWebSocketConsoleActivity } from '../helpers/beeceptor/console.js';
import { sendWebSocketMessage } from '../helpers/websocket-client.js';

function createTemporaryRoutePath() {
    const basePath = WEBSOCKET_ROUTE_PATH.replace(/\/+$/, '');
    const runId = randomUUID().replaceAll('-', '');

    return `${basePath}/e2e-${runId}`;
}

test('Beeceptor WebSocket dynamic greeting E2E', async ({ page }) => {
    test.setTimeout(120000);

    const routePath = createTemporaryRoutePath();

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

    let routeCreationAttempted = false;
    let executionError;

    try {
        const endpoint = await test.step('Ensure Beeceptor endpoint exists', async () => {
            const result = await ensureEndpoint(page, routePath);
            expect(result.websocketUrl).toMatch(/^wss:\/\//);
            return result;
        });

        await test.step('Create temporary WebSocket route', async () => {
            routeCreationAttempted = true;
            const routeRow = await ensureWebSocketRoute(page, routePath);
            await expect(routeRow.locator('code')).toHaveText(routePath);
        });

        await test.step('Configure dynamic greeting behavior', async () => {
            await createGreetBehavior(page, routePath);
        });

        await test.step('Send WebSocket request and verify dynamic response', async () => {
            const response = await sendWebSocketMessage(
                endpoint.websocketUrl,
                greetingRequest
            );

            expect(response).toEqual(expectedResponse);
            console.log('Greeting response verified.');
        });

        await test.step('Verify exchange in Beeceptor live request console', async () => {
            await verifyWebSocketConsoleActivity(page, {
                routePath,
                expectedRequest: greetingRequest,
                expectedResponse,
            });
        });
    } catch (error) {
        executionError = error;
    } finally {
        if (routeCreationAttempted) {
            try {
                await test.step('Clean up temporary WebSocket route', async () => {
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
