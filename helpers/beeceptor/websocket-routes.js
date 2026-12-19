import { expect } from '@playwright/test';
import { WEBSOCKET_ROUTE_PATH } from '../../config/test.config.js';
import { openMockRules } from './dashboard.js';

// Find a WebSocket route by its exact path.
export async function findWebSocketRoute(rulesModal, routePath) {

    // Select only top-level rows representing WebSocket routes.
    const websocketRows = rulesModal.locator(
        '.rule-row:has(img[alt="WebSocket"])'
    );

    let matchingRow = null;

    // Inspect each WebSocket route.
    for (let i = 0; i < await websocketRows.count(); i++) {

        const row = websocketRows.nth(i);
        const pathElement = row.locator('code');

        // Verify that the route has exactly one path element.
        await expect(pathElement).toHaveCount(1);

        const currentPath = (await pathElement.innerText()).trim();

        // Match the complete route path, not a partial string.
        if (currentPath === routePath) {

            // Detect duplicate matching routes instead of guessing.
            if (matchingRow !== null) {
                throw new Error(
                    `Duplicate WebSocket routes found for ${routePath}`
                );
            }

            matchingRow = row;
        }
    }

    return matchingRow;
}


// Reuse the existing WebSocket route or create it when missing.
export async function ensureWebSocketRoute(page) {

    // Open the endpoint's Mock Rules panel.
    let rulesModal = await openMockRules(page);

    // Check whether the required WebSocket route already exists.
    let routeRow = await findWebSocketRoute(
        rulesModal,
        WEBSOCKET_ROUTE_PATH
    );

    // Reuse the route when it already exists.
    if (routeRow) {
        console.log(
            `Reusing existing WebSocket route: ${WEBSOCKET_ROUTE_PATH}`
        );

        return routeRow;
    }

    console.log('WebSocket route not found. Creating it.');



    // Open the dropdown beside the New Rule button.
    const newRuleDropdown = rulesModal.getByRole('button', {
        name: 'Toggle Dropdown',
        exact: true,
    });

    await expect(newRuleDropdown).toBeVisible();
    await newRuleDropdown.click();

    // Select WebSocket Route from the creation menu.
    const websocketOption = page.getByText('WebSocket Route', {
        exact: true,
    });

    await expect(websocketOption).toBeVisible();
    await websocketOption.click();

    // Locate and configure the WebSocket route path.
    const routePathInput = page.getByPlaceholder('e.g. /api/path', {
        exact: true,
    });

    await expect(routePathInput).toBeVisible();
    await routePathInput.fill(WEBSOCKET_ROUTE_PATH);

    // Verify the configured path before saving.
    await expect(routePathInput).toHaveValue(WEBSOCKET_ROUTE_PATH);

    // Save the new WebSocket route.
    const saveButton = page.locator('#saveV2Rule');

    await expect(saveButton).toBeVisible();
    await expect(saveButton).toBeEnabled();
    await saveButton.click();

    // Verify that the route editor has closed.
    await expect(routePathInput).toBeHidden();

    // Reload the dashboard and inspect the saved configuration.
    rulesModal = await openMockRules(page);

    routeRow = await findWebSocketRoute(
        rulesModal,
        WEBSOCKET_ROUTE_PATH
    );

    // Fail if the route was not actually saved.
    if (!routeRow) {
        throw new Error(
            `WebSocket route ${WEBSOCKET_ROUTE_PATH} was not saved successfully.`
        );
    }

    // Confirm that the saved route is a WebSocket route.
    await expect(
        routeRow.locator('img[alt="WebSocket"]')
    ).toBeVisible();

    console.log(
        `WebSocket route created successfully: ${WEBSOCKET_ROUTE_PATH}`
    );

    return routeRow;
}