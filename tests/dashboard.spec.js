

import { test, expect } from '@playwright/test';
import {
    ENDPOINT_NAME,
    WEBSOCKET_ROUTE_PATH,
} from '../config/test.config.js';
import { openBehaviorEditor } from '../helpers/beeceptor/dashboard.js';
import { ensureEndpoint } from '../helpers/beeceptor/endpoints.js';
import { ensureWebSocketRoute } from '../helpers/beeceptor/websocket-routes.js';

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


test('configures and saves the greet WebSocket behavior', async ({ page }) => {
    // Open the existing greet behavior editor.
    await openBehaviorEditor(page, {
        buttonName: 'On message → Send JSON',
        conditionText: 'op equals greet',
    });

    const editorHeading = page.getByRole('heading', {
        name: 'Edit WebSocket behavior',
        exact: true,
    });

    await expect(editorHeading).toBeVisible();

    // Configure trigger, condition, action and payload format.
    const selects = page.locator('select:visible');

    await expect(selects).toHaveCount(5);

    await selects.nth(0).selectOption('message');
    await selects.nth(1).selectOption('body_param');
    await selects.nth(2).selectOption('equals');
    await selects.nth(3).selectOption('send');
    await selects.nth(4).selectOption('json');

    // Configure the message condition.
    const textInputs = page.locator('input[type="text"]:visible');

    await expect(textInputs).toHaveCount(3);

    await textInputs.nth(0).fill('op');
    await textInputs.nth(1).fill('greet');

    // Configure delay.
    await page.locator('#ws-delay-0').fill('0');

    // Configure dynamic JSON response.
    const expectedPayload = [
        '{',
        '  "type": "greeting",',
        '  "message": "Hello {{body "name"}}!",',
        '  "topic": "{{body "topic"}}"',
        '}',
    ].join('\n');

    await page.locator('#ws-payload-0').fill(expectedPayload);

    // Ensure dynamic responses are enabled.
    await page.getByLabel('Enable dynamic mock responses').check();

    // Save configuration.
    // Locate the Save button using its stable ID.
    const saveButton = page.locator('#saveV2Rule');

    // Verify the button is available.
    await expect(saveButton).toHaveCount(1);
    await expect(saveButton).toBeVisible();
    await expect(saveButton).toBeEnabled();

    // Save the configuration.
    await saveButton.click();

    // Verify that the editor has closed.
    await expect(editorHeading).toBeHidden();

    // Reopen the saved behavior to verify persistence.
    await openBehaviorEditor(page, {
        buttonName: 'On message → Send JSON',
        conditionText: 'op equals greet',
    });

    // Verify the saved configuration.
    await expect(page.locator('#ws-action-0')).toHaveValue('send');
    await expect(page.locator('#ws-delay-0')).toHaveValue('0');
    await expect(page.getByLabel('Payload format')).toHaveValue('json');

    await expect(page.locator('#ws-payload-0')).toHaveValue(
        expectedPayload
    );

    await expect(
        page.getByLabel('Enable dynamic mock responses')
    ).toBeChecked();

    console.log('Saved greet configuration verified successfully.');
});
