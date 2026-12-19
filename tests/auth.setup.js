
import { test as setup, expect } from '@playwright/test';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

// Keep authentication and endpoint configuration centralized.
const AUTH_FILE = path.resolve('playwright/.auth/beeceptor.json');
const ENDPOINT_URL = 'https://app.beeceptor.com/console/websocket-test';
const MOCK_RULES_SELECTOR = 'a[data-bs-target=".allRules"]';

setup('validates Beeceptor authentication', async ({ browser }) => {

    // Stop early if the saved authentication file is missing.
    if (!existsSync(AUTH_FILE)) {
        throw new Error(
            'Beeceptor authentication state is missing. ' +
            'Run the Playwright Codegen authentication command and sign in using OTP.'
        );
    }

    // Check that the saved authentication file is valid JSON.
    let authState;

    try {
        authState = JSON.parse(readFileSync(AUTH_FILE, 'utf8'));
    } catch {
        throw new Error(
            'Beeceptor authentication state is invalid. ' +
            'Generate a fresh authentication file using Codegen.'
        );
    }

    // Check that the file has the expected Playwright storage structure.
    if (
        !authState ||
        !Array.isArray(authState.cookies) ||
        !Array.isArray(authState.origins)
    ) {
        throw new Error(
            'Authentication file has an invalid structure. Please regenerate it.'
        );
    }

    // Create an isolated browser context using the saved session.
    const context = await browser.newContext({
        storageState: AUTH_FILE,
    });

    try {
        const page = await context.newPage();

        // Open the existing Beeceptor endpoint dashboard.
        await page.goto(ENDPOINT_URL, {
            waitUntil: 'domcontentloaded',
        });

        // Detect an explicit login redirect.
        const currentUrl = new URL(page.url());

        if (/login|signin/i.test(currentUrl.pathname)) {
            throw new Error(
                'Beeceptor session has expired or is not authenticated. ' +
                'Please log in again using OTP and regenerate the storage state.'
            );
        }

        // Verify that an authenticated endpoint dashboard is visible.
        const mockRules = page.locator(MOCK_RULES_SELECTOR);

        try {
            await expect(mockRules).toBeVisible({ timeout: 10000 });

            // Accept any rule count, including zero.
            await expect(mockRules).toHaveText(/^Mock Rules\s*\(\d+\)$/);

        } catch {
            throw new Error(
                `Could not verify the Beeceptor endpoint dashboard. ` +
                `Current URL: ${page.url()}. ` +
                'Check whether the session is valid, the endpoint exists, ' +
                'and the dashboard is accessible.'
            );
        }

        console.log('Beeceptor authentication verified successfully.');

    } finally {
        // Always close the temporary browser context.
        await context.close();
    }
});
