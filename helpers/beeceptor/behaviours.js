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

// Return the visible behavior editor and wait for it to be ready.
async function getBehaviorEditor(page) {
    const editor = page.getByRole('dialog', {
        name: 'Add WebSocket behavior',
        exact: true,
    });

    await expect(editor).toBeVisible();

    return editor;
}

// Locate a dropdown using an option that identifies that control.
function getSelectByOption(editor, optionValue) {
    return editor.locator(
        `select:has(option[value="${optionValue}"])`
    );
}

// Open the form to create a greeting behavior for the supplied route.
async function openGreetCreationForm(page, routePath) {
    const rulesModal = await openMockRules(page);

    const routeRow = await findWebSocketRoute(
        rulesModal,
        routePath
    );

    if (!routeRow) {
        throw new Error(`WebSocket route not found: ${routePath}`);
    }

    const routeContainer = routeRow.locator('..');
    const addBehavior = routeContainer.getByLabel('Add behavior');

    await expect(addBehavior).toBeVisible();
    await addBehavior.selectOption('reply');

    const editor = await getBehaviorEditor(page);

    const heading = editor.getByRole('heading', {
        name: 'Add WebSocket behavior',
        exact: true,
    });

    await expect(heading).toBeVisible();

    const addConditionButton = editor.getByRole('button', {
        name: '+ Add condition',
        exact: true,
    });

    await expect(addConditionButton).toBeVisible();
    await addConditionButton.click();

    return { editor, heading };
}

// Configure the greeting response using controls scoped to the editor.
async function setGreetConfiguration(editor) {
    const dropdowns = [
        { identifiesBy: 'message', value: 'message' },
        { identifiesBy: 'body_param', value: 'body_param' },
        { identifiesBy: 'equals', value: 'equals' },
        { identifiesBy: 'send', value: 'send' },
        { identifiesBy: 'json', value: 'json' },
    ];

    for (const { identifiesBy, value } of dropdowns) {
        const dropdown = getSelectByOption(editor, identifiesBy);

        await expect(
            dropdown,
            `Expected one dropdown containing option "${identifiesBy}"`
        ).toHaveCount(1);

        await dropdown.selectOption(value);
    }

    // These condition fields currently have no stable labels or IDs.
    // Keep them scoped to the editor and verify their count.
    const conditionInputs = editor.locator('input[type="text"]');

    await expect(conditionInputs).toHaveCount(3);

    await conditionInputs.nth(0).fill('op');
    await conditionInputs.nth(1).fill('greet');

    const delayInput = editor.locator('#ws-delay-0');
    const payloadInput = editor.locator('#ws-payload-0');

    await expect(delayInput).toHaveCount(1);
    await expect(payloadInput).toHaveCount(1);

    await delayInput.fill('0');
    await payloadInput.fill(EXPECTED_PAYLOAD);

    const dynamicResponsesToggle = editor.getByLabel(
        'Enable dynamic mock responses'
    );

    await expect(dynamicResponsesToggle).toBeVisible();
    await dynamicResponsesToggle.check();
}

// Create and save the greeting behavior.
export async function createGreetBehavior(page, routePath) {
    const { editor, heading } = await openGreetCreationForm(
        page,
        routePath
    );

    await setGreetConfiguration(editor);

    const saveButton = editor.locator('#saveV2Rule');

    await expect(saveButton).toHaveCount(1);
    await expect(saveButton).toBeVisible();
    await expect(saveButton).toBeEnabled();

    await saveButton.click();

    await expect(heading).toBeHidden();

    console.log('Greeting behavior created successfully.');
}