import { expect } from '@playwright/test';
import { closeMockRules } from './dashboard.js';

// Parse and verify the JSON payload shown in a console message row.
async function expectMessageJson(messageRow, expectedPayload) {
    const payloadCell = messageRow.locator('td code.text-body');

    await expect(payloadCell).toBeVisible();

    const rawText = await payloadCell.textContent();

    if (!rawText) {
        throw new Error('Console message row did not contain a JSON payload.');
    }

    expect(JSON.parse(rawText)).toEqual(expectedPayload);
}

// Verify that Beeceptor's live request console recorded the WebSocket exchange.
export async function verifyWebSocketConsoleActivity(
    page,
    { routePath, expectedRequest, expectedResponse }
) {
    // Close Mock Rules so the live console behind it is visible.
    await closeMockRules(page);

    const connectionRow = page.locator('.event-row').filter({
        has: page.locator(`code[title="${routePath}"]`),
    });

    await expect(
        connectionRow,
        `Live console did not record a connection for ${routePath}`
    ).toBeVisible({ timeout: 10000 });

    // Expand the connection row if its message log isn't already open.
    const details = connectionRow.locator('.event-details');

    if (!await details.isVisible()) {
        await connectionRow.locator('.event-header').click();
    }

    await expect(details).toBeVisible();

    // Verify rule matching and both logged messages.
    await expect(
        connectionRow.locator('button[title="A rule matched"]')
    ).toBeVisible();

    const messageRows = details.locator('tbody tr');
    await expect(messageRows).toHaveCount(2);

    const incomingRow = messageRows.filter({
        has: page.locator('[aria-label="Client to Beeceptor"]'),
    });

    const outgoingRow = messageRows.filter({
        has: page.locator('[aria-label="Beeceptor to Client"]'),
    });

    await expect(incomingRow).toHaveCount(1);
    await expect(outgoingRow).toHaveCount(1);

    await expectMessageJson(incomingRow, expectedRequest);
    await expectMessageJson(outgoingRow, expectedResponse);

    await expect(
        outgoingRow.locator('button[title="View matched behavior"]')
    ).toBeVisible();

    console.log(`Live console activity verified for ${routePath}`);
}
