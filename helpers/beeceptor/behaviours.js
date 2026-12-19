
import { expect } from '@playwright/test';
import { openMockRules } from './dashboard.js';
import { findWebSocketRoute } from './websocket-routes.js';

const EXPECTED_PAYLOAD = [
    '{',
    '  "type": "greeting",',
    '  "message": "Hello {{body "name"}}!",',
    '  "topic": "{{body "topic"}}"',
    '}',
].join('\n');

// Open the form to create a greeting behavior for a new route.
async function openGreetCreationForm(page, routePath) {
    const rulesModal = await openMockRules(page);

    const routeRow = await findWebSocketRoute(
        rulesModal,
        routePath
    );

    if (!routeRow) {
        throw new Error(`WebSocket route not found: ${routePath}`);
    }

    const routeContainer = routeRow.locator('xpath=..');
    const addBehavior = routeContainer.getByLabel('Add behavior');

    await expect(addBehavior).toBeVisible();


    await addBehavior.selectOption('reply');

    const heading = page.getByRole('heading', {
        name: 'Add WebSocket behavior',
        exact: true,
    });

    await expect(heading).toBeVisible();

    await page.getByRole('button', {
        name: '+ Add condition',
        exact: true,
    }).click();

    return heading;
}

// Configure the greeting response.
async function setGreetConfiguration(page) {
    const editor = page.locator('.v2-rule-editor:visible');

    await expect(editor).toHaveCount(1);

    const selects = editor.locator('select:visible');

    await expect(selects).toHaveCount(5);

    await selects.nth(0).selectOption('message');
    await selects.nth(1).selectOption('body_param');
    await selects.nth(2).selectOption('equals');
    await selects.nth(3).selectOption('send');
    await selects.nth(4).selectOption('json');

    const inputs = editor.locator('input[type="text"]:visible');

    await expect(inputs).toHaveCount(3);

    await inputs.nth(0).fill('op');
    await inputs.nth(1).fill('greet');

    await page.locator('#ws-delay-0').fill('0');
    await page.locator('#ws-payload-0').fill(EXPECTED_PAYLOAD);

    await page.getByLabel('Enable dynamic mock responses').check();
}

// Create and save the greeting behavior.
export async function createGreetBehavior(page, routePath) {
    const heading = await openGreetCreationForm(page, routePath);


    await setGreetConfiguration(page);

    const saveButton = page.locator('#saveV2Rule');

    await expect(saveButton).toBeVisible();
    await expect(saveButton).toBeEnabled();

    await saveButton.click();

    await expect(heading).toBeHidden();

    console.log('Greeting behavior created successfully.');
}
