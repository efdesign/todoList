/**
 * worktree-init.mjs
 *
 * Run once after `git worktree add` to set up a new worktree without
 * re-installing dependencies.
 *
 * What it does:
 *   1. Detects the main worktree via `git worktree list`.
 *   2. Creates directory junctions (Windows) for:
 *        frontend/node_modules -> <main>/frontend/node_modules
 *        .venv                 -> <main>/.venv
 *   3. Finds two free ports and writes them to .env.local so that
 *      parallel worktrees never collide.
 *
 * Usage (from the worktree root):
 *   node worktree-init.mjs
 */

import { access, symlink, writeFile, readFile } from 'node:fs/promises';
import { constants } from 'node:fs';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createServer } from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const worktreeRoot = path.resolve(fileURLToPath(new URL('.', import.meta.url)));

async function run(cmd, args, cwd) {
    const proc = spawn(cmd, args, { cwd, stdio: ['ignore', 'pipe', 'inherit'], shell: true });
    let out = '';
    proc.stdout.on('data', d => (out += d));
    await once(proc, 'exit');
    return out;
}

async function getMainWorktree() {
    const out = await run('git', ['worktree', 'list', '--porcelain'], worktreeRoot);
    const match = out.match(/^worktree (.+)/m);
    return match ? match[1].trim() : null;
}

async function findFreePort(start) {
    return new Promise(resolve => {
        const s = createServer();
        s.listen(start, '127.0.0.1', () => {
            const port = s.address().port;
            s.close(() => resolve(port));
        });
        s.on('error', () => findFreePort(start + 1).then(resolve));
    });
}

async function createJunction(target, link) {
    try {
        await access(link, constants.F_OK);
        console.log(`  skip (exists): ${path.relative(worktreeRoot, link)}`);
        return;
    } catch { /* does not exist yet */ }
    await symlink(target, link, 'junction');
    console.log(`  linked: ${path.relative(worktreeRoot, link)}`);
}

async function main() {
    const mainWorktree = await getMainWorktree();
    if (!mainWorktree) {
        console.error('ERROR: could not determine main worktree path (is this a git repo?).');
        process.exit(1);
    }

    if (path.normalize(mainWorktree) === path.normalize(worktreeRoot)) {
        console.log('Running inside the main worktree — nothing to link.');
        console.log('Run npm install and python -m venv .venv here instead.');
        return;
    }

    console.log(`Main worktree : ${mainWorktree}`);
    console.log(`This worktree : ${worktreeRoot}\n`);

    console.log('Linking shared dependencies...');
    await createJunction(
        path.join(mainWorktree, 'frontend', 'node_modules'),
        path.join(worktreeRoot, 'frontend', 'node_modules')
    );
    await createJunction(
        path.join(mainWorktree, '.venv'),
        path.join(worktreeRoot, '.venv')
    );

    const envLocalPath = path.join(worktreeRoot, '.env.local');
    try {
        await access(envLocalPath, constants.F_OK);
        const existing = await readFile(envLocalPath, 'utf-8');
        console.log('\n.env.local already exists — preserved:');
        console.log(existing.trim());
        return;
    } catch { /* will create */ }

    console.log('\nFinding free ports...');
    const backendPort = await findFreePort(8001);
    const frontendPort = await findFreePort(4201);

    const content = `BACKEND_PORT=${backendPort}\nFRONTEND_PORT=${frontendPort}\n`;
    await writeFile(envLocalPath, content, 'utf-8');
    console.log(`  BACKEND_PORT=${backendPort}`);
    console.log(`  FRONTEND_PORT=${frontendPort}`);
    console.log('\nDone. Use launch.ps1 or launch.bat to start the app on these ports.');
}

main().catch(err => {
    console.error(err);
    process.exit(1);
});
