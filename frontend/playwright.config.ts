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
        baseURL: 'http://127.0.0.1:4200',
        trace: 'on-first-retry',

    },
    webServer: {
        command: 'node tests/e2e/start-servers.mjs',
        url: 'http://127.0.0.1:4200',
        reuseExistingServer: false,
        env: {
            TODO_DB_PATH: 'd:/ProgettiD/todoList/frontend/tests/e2e/playwright-todos.sqlite3'
        },
        timeout: 120000
    },
    projects: [
        {
            name: 'chromium',
            use: { ...devices['Desktop Chrome'] }
        }
    ]
});
