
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