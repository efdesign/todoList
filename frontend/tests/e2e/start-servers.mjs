import { createHash } from 'node:crypto';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { access, unlink } from 'node:fs/promises';
import { constants } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(fileURLToPath(new URL('../../../', import.meta.url)));
const frontendDir = path.join(root, 'frontend');
const backendDir = path.join(root, 'backend');
const worktreeKey = createHash('sha1').update(root).digest('hex').slice(0, 8);
const backendPort = process.env.TODO_BACKEND_PORT ?? String(8000 + (parseInt(worktreeKey.slice(0, 4), 16) % 1000));
const frontendPort = process.env.TODO_FRONTEND_PORT ?? String(4200 + (parseInt(worktreeKey.slice(4, 8), 16) % 1000));
const frontendUrl = process.env.TODO_FRONTEND_URL ?? `http://127.0.0.1:${frontendPort}`;
const dbPath = process.env.TODO_DB_PATH ?? path.join(frontendDir, 'tests', 'e2e', `playwright-todos-${worktreeKey}-${process.pid}.sqlite3`);
const env = {
    TODO_BACKEND_PORT: backendPort,
    TODO_DB_PATH: dbPath,
    TODO_FRONTEND_ORIGIN: frontendUrl,
    TODO_FRONTEND_PORT: frontendPort,
    TODO_FRONTEND_URL: frontendUrl
};

async function removeDatabase() {
    try {
        await access(dbPath, constants.F_OK);
        await unlink(dbPath);
    } catch {
        // Nothing to remove.
    }
}

async function killPort(port) {
    if (process.platform !== 'win32') {
        return;
    }

    const finder = spawn('cmd', ['/c', `for /f "tokens=5" %a in ('netstat -ano ^| findstr :${port}') do taskkill /F /PID %a`], {
        stdio: 'ignore',
        shell: false
    });

    await once(finder, 'exit');
}

function spawnProcess(command, args, cwd, env, shell = false) {
    const child = spawn(command, args, {
        cwd,
        env: { ...process.env, ...env },
        stdio: 'inherit',
        shell
    });

    return child;
}

const backend = spawnProcess('uv', ['run', '--directory', backendDir, 'python', 'run_backend.py'], backendDir, env);
const frontend = spawnProcess('corepack', ['pnpm', 'run', 'start', '--', '--host', '127.0.0.1', '--port', frontendPort], frontendDir, env);

const shutdown = async () => {
    backend.kill();
    frontend.kill();
    await removeDatabase();
    process.exit(0);
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

await killPort(Number(frontendPort));
await killPort(Number(backendPort));

await Promise.all([once(backend, 'spawn'), once(frontend, 'spawn')]);
process.stdout.write(`Frontend ready on ${frontendUrl}\n`);
await Promise.all([once(backend, 'exit'), once(frontend, 'exit')]);
