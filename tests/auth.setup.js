
import {
    test as setup,
    expect,
    chromium
} from '@playwright/test';

import { existsSync } from 'node:fs';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';

import {
    AUTH_STATE_PATH,
    ENDPOINTS_PAGE_URL
} from '../config/test.config.js';

const AUTH_FILE = path.resolve(AUTH_STATE_PATH);

// Check whether the saved authentication session is still valid.
async function hasValidSession(browser) {

    if (!existsSync(AUTH_FILE)) {
        return false;
    }

    let context;

    try {
        context = await browser.newContext({
            storageState: AUTH_FILE
        });

        const page = await context.newPage();

        await page.goto(ENDPOINTS_PAGE_URL, {
            waitUntil: 'domcontentloaded'
        });

        // This heading is visible on Beeceptor's authenticated endpoints page.
        await expect(
            page.getByText('Your Endpoints', { exact: true }).first()
        ).toBeVisible({ timeout: 10000 });

        return true;

    } catch {
        return false;

    } finally {
        await context?.close();
    }
}


// Prepare authentication before running the actual tests.
setup('prepare Beeceptor authentication', async ({ browser }) => {

    // Allow time for manual login when authentication is needed.
    setup.setTimeout(240000);

    // Reuse an existing authenticated session.
    if (await hasValidSession(browser)) {

        console.log(
            'Saved Beeceptor session is valid. Reusing it.'
        );

        return;
    }

    console.log('No valid Beeceptor session found.');

    console.log(
        'Opening Chromium for manual Beeceptor authentication...'
    );

    // Open a visible browser only when login is required.
    const loginBrowser = await chromium.launch({
        headless: false
    });

    try {
        const context = await loginBrowser.newContext();
        const page = await context.newPage();

        // Open the account's endpoints page.
        await page.goto(ENDPOINTS_PAGE_URL, {
            waitUntil: 'domcontentloaded'
        });

        console.log('');
        console.log('Please complete Beeceptor login using OTP or SSO.');
        console.log('Waiting for the authenticated endpoints page...');
        console.log('');

        // Wait for the developer to complete authentication.
        await expect(
            page.getByText('Your Endpoints', { exact: true }).first()
        ).toBeVisible({
            timeout: 210000
        });

        // Create the authentication directory if it doesn't exist.
        await mkdir(path.dirname(AUTH_FILE), {
            recursive: true
        });

        // Save the newly authenticated browser state.
        await context.storageState({
            path: AUTH_FILE
        });

        console.log('');
        console.log('Beeceptor authentication saved successfully.');

    } catch (error) {

        throw new Error(
            'Beeceptor authentication was not completed. ' +
            'Please complete login and try again. ' +
            `Details: ${error.message}`
        );

    } finally {
        // Close the temporary login browser.
        await loginBrowser.close();
    }
});
