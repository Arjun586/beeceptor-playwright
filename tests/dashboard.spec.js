
import { test, expect } from '@playwright/test';

test('Beeceptor homepage loads successfully', async ({ page }) => {

    // Navigate to Beeceptor
    await page.goto('https://beeceptor.com', {
        waitUntil: 'domcontentloaded',
    });

    // Verify that we are on Beeceptor
    await expect(page).toHaveURL(/beeceptor\.com/);

});


// Reuse the previously saved Beeceptor session.
test.use({
    storageState: 'playwright/.auth/beeceptor.json',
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

});

