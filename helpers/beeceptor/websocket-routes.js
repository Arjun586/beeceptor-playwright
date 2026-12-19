
import { expect } from '@playwright/test';
import { openMockRules } from './dashboard.js';

// Find a WebSocket route by its exact path.
export async function findWebSocketRoute(rulesModal, routePath) {
    const websocketRows = rulesModal.locator(
        '.rule-row:has(img[alt="WebSocket"])'
    );

    let matchingRow = null;

    for (let i = 0; i < await websocketRows.count(); i++) {
        const row = websocketRows.nth(i);
        const currentPath = (await row.locator('code').innerText()).trim();

        if (currentPath === routePath) {
            if (matchingRow) {
                throw new Error(`Duplicate WebSocket routes: ${routePath}`);
            }

            matchingRow = row;
        }
    }

    return matchingRow;
}

// Create a route dedicated to this test execution.
export async function ensureWebSocketRoute(page, routePath) {
    let rulesModal = await openMockRules(page);

    let routeRow = await findWebSocketRoute(rulesModal, routePath);

    // A unique route should not normally already exist.
    if (routeRow) {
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
    routeRow = await findWebSocketRoute(rulesModal, routePath);

    if (!routeRow) {
        throw new Error(`Route was not saved: ${routePath}`);
    }

    console.log(`Temporary WebSocket route created: ${routePath}`);

    return routeRow;
}

// Delete one specific rule through the authenticated dashboard.
async function deleteRuleRow(page, row, description) {
    const deleteButton = row.locator(
        'button[aria-label*="Delete" i], ' +
        'button[data-bs-original-title*="Delete" i], ' +
        'button[title*="Delete" i]'
    );

    const count = await deleteButton.count();

    if (count !== 1) {
        throw new Error(
            `Expected one delete button for ${description}, found ${count}.`
        );
    }

    // Accept a native browser confirmation if Beeceptor uses one.
    page.once('dialog', dialog => dialog.accept());

    await deleteButton.click();

    // Handle an application-level confirmation dialog when present.
    const confirmButton = page.getByRole('button', {
        name: /^delete$/i,
    }).last();

    if (await confirmButton.isVisible().catch(() => false)) {
        await confirmButton.click();
    }

    await expect(row).toBeHidden({ timeout: 10000 });

    console.log(`Deleted ${description}`);
}

// Delete child behaviors first, then the exact temporary route.
export async function deleteWebSocketRoute(page, routePath) {
    let rulesModal = await openMockRules(page);
    let routeRow = await findWebSocketRoute(rulesModal, routePath);

    // The route may not have been created if setup failed early.
    if (!routeRow) {
        console.log(`No temporary route to clean up: ${routePath}`);
        return;
    }

    // Remove only behaviors belonging to this route.
    while (true) {
        routeRow = await findWebSocketRoute(rulesModal, routePath);

        if (!routeRow) break;

        const behaviorRows = routeRow.locator('xpath=..')
            .locator('.ms-3 .rule-row');

        if (await behaviorRows.count() === 0) break;

        await deleteRuleRow(
            page,
            behaviorRows.first(),
            `child behavior of ${routePath}`
        );
    }

    // Remove the parent WebSocket route.
    rulesModal = await openMockRules(page);
    routeRow = await findWebSocketRoute(rulesModal, routePath);

    if (routeRow) {
        await deleteRuleRow(page, routeRow, `WebSocket route ${routePath}`);
    }

    // Verify the exact route no longer exists.
    rulesModal = await openMockRules(page);

    const remainingRoute = await findWebSocketRoute(
        rulesModal,
        routePath
    );

    if (remainingRoute) {
        throw new Error(`Cleanup verification failed: ${routePath}`);
    }

    console.log(`Cleanup verified: ${routePath}`);
}

