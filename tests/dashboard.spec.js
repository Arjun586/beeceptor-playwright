

import { test, expect } from '@playwright/test';

// Reuse the previously saved Beeceptor session.
test.use({
    storageState: 'playwright/.auth/beeceptor.json',
});

// Centralized configuration
const ENDPOINT_URL = 'https://app.beeceptor.com/console/websocket-test';

const MOCK_RULES_SELECTOR = 'a[data-bs-target=".allRules"]';

// Open the authenticated Beeceptor dashboard.
async function openDashboard(page) {
    await page.goto(ENDPOINT_URL);

    await expect(page).not.toHaveURL(/login|signin/i);
}

// Open and verify the Mock Rules modal.
async function openMockRules(page) {
    await openDashboard(page);

    const mockRules = page.locator(MOCK_RULES_SELECTOR);

    await expect(mockRules).toHaveCount(1);
    await expect(mockRules).toHaveText(
        /^Mock Rules\s*\(\d+\)$/
    );
    await expect(mockRules).toBeVisible();

    await mockRules.click();

    const rulesModal = page.locator('.allRules');

    await expect(rulesModal).toBeVisible();

    await expect(
        rulesModal.getByRole('heading', {
            name: 'Mock Rules',
            exact: true,
        })
    ).toBeVisible();

    return rulesModal;
}

// Find a specific behavior and open its editor.
async function openBehaviorEditor(
    page,
    { buttonName, conditionText }
) {
    const rulesModal = await openMockRules(page);

    const behaviorButton = rulesModal.getByRole('button', {
        name: buttonName,
        exact: true,
    });

    await expect(behaviorButton).toHaveCount(1);

    const behaviorRow = behaviorButton.locator(
        'xpath=ancestor::div[contains(concat(" ", normalize-space(@class), " "), " rule-row ")][1]'
    );

    await expect(behaviorRow).toContainText(conditionText);

    const editButton = behaviorRow.getByTitle('Edit rule');

    await expect(editButton).toBeVisible();

    await editButton.click();

    return rulesModal;
}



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


test('opens authenticated Beeceptor dashboard', async ({ page }) => {
    await openDashboard(page);

    const pageContent = await page.locator('body').innerText();

    console.log('Current URL:', page.url());
    console.log('Page title:', await page.title());
    console.log(pageContent.slice(0, 1800));

    await page.screenshot({
        path: 'test-results/beeceptor-dashboard.png',
        fullPage: true,
    });
});


test('opens the existing WebSocket mock rules panel', async ({ page }) => {
    const rulesModal = await openMockRules(page);

    const routeLabel = rulesModal.getByText('/ws/test', {
        exact: true,
    });

    await expect(routeLabel).toBeVisible();

    console.log('Mock Rules panel opened successfully.');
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
