import { expect } from '@playwright/test';
import {
    ENDPOINT_URL,
    MOCK_RULES_SELECTOR,
} from '../../config/test.config.js';

// Open and verify the authenticated Beeceptor dashboard.
export async function openDashboard(page) {

    // Navigate to the existing endpoint dashboard.
    await page.goto(ENDPOINT_URL, {
        waitUntil: 'domcontentloaded',
    });

    // Detect missing or expired authentication.
    if (/login|signin/i.test(new URL(page.url()).pathname)) {
        throw new Error(
            'Authentication failed. Please regenerate the Beeceptor session.'
        );
    }

    // Verify that the endpoint dashboard is actually accessible.
    const mockRules = page.locator(MOCK_RULES_SELECTOR);

    try {
        await expect(mockRules).toBeVisible({ timeout: 10000 });

        // Accept any number of existing mock rules, including zero.
        await expect(mockRules).toHaveText(/^Mock Rules\s*\(\d+\)$/);

    } catch {
        throw new Error(
            `Beeceptor dashboard could not be verified. Current URL: ${page.url()}. ` +
            'Check authentication, endpoint availability and dashboard access.'
        );
    }
}


// Open and verify the Mock Rules modal.
export async function openMockRules(page) {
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