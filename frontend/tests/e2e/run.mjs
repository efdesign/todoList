import { createHash } from 'node:crypto';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(fileURLToPath(new URL('../../../', import.meta.url)));
const worktreeKey = createHash('sha1').update(root).digest('hex').slice(0, 8);
const backendPort = String(8000 + (parseInt(worktreeKey.slice(0, 4), 16) % 1000));
const frontendPort = String(4200 + (parseInt(worktreeKey.slice(4, 8), 16) % 1000));
const frontendUrl = `http://127.0.0.1:${frontendPort}`;
const dbPath = path.join(root, 'frontend', 'tests', 'e2e', `playwright-todos-${worktreeKey}-${process.pid}.sqlite3`);

const env = {
    ...process.env,
    TODO_BACKEND_PORT: backendPort,
    TODO_DB_PATH: dbPath,
    TODO_FRONTEND_ORIGIN: frontendUrl,
    TODO_FRONTEND_PORT: frontendPort,
    TODO_FRONTEND_URL: frontendUrl
};

const child = spawn('corepack', ['pnpm', 'exec', 'playwright', 'test', ...process.argv.slice(2)], {
    cwd: path.join(root, 'frontend'),
    env,
    stdio: 'inherit'
});

child.on('exit', (code) => {
    process.exit(code ?? 1);
});
