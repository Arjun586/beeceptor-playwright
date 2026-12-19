
import { test, expect } from '@playwright/test';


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

    // Open our existing endpoint dashboard.
    await page.goto(
        'https://app.beeceptor.com/console/websocket-test'
    );

    // Ensure we weren't redirected to the login page.
    await expect(page).not.toHaveURL(/login|signin/i);

    // Inspect the actual dashboard content.
    const pageContent = await page.locator('body').innerText();

    console.log('Current URL:', page.url());
    console.log('Page title:', await page.title());

    console.log('\n--- Dashboard content ---');
    console.log(pageContent.slice(0, 1800));

    // Save a screenshot for inspection.
    await page.screenshot({
        path: 'test-results/beeceptor-dashboard.png',
        fullPage: true,
    });

});


test('opens the existing WebSocket mock rules panel', async ({ page }) => {

    await page.goto(
        'https://app.beeceptor.com/console/websocket-test'
    );

    // Locate only the Mock Rules anchor.
    const mockRules = page.locator(
        'a[data-bs-target=".allRules"]'
    );

    // Verify locator uniqueness.
    await expect(mockRules).toHaveCount(1);

    // Verify the label, regardless of the rule count.
    await expect(mockRules).toHaveText(
        /^Mock Rules\s*\(\d+\)$/
    );

    await expect(mockRules).toBeVisible();

    // Open Mock Rules.
    await mockRules.click();

    // Verify the modal opened successfully.
    await expect(
        page.getByRole('heading', {
            name: 'Mock Rules',
            exact: true,
        })
    ).toBeVisible();

    console.log('Mock Rules panel opened successfully.');


    // Scope our inspection to the Mock Rules modal.
    const rulesModal = page.locator('.allRules');

    await expect(rulesModal).toBeVisible();

    // Locate the existing WebSocket route.
    const routeLabel = rulesModal.getByText('/ws/test', {
        exact: true,
    });

    await expect(routeLabel).toBeVisible();

});


test('opens the greet WebSocket behavior editor', async ({ page }) => {
    await page.goto(
        'https://app.beeceptor.com/console/websocket-test'
    );

    // Locate only the Mock Rules anchor.
    const mockRules = page.locator(
        'a[data-bs-target=".allRules"]'
    );

    // Verify locator uniqueness.
    await expect(mockRules).toHaveCount(1);

    // Verify the label, regardless of the rule count.
    await expect(mockRules).toHaveText(
        /^Mock Rules\s*\(\d+\)$/
    );

    await expect(mockRules).toBeVisible();

    // Open Mock Rules.
    await mockRules.click();

    const rulesModal = page.locator('.allRules');
    await expect(rulesModal).toBeVisible();

    // Locate the behavior by its trigger and action.
    const greetBehavior = rulesModal.getByRole('button', {
        name: 'On message → Send JSON',
        exact: true,
    });

    // Ensure that the behavior is uniquely identifiable.
    await expect(greetBehavior).toHaveCount(1);

    // Find the closest parent representing this behavior row.
    const behaviorRow = greetBehavior.locator(
        'xpath=ancestor::div[contains(concat(" ", normalize-space(@class), " "), " rule-row ")][1]'
    );

    // Confirm that this is specifically the greet behavior.
    await expect(behaviorRow).toContainText('op equals greet');

    // Locate and click the edit button within this behavior only.
    const editButton = behaviorRow.getByTitle('Edit rule');

    await expect(editButton).toBeVisible();
    await editButton.click();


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
