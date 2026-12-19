
import { defineConfig, devices } from '@playwright/test';
import { AUTH_STATE_PATH } from './config/test.config.js';

export default defineConfig({
    testDir: './tests',

    timeout: 30000,

    expect: {
        timeout: 5000,
    },

    reporter: [['html', { open: 'never' }], ['list']],

    use: {
        browserName: 'chromium',
        ...devices['Desktop Chrome'],
        channel: 'chrome',
        headless: true,
        actionTimeout: 10000,
        trace: 'retain-on-failure',
    },

    projects: [
        {
            // Validate authentication before running dashboard tests.
            name: 'auth-setup',
            testMatch: /auth\.setup\.js/,
        },
        {
            // Run dashboard tests after authentication passes.
            name: 'chromium',
            testMatch: /\.spec\.js$/,
            dependencies: ['auth-setup'],

            // Reuse the saved session.
            use: {
                storageState: AUTH_STATE_PATH,
            },
        },
    ],
});
