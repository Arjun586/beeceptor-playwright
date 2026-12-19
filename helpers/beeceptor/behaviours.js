
import { expect } from '@playwright/test';
import { WEBSOCKET_ROUTE_PATH } from '../../config/test.config.js';
import { openMockRules } from './dashboard.js';
import { findWebSocketRoute } from './websocket-routes.js';

const EXPECTED_PAYLOAD = [
    '{',
    '  "type": "greeting",',
    '  "message": "Hello {{body "name"}}!",',
    '  "topic": "{{body "topic"}}"',
    '}',
].join('\n');


// Open the behavior editor using a tooltip-independent locator.
async function clickBehaviorEdit(row) {

    const editButton = row.locator(
        'button[aria-label="Edit rule"], ' +
        'button[data-bs-original-title="Edit rule"], ' +
        'button[title="Edit rule"]'
    );

    await expect(editButton).toHaveCount(1);
    await expect(editButton).toBeVisible();

    await editButton.click();
}

// Open the greeting editor or create a new reply behavior.
async function openGreetEditor(page) {
    const rulesModal = await openMockRules(page);

    const routeRow = await findWebSocketRoute(
        rulesModal,
        WEBSOCKET_ROUTE_PATH
    );

    if (!routeRow) {
        throw new Error(`WebSocket route not found: ${WEBSOCKET_ROUTE_PATH}`);
    }

    // Access behaviors belonging to this WebSocket route.
    const routeContainer = routeRow.locator('xpath=..');
    const behaviorRows = routeContainer.locator('.ms-3 .rule-row');
    const matches = [];

    for (let i = 0; i < await behaviorRows.count(); i++) {
        const row = behaviorRows.nth(i);
        const text = await row.innerText();

        if (
            text.includes('On message → Send JSON') &&
            text.includes('op equals greet')
        ) {
            matches.push(row);
        }
    }

    if (matches.length > 1) {
        throw new Error('Multiple greeting behaviors found.');
    }

    // Reuse the existing greeting behavior.
    if (matches.length === 1) {
        console.log('Existing greeting behavior found. Reusing it.');

        await clickBehaviorEdit(matches[0]);

        const heading = page.getByRole('heading', {
            name: 'Edit WebSocket behavior',
            exact: true,
        });

        await expect(heading).toBeVisible();

        return heading;
    }

    // Create a new reply behavior when none exists.
    console.log('Greeting behavior missing. Creating it.');

    const addBehavior = routeContainer.getByLabel('Add behavior');

    await expect(addBehavior).toBeVisible();
    await addBehavior.selectOption('reply');

    const heading = page.getByRole('heading', {
        name: 'Add WebSocket behavior',
        exact: true,
    });

    await expect(heading).toBeVisible();

    // Add the message-body condition.
    await page.getByRole('button', {
        name: '+ Add condition',
        exact: true,
    }).click();

    return heading;
}

// Configure the greeting response.
async function setGreetConfiguration(page) {
    const selects = page.locator('select:visible');

    await expect(selects).toHaveCount(5);

    await selects.nth(0).selectOption('message');
    await selects.nth(1).selectOption('body_param');
    await selects.nth(2).selectOption('equals');
    await selects.nth(3).selectOption('send');
    await selects.nth(4).selectOption('json');

    // Configure the condition.
    const inputs = page.locator('input[type="text"]:visible');

    await expect(inputs).toHaveCount(3);

    await inputs.nth(0).fill('op');
    await inputs.nth(1).fill('greet');

    // Configure the response.
    await page.locator('#ws-delay-0').fill('0');
    await page.locator('#ws-payload-0').fill(EXPECTED_PAYLOAD);

    await page.getByLabel('Enable dynamic mock responses').check();
}


async function isGreetConfigurationCorrect(page) {

    const selects = page.locator('select:visible');
    const inputs = page.locator('input[type="text"]:visible');

    await expect(selects).toHaveCount(5);
    await expect(inputs).toHaveCount(3);

    const selectValues = await selects.evaluateAll(
        elements => elements.map(element => element.value)
    );

    const inputValues = await inputs.evaluateAll(
        elements => elements.map(element => element.value)
    );

    return (
        JSON.stringify(selectValues) === JSON.stringify([
            'message',
            'body_param',
            'equals',
            'send',
            'json'
        ]) &&
        inputValues[0] === 'op' &&
        inputValues[1] === 'greet' &&
        await page.locator('#ws-delay-0').inputValue() === '0' &&
        await page.locator('#ws-payload-0').inputValue() === EXPECTED_PAYLOAD &&
        await page.getByLabel(
            'Enable dynamic mock responses'
        ).isChecked()
    );
}


// Save and verify the greeting behavior.

export async function configureGreetBehavior(page) {

    const heading = await openGreetEditor(page);

    // Skip saving when the existing configuration is correct.
    if (await isGreetConfigurationCorrect(page)) {

        console.log(
            'Greeting configuration already correct. Skipping save.'
        );

        await page.locator('#cancelV2Rule').click();
        return;
    }

    console.log('Greeting configuration needs updating.');

    await setGreetConfiguration(page);

    const saveButton = page.locator('#saveV2Rule');

    await expect(saveButton).toBeVisible();
    await expect(saveButton).toBeEnabled();

    await saveButton.click();

    await expect(heading).toBeHidden();

    // Reopen the saved behavior to verify persistence.
    const rulesModal = await openMockRules(page);

    const routeRow = await findWebSocketRoute(
        rulesModal,
        WEBSOCKET_ROUTE_PATH
    );

    if (!routeRow) {
        throw new Error('WebSocket route disappeared after saving.');
    }

    const rows = routeRow.locator('xpath=..')
        .locator('.ms-3 .rule-row');

    const matches = [];

    for (let i = 0; i < await rows.count(); i++) {
        const row = rows.nth(i);
        const text = await row.innerText();

        if (
            text.includes('On message → Send JSON') &&
            text.includes('op equals greet')
        ) {
            matches.push(row);
        }
    }

    if (matches.length !== 1) {
        throw new Error(
            `Expected one saved greeting behavior; found ${matches.length}.`
        );
    }

    await clickBehaviorEdit(matches[0]);

    const editHeading = page.getByRole('heading', {
        name: 'Edit WebSocket behavior',
        exact: true
    });

    await expect(editHeading).toBeVisible();

    // Confirm that the persisted configuration is correct.
    if (!(await isGreetConfigurationCorrect(page))) {
        throw new Error('Greeting configuration persistence verification failed.');
    }

    await page.locator('#cancelV2Rule').click();

    console.log('Greeting behavior saved and verified successfully.');
}

