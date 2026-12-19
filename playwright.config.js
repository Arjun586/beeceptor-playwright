
import { defineConfig } from '@playwright/test';
import { AUTH_STATE_PATH } from './config/test.config.js';

export default defineConfig({
    testDir: './tests',

    timeout: 30000,

    expect: {
        timeout: 5000,
    },

    reporter: 'list',

    use: {
        browserName: 'chromium',
        headless: false,
        trace: 'retain-on-failure',
    },


    projects: [
        {
            // Validate authentication before running dashboard tests.
            name: 'auth-setup',
            testMatch: /auth\.setup\.js/,

            // Run the preflight without opening a visible browser.
            use: {
                headless: true,
            },
        },
        {
            // Run the actual dashboard tests after authentication passes.
            name: 'chromium',
            testMatch: /\.spec\.js$/,

            // Block this project when authentication setup fails.
            dependencies: ['auth-setup'],

            // Reuse the saved session in dashboard tests.
            use: {
                storageState: AUTH_STATE_PATH,
            },
        },
    ],

});
