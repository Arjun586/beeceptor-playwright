import { expect } from '@playwright/test';
import {
    ENDPOINT_URL,
    MOCK_RULES_SELECTOR,
} from '../../config/test.config.js';


// Open the dashboard only when it isn't already loaded.
export async function openDashboard(page) {
    const targetUrl = new URL(ENDPOINT_URL);
    const currentUrl = new URL(page.url());

    const currentPath = currentUrl.pathname.replace(/\/+$/, '');
    const targetPath = targetUrl.pathname.replace(/\/+$/, '');

    const alreadyOnDashboard =
        currentUrl.origin === targetUrl.origin &&
        currentPath === targetPath;

    // Avoid unnecessary dashboard navigation.
    if (!alreadyOnDashboard) {
        await page.goto(ENDPOINT_URL, {
            waitUntil: 'domcontentloaded',
        });
    }

    // Detect missing or expired authentication.
    if (/login|signin/i.test(new URL(page.url()).pathname)) {
        throw new Error(
            'Authentication failed. Please regenerate the Beeceptor session.'
        );
    }

    // Verify dashboard accessibility.
    const mockRules = page.locator(MOCK_RULES_SELECTOR);

    try {
        await expect(mockRules).toBeVisible({ timeout: 10000 });
        await expect(mockRules).toHaveText(/^Mock Rules\s*\(\d+\)$/);
    } catch {
        throw new Error(
            `Beeceptor dashboard could not be verified. Current URL: ${page.url()}`
        );
    }
}


// Open Mock Rules and return to the rules list if an editor was left open.
export async function openMockRules(page) {
    const rulesModal = page.locator('.allRules');
    const rulesHeading = rulesModal.getByRole('heading', {
        name: 'Mock Rules',
        exact: true,
    });

    if (await rulesModal.isVisible()) {
        const cancelEditorButton = rulesModal.locator('#cancelV2Rule');

        if (await cancelEditorButton.isVisible()) {
            await cancelEditorButton.click();
        }

        await expect(rulesHeading).toBeVisible();

        return rulesModal;
    }

    // Ensure the dashboard is available.
    await openDashboard(page);

    const mockRules = page.locator(MOCK_RULES_SELECTOR);

    await expect(mockRules).toHaveCount(1);
    await expect(mockRules).toBeVisible();

    // Open the modal.
    await mockRules.click();

    await expect(rulesModal).toBeVisible();
    await expect(rulesHeading).toBeVisible();

    return rulesModal;
}

// Close Mock Rules if it is currently open.
export async function closeMockRules(page) {
    const rulesModal = page.locator('.allRules');

    if (!await rulesModal.isVisible()) {
        return;
    }

    const cancelEditorButton = rulesModal.locator('#cancelV2Rule');

    if (await cancelEditorButton.isVisible()) {
        await cancelEditorButton.click();
    }

    const closeButton = rulesModal.locator('button[data-bs-dismiss="modal"]');

    await expect(closeButton).toBeVisible();
    await closeButton.click();

    await expect(rulesModal).toBeHidden();
}

