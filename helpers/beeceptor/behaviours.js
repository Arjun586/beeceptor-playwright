
import { expect } from '@playwright/test';
import { WEBSOCKET_ROUTE_PATH } from '../../config/test.config.js';
import { openMockRules } from './dashboard.js';
import { findWebSocketRoute } from './websocket-routes.js';

// Keep the expected dynamic response in one place.
const EXPECTED_PAYLOAD = `{
  "type": "greeting",
  "message": "Hello {{body "name"}}!",
  "topic": "{{body "topic"}}"
}`;

// Open the required WebSocket route's behavior list.
async function getRouteContainer(page) {
    const rulesModal = await openMockRules(page);

    const routeRow = await findWebSocketRoute(
        rulesModal,
        WEBSOCKET_ROUTE_PATH
    );

    if (!routeRow) {
        throw new Error(
            `WebSocket route not found: ${WEBSOCKET_ROUTE_PATH}`
        );
    }

    return routeRow.locator('xpath=..');
}

// Find the existing greeting or its legacy JSON behavior.
async function findGreetingBehavior(routeContainer) {
    const rows = routeContainer.locator('.ms-3 .rule-row');

    const greetingMatches = [];
    const jsonCandidates = [];

    for (let i = 0; i < await rows.count(); i++) {
        const row = rows.nth(i);
        const text = await row.innerText();

        const behaviorButton = row.locator('button')
            .filter({ hasText: '→' })
            .first();

        const label = await behaviorButton.innerText();

        if (/op equals greet/i.test(text)) {
            greetingMatches.push(row);
        }

        if (label.trim() === 'On message → Send JSON') {
            jsonCandidates.push(row);
        }
    }

    if (greetingMatches.length > 1) {
        throw new Error(
            'Multiple greeting behaviors found. Resolve duplicates manually.'
        );
    }

    if (greetingMatches.length === 1) {
        return greetingMatches[0];
    }

    // Support the existing greeting if its condition was modified.
    if (jsonCandidates.length === 1) {
        return jsonCandidates[0];
    }

    if (jsonCandidates.length > 1) {
        throw new Error(
            'Multiple JSON message behaviors found. Cannot safely identify the greeting.'
        );
    }

    return null;
}

// Open an existing behavior or create a new one.
async function openGreetingEditor(page, routeContainer) {
    const behaviorRow = await findGreetingBehavior(routeContainer);

    if (behaviorRow) {
        console.log('Existing greeting behavior found. Reusing it.');

        await behaviorRow.locator('button')
            .filter({ hasText: '→' })
            .first()
            .click();

        const heading = page.getByRole('heading', {
            name: 'Edit WebSocket behavior',
            exact: true
        });

        await expect(heading).toBeVisible();

        return { created: false, heading };
    }

    console.log('Greeting behavior missing. Creating it.');

    const addBehavior = routeContainer.getByLabel('Add behavior');

    await expect(addBehavior).toBeVisible();
    await addBehavior.selectOption('reply');

    const heading = page.getByRole('heading', {
        name: 'Add WebSocket behavior',
        exact: true
    });

    await expect(heading).toBeVisible();

    // Add the message-body condition.
    await page.getByRole('button', {
        name: '+ Add condition',
        exact: true
    }).click();

    return { created: true, heading };
}

// Check whether the existing configuration is already correct.
async function isGreetingConfigured(page) {
    const selects = page.locator('select:visible');
    const inputs = page.locator('input[type="text"]:visible');

    await expect(selects).toHaveCount(5);
    await expect(inputs).toHaveCount(3);

    const selectValues = await selects.evaluateAll(
        elements => elements.map(element => element.value)
    );

    const inputValues = await inputs.evaluateAll(
        elements => elements.map(element => element.value)
    );

    return (
        JSON.stringify(selectValues) === JSON.stringify([
            'message',
            'body_param',
            'equals',
            'send',
            'json'
        ]) &&
        inputValues[0] === 'op' &&
        inputValues[1] === 'greet' &&
        await page.locator('#ws-delay-0').inputValue() === '0' &&
        await page.locator('#ws-payload-0').inputValue() === EXPECTED_PAYLOAD &&
        await page.getByLabel(
            'Enable dynamic mock responses'
        ).isChecked()
    );
}

// Configure all required greeting fields.
async function setGreetingConfiguration(page) {
    const selects = page.locator('select:visible');

    await expect(selects).toHaveCount(5);

    await selects.nth(0).selectOption('message');
    await selects.nth(1).selectOption('body_param');
    await selects.nth(2).selectOption('equals');
    await selects.nth(3).selectOption('send');
    await selects.nth(4).selectOption('json');

    const inputs = page.locator('input[type="text"]:visible');

    await expect(inputs).toHaveCount(3);

    await inputs.nth(0).fill('op');
    await inputs.nth(1).fill('greet');

    await page.locator('#ws-delay-0').fill('0');
    await page.locator('#ws-payload-0').fill(EXPECTED_PAYLOAD);

    await page.getByLabel(
        'Enable dynamic mock responses'
    ).check();
}

// Save and report meaningful errors.
async function saveGreetingBehavior(page, heading) {
    const saveButton = page.locator('#saveV2Rule');

    await expect(saveButton).toBeVisible();
    await expect(saveButton).toBeEnabled();

    await saveButton.click();

    try {
        await expect(heading).toBeHidden({ timeout: 15000 });
    } catch {
        throw new Error(
            'Greeting behavior could not be saved. ' +
            'Check Beeceptor validation messages.'
        );
    }
}

// Manage the greeting behavior idempotently.
export async function configureGreetBehavior(page) {
    let routeContainer = await getRouteContainer(page);

    const { created, heading } = await openGreetingEditor(
        page,
        routeContainer
    );

    // Avoid unnecessary updates when configuration is already correct.
    if (!created && await isGreetingConfigured(page)) {
        console.log('Greeting behavior is already correctly configured.');

        await page.locator('#cancelV2Rule').click();
        return;
    }

    console.log(
        created
            ? 'Configuring new greeting behavior.'
            : 'Updating incorrect greeting configuration.'
    );

    await setGreetingConfiguration(page);

    await saveGreetingBehavior(page, heading);

    // Reopen the dashboard and verify the persisted configuration.
    routeContainer = await getRouteContainer(page);

    const savedBehavior = await findGreetingBehavior(routeContainer);

    if (!savedBehavior) {
        throw new Error(
            'Greeting behavior was not found after saving.'
        );
    }

    await savedBehavior.locator('button')
        .filter({ hasText: '→' })
        .first()
        .click();

    const editHeading = page.getByRole('heading', {
        name: 'Edit WebSocket behavior',
        exact: true
    });

    await expect(editHeading).toBeVisible();

    const verified = await isGreetingConfigured(page);

    if (!verified) {
        throw new Error(
            'Greeting behavior persistence verification failed.'
        );
    }

    await page.locator('#cancelV2Rule').click();

    console.log('Greeting behavior saved and verified successfully.');
}
