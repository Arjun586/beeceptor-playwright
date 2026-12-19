import { expect } from '@playwright/test';
import { openMockRules } from './dashboard.js';

function escapeRegExp(value) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// Build a path-scoped locator so it never shifts onto another route after deletion.
export function getWebSocketRouteRow(rulesModal, routePath) {
    const exactPath = new RegExp(`^\\s*${escapeRegExp(routePath)}\\s*$`);

    return rulesModal
        .locator('.rule-row:has(img[alt="WebSocket"])')
        .filter({
            has: rulesModal.page().locator('code', { hasText: exactPath }),
        });
}


// Find a WebSocket route by its exact path.
export async function findWebSocketRoute(rulesModal, routePath) {
    const routeRow = getWebSocketRouteRow(rulesModal, routePath);
    const count = await routeRow.count();

    if (count > 1) {
        throw new Error(`Duplicate WebSocket routes: ${routePath}`);
    }

    return count === 1 ? routeRow : null;
}

// Create a route dedicated to this test execution.
export async function ensureWebSocketRoute(page, routePath) {
    let rulesModal = await openMockRules(page);
    const existingRoute = await findWebSocketRoute(rulesModal, routePath);

    // A unique route should not normally already exist.
    if (existingRoute) {
        throw new Error(`Temporary route already exists: ${routePath}`);
    }

    const newRuleDropdown = rulesModal.getByRole('button', {
        name: 'Toggle Dropdown',
        exact: true,
    });


    await newRuleDropdown.click();

    await page.getByText('WebSocket Route', {
        exact: true,
    }).click();

    const routePathInput = page.getByPlaceholder('e.g. /api/path', {
        exact: true,
    });

    await expect(routePathInput).toBeVisible();
    await routePathInput.fill(routePath);
    await expect(routePathInput).toHaveValue(routePath);

    const saveButton = page.locator('#saveV2Rule');

    await expect(saveButton).toBeEnabled();
    await saveButton.click();

    await expect(routePathInput).toBeHidden();

    rulesModal = await openMockRules(page);

    const routeRow = getWebSocketRouteRow(rulesModal, routePath);

    // Auto-wait for the newly saved route to appear in the rules list.
    await expect(routeRow).toHaveCount(1, { timeout: 10000 });
    await expect(routeRow).toBeVisible();

    console.log(`Temporary WebSocket route created: ${routePath}`);

    return routeRow;
}

// Click the delete button for one row and handle its confirmation prompt.
async function clickDeleteOnRow(page, row, description) {
    const deleteButton = row.locator(
        'button[aria-label*="Delete" i], ' +
        'button[data-bs-original-title*="Delete" i], ' +
        'button[title*="Delete" i]'
    );

    await expect(deleteButton, `Expected one delete button for ${description}`)
        .toHaveCount(1);

    const acceptDialog = dialog => dialog.accept();
    page.once('dialog', acceptDialog);

    try {
        await deleteButton.click();
    } finally {
        // Avoid leaving an unused dialog handler attached if no native prompt fired.
        page.off('dialog', acceptDialog);
    }

    // Handle an application-level confirmation modal if Beeceptor shows one.
    const confirmButton = page.getByRole('button', {
        name: /^delete$/i,
    }).last();

    if (await confirmButton.isVisible().catch(() => false)) {
        await confirmButton.click();
    }

    console.log(`Deleted ${description}`);
}

// Delete child behaviors first, then the exact temporary route.
export async function deleteWebSocketRoute(page, routePath) {
    const rulesModal = await openMockRules(page);
    const routeRow = getWebSocketRouteRow(rulesModal, routePath);

    // The route may not have been created if setup failed early.
    if (await routeRow.count() === 0) {
        console.log(`No temporary route to clean up: ${routePath}`);
        return;
    }

    const behaviorRows = routeRow.locator('xpath=..')
        .locator('.ms-3 .rule-row');

    let remainingBehaviors = await behaviorRows.count();

    // Remove behaviors belonging to this route one by one, verifying count drops each time.
    while (remainingBehaviors > 0) {
        await clickDeleteOnRow(
            page,
            behaviorRows.first(),
            `child behavior of ${routePath}`
        );

        remainingBehaviors -= 1;

        await expect(behaviorRows).toHaveCount(remainingBehaviors, {
            timeout: 10000,
        });
    }

    // Remove the parent WebSocket route and auto-wait until it disappears.
    await clickDeleteOnRow(page, routeRow, `WebSocket route ${routePath}`);
    await expect(routeRow).toHaveCount(0, { timeout: 10000 });

    console.log(`Cleanup verified: ${routePath}`);
}
