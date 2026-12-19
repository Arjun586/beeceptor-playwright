import { expect } from '@playwright/test';
import {
    ENDPOINT_NAME,
    ENDPOINTS_PAGE_URL,
    MOCK_RULES_SELECTOR,
    WEBSOCKET_ROUTE_PATH,
} from '../../config/test.config.js';

// Find an endpoint by its exact name in the account listing.
export async function findEndpoint(page) {

    // Match the endpoint's exact dashboard URL.
    const endpointLink = page.locator(
        `a[href="/console/${ENDPOINT_NAME}"]`
    );

    const count = await endpointLink.count();

    // More than one exact match indicates unexpected duplicate entries.
    if (count > 1) {
        throw new Error(
            `Multiple endpoints found with name: ${ENDPOINT_NAME}`
        );
    }

    // Return null when the endpoint does not exist.
    if (count === 0) {
        return null;
    }

    // Find the table row containing the endpoint.
    const row = endpointLink.locator('xpath=ancestor::tr[1]');

    // Identify whether the endpoint is private or public.
    const visibilityIcon = row.locator(
        'i[title="Private endpoint"], i[title="Public endpoint"]'
    );

    await expect(visibilityIcon).toHaveCount(1);

    const visibility = (
        await visibilityIcon.getAttribute('title')
    ).replace(' endpoint', '').toLowerCase();

    return { endpointLink, visibility };
}


// Reuse the endpoint or create it when missing.
export async function ensureEndpoint(
    page,
    websocketRoutePath = WEBSOCKET_ROUTE_PATH
) {

    // Validate the endpoint name before interacting with Beeceptor.
    if (!/^[a-zA-Z][a-zA-Z0-9-]{3,38}[a-zA-Z0-9]$/.test(ENDPOINT_NAME)) {
        throw new Error(`Invalid Beeceptor endpoint name: ${ENDPOINT_NAME}`);
    }

    // Open the account's endpoint listing.
    await page.goto(ENDPOINTS_PAGE_URL);

    // Verify that we are on the authenticated endpoints page.
    await expect(page).toHaveURL(/\/endpoints\/?$/);

    await expect(
        page.getByText('Your Endpoints', { exact: true }).first()
    ).toBeVisible();

    // Check whether the endpoint already exists.
    let endpoint = await findEndpoint(page);

    if (endpoint) {

        // Reuse the existing endpoint without modifying it.
        console.log(
            `Reusing existing ${endpoint.visibility} endpoint: ${ENDPOINT_NAME}`
        );

        await endpoint.endpointLink.click();

    } else {

        console.log(
            `Endpoint ${ENDPOINT_NAME} not found. Creating a free endpoint.`
        );

        // Open Beeceptor's free endpoint creation page.
        // Locate the endpoint creation link using its inspected href.
        const createEndpointLink = page.locator(
            'a[href="https://beeceptor.com"]'
        );

        // Verify the link before navigating.
        await expect(createEndpointLink).toHaveCount(1);
        await expect(createEndpointLink).toBeVisible();

        await createEndpointLink.click();


        // Enter the required endpoint name.
        const nameInput = page.locator('#channel');

        await expect(nameInput).toBeVisible();
        await nameInput.fill(ENDPOINT_NAME);

        // Confirm that the browser accepts the endpoint name.
        const isValid = await nameInput.evaluate(
            input => input.checkValidity()
        );

        if (!isValid) {
            throw new Error(
                `Beeceptor rejected endpoint name: ${ENDPOINT_NAME}`
            );
        }

        // Create the free endpoint.
        // Locate the actual submit button.
        const createButton = page.locator(
            'button[type="submit"]'
        ).filter({ hasText: 'Create Mock Server' });

        // Verify the button before submitting.
        await expect(createButton).toHaveCount(1);
        await expect(createButton).toBeVisible();
        await expect(createButton).toBeEnabled();

        // Create the endpoint.
        await createButton.click();

        // Wait for Beeceptor to open the newly created dashboard.
        await expect(page).toHaveURL(
            new RegExp(`/console/${ENDPOINT_NAME}/?$`),
            { timeout: 30000 }
        );
    }

    // Verify that the endpoint dashboard actually loaded.
    await expect(
        page.locator(MOCK_RULES_SELECTOR)
    ).toBeVisible();

    // Read the actual endpoint URL instead of assuming its domain.
    const endpointElement = page.locator('#endpointUrl');

    await expect(endpointElement).toBeVisible();

    const endpointText = await endpointElement.innerText();
    const match = endpointText.match(/https?:\/\/[^\s]+/);

    if (!match) {
        throw new Error(
            'Could not retrieve the Beeceptor endpoint URL.'
        );
    }

    const baseUrl = match[0];

    console.log(`Endpoint ready: ${baseUrl}`);

    // Return endpoint details for subsequent WebSocket tests.
    return {
        name: ENDPOINT_NAME,
        dashboardUrl: page.url(),
        baseUrl,
        websocketUrl:
            baseUrl.replace(/^https:/, 'wss:') + websocketRoutePath,
    };
}