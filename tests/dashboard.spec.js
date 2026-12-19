

import { test, expect } from '@playwright/test';
import {
    ENDPOINT_NAME,
    WEBSOCKET_ROUTE_PATH,
} from '../config/test.config.js';
import { openBehaviorEditor } from '../helpers/beeceptor/dashboard.js';
import { ensureEndpoint } from '../helpers/beeceptor/endpoints.js';
import { ensureWebSocketRoute } from '../helpers/beeceptor/websocket-routes.js';
import { configureGreetBehavior } from '../helpers/beeceptor/behaviours.js';

// Reuse the previously saved Beeceptor session.
test.use({
    storageState: 'playwright/.auth/beeceptor.json',
});





test('ensures Beeceptor endpoint exists', async ({ page }) => {

    // Find or create the required endpoint.
    const endpoint = await ensureEndpoint(page);

    // Verify the returned endpoint details.
    expect(endpoint.name).toBe(ENDPOINT_NAME);
    expect(endpoint.baseUrl).toMatch(/^https:\/\//);
    expect(endpoint.websocketUrl).toMatch(/^wss:\/\//);

    console.log('Endpoint setup verified successfully.');
    console.log('WebSocket URL:', endpoint.websocketUrl);
});

// Reuse the previously saved Beeceptor session.
test.use({
    storageState: 'playwright/.auth/beeceptor.json',
});


test('Beeceptor homepage loads successfully', async ({ page }) => {

    // Navigate to Beeceptor
    await page.goto('https://beeceptor.com', {
        waitUntil: 'domcontentloaded',
    });

    // Verify that we are on Beeceptor
    await expect(page).toHaveURL(/beeceptor\.com/);

});


test('ensures endpoint and WebSocket route exist', async ({ page }) => {

    // Ensure the endpoint exists before configuring its route.
    const endpoint = await ensureEndpoint(page);

    // Ensure the WebSocket route exists.
    const routeRow = await ensureWebSocketRoute(page);

    // Verify that the route was found or created.
    await expect(routeRow.locator('code'))
        .toHaveText(WEBSOCKET_ROUTE_PATH);

    console.log('Endpoint and WebSocket route are ready.');
    console.log('WebSocket URL:', endpoint.websocketUrl);
});



test('opens the greet WebSocket behavior editor', async ({ page }) => {

    await openBehaviorEditor(page, {
        buttonName: 'On message → Send JSON',
        conditionText: 'op equals greet',
    });


    // Verify the trigger.
    const trigger = page.getByRole('combobox', {
        name: /Condition/,
    });

    await expect(trigger).toHaveCount(1);
    await expect(trigger).toHaveValue('message');

    // Verify the message condition and operator.
    const selects = page.locator('select:visible');

    await expect(selects).toHaveCount(5);
    await expect(selects.nth(1)).toHaveValue('body_param');
    await expect(selects.nth(2)).toHaveValue('equals');

    // Verify the parameter name and value.
    const textInputs = page.locator('input[type="text"]:visible');

    await expect(textInputs).toHaveCount(3);

    await expect(textInputs.nth(0)).toHaveAttribute(
        'placeholder',
        'Param'
    );

    await expect(textInputs.nth(0)).toHaveValue('op');
    await expect(textInputs.nth(1)).toHaveValue('greet');

    // Verify the response action and delay.
    await expect(page.locator('#ws-action-0')).toHaveValue('send');
    await expect(page.locator('#ws-delay-0')).toHaveValue('0');

    // Verify the response format.
    await expect(page.getByLabel('Payload format')).toHaveValue('json');

    // Verify the exact dynamic response template.

    const expectedPayload = [
        '{',
        '  "type": "greeting",',
        '  "message": "Hello {{body "name"}}!",',
        '  "topic": "{{body "topic"}}"',
        '}',
    ].join('\n');

    const payload = page.locator('#ws-payload-0');

    await expect(payload).toHaveValue(expectedPayload);


    // Verify dynamic responses are enabled.
    await expect(
        page.getByLabel('Enable dynamic mock responses')
    ).toBeChecked();

    console.log('Greet behavior configuration verified successfully.');



});


test('configures and verifies greet behavior', async ({ page }) => {

    // Ensure the endpoint and route exist.
    await ensureEndpoint(page);
    await ensureWebSocketRoute(page);

    // Configure or reuse the greeting behavior.
    await configureGreetBehavior(page);
});
