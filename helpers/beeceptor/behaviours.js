
import { expect } from '@playwright/test';
import { openBehaviorEditor } from './dashboard.js';

export async function configureGreetBehavior(page) {
    // Open the existing greet behavior editor.
    await openBehaviorEditor(page, {
        buttonName: 'On message → Send JSON',
        conditionText: 'op equals greet',
    });

    const editorHeading = page.getByRole('heading', {
        name: 'Edit WebSocket behavior',
        exact: true,
    });

    await expect(editorHeading).toBeVisible();

    // Configure trigger, condition, action and payload format.
    const selects = page.locator('select:visible');

    await expect(selects).toHaveCount(5);

    await selects.nth(0).selectOption('message');
    await selects.nth(1).selectOption('body_param');
    await selects.nth(2).selectOption('equals');
    await selects.nth(3).selectOption('send');
    await selects.nth(4).selectOption('json');

    // Configure the message condition.
    const textInputs = page.locator('input[type="text"]:visible');

    await expect(textInputs).toHaveCount(3);

    await textInputs.nth(0).fill('op');
    await textInputs.nth(1).fill('greet');

    // Configure delay.
    await page.locator('#ws-delay-0').fill('0');

    // Configure dynamic JSON response.
    const expectedPayload = [
        '{',
        '  "type": "greeting",',
        '  "message": "Hello {{body "name"}}!",',
        '  "topic": "{{body "topic"}}"',
        '}',
    ].join('\n');

    await page.locator('#ws-payload-0').fill(expectedPayload);

    // Ensure dynamic responses are enabled.
    await page.getByLabel('Enable dynamic mock responses').check();

    // Save configuration.
    // Locate the Save button using its stable ID.
    const saveButton = page.locator('#saveV2Rule');

    // Verify the button is available.
    await expect(saveButton).toHaveCount(1);
    await expect(saveButton).toBeVisible();
    await expect(saveButton).toBeEnabled();

    // Save the configuration.
    await saveButton.click();

    // Verify that the editor has closed.
    await expect(editorHeading).toBeHidden();

    // Reopen the saved behavior to verify persistence.
    await openBehaviorEditor(page, {
        buttonName: 'On message → Send JSON',
        conditionText: 'op equals greet',
    });

    // Verify the saved configuration.
    await expect(page.locator('#ws-action-0')).toHaveValue('send');
    await expect(page.locator('#ws-delay-0')).toHaveValue('0');
    await expect(page.getByLabel('Payload format')).toHaveValue('json');

    await expect(page.locator('#ws-payload-0')).toHaveValue(
        expectedPayload
    );

    await expect(
        page.getByLabel('Enable dynamic mock responses')
    ).toBeChecked();

    console.log('Saved greet configuration verified successfully.');
}
