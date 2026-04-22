# Requirements

## Initial request
- Build a daily todo list application with an Angular frontend using signals.
- Use a Python FastAPI backend with a local `.venv` environment.
- Store all todos in SQLite.
- Group todos by day.
- Provide a minimalistic UI.
- Add a launcher script (`.bat` or `.ps1`) to start the app.
- Add a tray icon with actions to open the browser at the app URL and close the app by stopping the backend process.
- Keep live reload enabled for development.
- Record each development step and any new requirements in this file.
- Commit each step with semver-style versioning and proper commit messages.
- Do not use emojis.

## Development log
- Step 1: Scaffold the project structure and establish the requirements ledger.
- Step 2: Replace the Angular starter with the daily todo UI and add the FastAPI backend, tray launcher, and local startup scripts.
- Step 3: Fix Windows tray startup so the Angular dev server is launched through the correct npm executable.
- Step 4: Add a repository-wide ignore file, keep SQLite and build artifacts out of git, and compact the daily todo UI with clearer hierarchy and date formatting.
- Step 5: Rework the todo layout to be flatter and more compact, add a light/dark switch in the top-right, show the semver version near the title, and add separators between the three main blocks.
- Step 6: Fix the theme toggle so it actually switches the rendered color scheme, improve the visual hierarchy and spacing, and update the visible semver label to v0.1.3.
- Step 7: Add an editable Swiss-format date field to the todo composer, defaulting to today and syncing the selected day when a todo is created.
- Step 8: Make the day list act as a toggle filter for the task overview, so clicking the active day again clears the filter and shows all todos grouped by day.
- Step 9: Keep a full in-memory todo cache so the unfiltered overview can display all stored tasks, including older days such as 19.04.2026.
- Step 10: Tighten the overview spacing, use a single darker separator between day groups, and add a toggle to hide completed todos in the all-tasks view.
- Step 11: Make the all-tasks hide toggle match the other toolbar buttons, allow editing todos through the composer, and keep the last item in a group borderless.
- Step 12: Make todo add/edit optimistic in local signals, keep the overview and day summaries computed from the cache, and roll back local state if the server update fails.
- Step 13: Ensure launch.bat and launch.ps1 terminate stale backend/frontend listeners before relaunching, so date edits persist through the live API and refresh correctly in the UI.
- Step 14: Make clicking the tray icon open the app in the browser as the default action, matching the existing Open app menu item.
- Step 15: Keep the days filter and task overview side by side on both desktop and mobile, while letting the add todo panel collapse and the date input stay compact.
- Step 16: Narrow the days filter column, let the add todo panel stay meaningfully wider, and restore the horizontal separator under the composer so it joins the days divider in a T shape.
- Step 17: Rename the overview label to Tasks, and halve the shell padding on mobile while keeping the header copy compact.
- Step 18: Split the UI styling into component-scoped stylesheets so each panel owns the styles it needs, while keeping the root stylesheet limited to shell layout and theme variables.
- Step 19: Restore the v0.1.12 visual parity after the stylesheet split by fixing the mobile/grid layout and moving the missing shared control styles into the component stylesheets.
- Step 20: Add Playwright setup notes and document how to run the end-to-end suite with and without the UI.
- Step 21: Make the requirements agent verify older requirements before edits and create a test task whenever matching automated coverage is missing.
- Step 22 (v0.1.16): Fix composer layout (overlapping Task/Date inputs via min-width:0), add data-testid to day buttons so all 9 E2E tests pass, correct agent/skill definitions for Angular stack, and add per-worktree port-isolation infrastructure (worktree-init.mjs, Angular proxy, BACKEND_PORT/FRONTEND_PORT env vars, .env.local support in start-servers.mjs and playwright.config.ts).
- Step 22: Switch the launcher and test harness to uv and pnpm, move app requests behind a local proxy, and isolate each worktree with its own ports and runtime state so parallel launches do not conflict.
- Step 23: Make launch.bat and launch.ps1 fall back to the bundled .venv Python when uv is not installed, while still bootstrapping backend and frontend dependencies on startup.

## Playwright

### Setup
- From the `frontend` folder, install dependencies with `corepack pnpm install`.
- Install the browser binaries with `corepack pnpm exec playwright install chromium`.
- The Playwright config uses `frontend/tests/e2e/run.mjs` and `frontend/tests/e2e/start-servers.mjs` to launch the backend and frontend on worktree-specific ports against a disposable SQLite database.

### Run Without UI
- From the `frontend` folder, run `corepack pnpm test:e2e`.
- To limit the run to the configured browser project, run `corepack pnpm exec playwright test --project=chromium`.

### Run With UI
- From the `frontend` folder, run `corepack pnpm exec playwright test --ui`.
- To run a single browser project with the UI, use `corepack pnpm exec playwright test --ui --project=chromium`.

- Step 24: Install uv into the bundled .venv so the launcher can use a local copy for multi-worktree startup instead of depending on PATH.


- Step 25: Use uv --active with the bundled .venv so launcher bootstrap respects the currently active worktree environment and does not emit environment-path warnings.


- Step 26: Stop launch-time uv sync from mutating the active .venv on Windows; use uv run --active --no-sync so worktree startup reads the installed environment instead of rewriting locked packages.


- Step 27: Resolve the tray launcher's frontend command on Windows so corepack/pnpm is located via an executable path instead of assuming the shell can invoke the pair directly.


- Step 28: Align the frontend packageManager pin with the installed pnpm version so Corepack no longer downloads a missing 10.8.3 tarball during launcher startup.


- Step 29: Make the tray launcher call 
g serve directly through pnpm exec so Angular receives proxy-config, host, and port flags without the script argument-shuffling that caused a startup parse error.


- Step 30: Expose backend/frontend runtime URLs in the hero panel via a new runtime endpoint, so the UI can confirm the current worktree ports alongside the tray-managed processes.



- Step 31: Move runtime URL fallbacks into the Angular component so the hero panel can safely display worktree-specific frontend and backend URLs without referencing window in the template.


- Step 32: Always bootstrap the backend dependencies into the bundled .venv before tray startup so uvicorn and the FastAPI runtime are present even when uv is used without sync.


- Step 33: Run the backend through uv's project environment instead of the active bundled .venv when the active environment is missing backend packages, so launcher startup does not fail on uvicorn imports.


- Step 34: Seed each worktree runtime database from the legacy shared SQLite file on first launch so existing todos can be cloned into the isolated runtime DB automatically.



- Step 35: Make launch.bat and launch.ps1 accept --prod to skip database cloning; default startup now clones the legacy SQLite db into the worktree runtime db before launching the tray app.


- Step 36: Seed the tray runtime database from the legacy shared SQLite file only when it does not already exist, so default launches can start from cloned data while prod launches keep the existing worktree runtime state.


- Step 37: Launch the backend from the tray through uv's backend project environment instead of the tray interpreter, so the backend can start even if the active bundled .venv is missing backend packages.

- Step 38: Add a dedicated Playwright video scenario with 1-second delays that demonstrates adding two todos on different dates, filtering by date, clearing the filter, and removing one todo.

- Step 39: Add a high-quality Playwright demo recording flow and export-ready video artifact (webm, with mp4 conversion when available).

- Step 40: Add a root README with a short app overview and Windows run instructions, and add a placeholder file in demo/ for the demo mp4 location.

