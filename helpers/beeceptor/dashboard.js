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
            waitUntil: 'domcontentloaded'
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


// Open Mock Rules only when the modal isn't already visible.
export async function openMockRules(page) {

    const rulesModal = page.locator('.allRules');

    // Reuse the existing modal.
    if (await rulesModal.isVisible()) {
        await expect(
            rulesModal.getByRole('heading', {
                name: 'Mock Rules',
                exact: true
            })
        ).toBeVisible();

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

    await expect(
        rulesModal.getByRole('heading', {
            name: 'Mock Rules',
            exact: true
        })
    ).toBeVisible();

    return rulesModal;
}


// Find a specific behavior and open its editor.
export async function openBehaviorEditor(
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