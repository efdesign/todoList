import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { access, unlink } from 'node:fs/promises';
import { constants } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(fileURLToPath(new URL('../../../', import.meta.url)));
const frontendDir = path.join(root, 'frontend');
const backendDir = path.join(root, 'backend');
const dbPath = path.join(frontendDir, 'tests', 'e2e', `playwright-todos-${process.pid}.sqlite3`);

const venvPython = path.join(root, '.venv', 'Scripts', 'python.exe');
let pythonExecutable;
try {
    await access(venvPython, constants.F_OK);
    pythonExecutable = venvPython;
} catch {
    process.stderr.write(
        `[start-servers] WARNING: .venv not found at ${venvPython}.\n` +
        `  Run: python -m venv .venv && .venv\\Scripts\\pip install -r backend\\requirements.txt\n` +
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

const backend = spawnProcess(pythonExecutable, ['run_backend.py'], backendDir, {
    TODO_DB_PATH: dbPath
});
const frontend = spawnProcess('npm', ['run', 'start', '--', '--host', '127.0.0.1', '--port', '4200'], frontendDir, {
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

await killPort(4200);
await killPort(8000);

await Promise.all([once(backend, 'spawn'), once(frontend, 'spawn')]);
process.stdout.write('Frontend ready on http://127.0.0.1:4200\n');
await Promise.all([once(backend, 'exit'), once(frontend, 'exit')]);
