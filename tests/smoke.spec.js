import { test, expect } from '@playwright/test';

// Verify that the Beeceptor homepage is accessible.
test('Beeceptor homepage loads successfully', async ({ page }) => {

    await page.goto('https://beeceptor.com', {
        waitUntil: 'domcontentloaded',
    });

    await expect(page).toHaveURL(/beeceptor\.com/);

});