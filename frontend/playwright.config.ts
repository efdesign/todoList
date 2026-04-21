/// <reference types="node" />

import { defineConfig, devices } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

function loadEnvLocal(dir: string): void {
    try {
        const content = readFileSync(resolve(dir, '../.env.local'), 'utf-8');
        for (const line of content.split(/\r?\n/)) {
            const eqIdx = line.indexOf('=');
            if (eqIdx > 0) {
                const key = line.slice(0, eqIdx).trim();
                const val = line.slice(eqIdx + 1).trim();
                if (key && !process.env[key]) process.env[key] = val;
            }
        }
    } catch { /* no .env.local — use defaults */ }
}

loadEnvLocal(process.cwd());

const frontendPort = process.env.FRONTEND_PORT ?? '4200';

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
