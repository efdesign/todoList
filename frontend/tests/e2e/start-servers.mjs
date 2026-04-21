import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { access, readFile, unlink } from 'node:fs/promises';
import { constants } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(fileURLToPath(new URL('../../../', import.meta.url)));
const frontendDir = path.join(root, 'frontend');
const backendDir = path.join(root, 'backend');
const dbPath = path.join(frontendDir, 'tests', 'e2e', `playwright-todos-${process.pid}.sqlite3`);

// Load .env.local from repo root for per-worktree port assignment.
async function loadEnvLocal() {
    try {
        const content = await readFile(path.join(root, '.env.local'), 'utf-8');
        const vars = {};
        for (const line of content.split(/\r?\n/)) {
            const eqIdx = line.indexOf('=');
            if (eqIdx > 0) {
                const key = line.slice(0, eqIdx).trim();
                const val = line.slice(eqIdx + 1).trim();
                if (key) vars[key] = val;
            }
        }
        return vars;
    } catch {
        return {};
    }
}

const envLocal = await loadEnvLocal();
const backendPort = envLocal.BACKEND_PORT ?? process.env.BACKEND_PORT ?? '8000';
const frontendPort = envLocal.FRONTEND_PORT ?? process.env.FRONTEND_PORT ?? '4200';

const venvPython = path.join(root, '.venv', 'Scripts', 'python.exe');
let pythonExecutable;
try {
    await access(venvPython, constants.F_OK);
    pythonExecutable = venvPython;
} catch {
    process.stderr.write(
        `[start-servers] WARNING: .venv not found at ${venvPython}.\n` +
        `  Run: node worktree-init.mjs  OR  python -m venv .venv && pip install -r backend/requirements.txt\n` +
        `  Falling back to "python" on PATH.\n`
    );
    pythonExecutable = 'python';
}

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

const portEnv = { BACKEND_PORT: backendPort, FRONTEND_PORT: frontendPort };

const backend = spawnProcess(pythonExecutable, ['run_backend.py'], backendDir, {
    ...portEnv,
    TODO_DB_PATH: dbPath
});
const frontend = spawnProcess('npm', ['run', 'start', '--', '--host', '127.0.0.1', '--port', frontendPort], frontendDir, {
    ...portEnv,
    TODO_DB_PATH: dbPath
}, true);

const shutdown = async () => {
    backend.kill();
    frontend.kill();
    await removeDatabase();
    process.exit(0);
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

await killPort(frontendPort);
await killPort(backendPort);

await Promise.all([once(backend, 'spawn'), once(frontend, 'spawn')]);
process.stdout.write(`Frontend ready on http://127.0.0.1:${frontendPort}\n`);
await Promise.all([once(backend, 'exit'), once(frontend, 'exit')]);
