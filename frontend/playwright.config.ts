/// <reference types="node" />

import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
    testDir: './tests/e2e',
    fullyParallel: false,
    forbidOnly: !!process.env.CI,
    retries: process.env.CI ? 2 : 0,
    workers: 1,
    reporter: 'list',
    use: {
        baseURL: process.env.TODO_FRONTEND_URL ?? 'http://127.0.0.1:4200',
        trace: 'on-first-retry',

    },
    webServer: {
        command: 'node tests/e2e/start-servers.mjs',
        url: process.env.TODO_FRONTEND_URL ?? 'http://127.0.0.1:4200',
        reuseExistingServer: false,
        timeout: 120000
    },
    projects: [
        {
            name: 'chromium',
            use: { ...devices['Desktop Chrome'] }
        }
    ]
});
