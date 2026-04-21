# Frontend

This project was generated using [Angular CLI](https://github.com/angular/angular-cli) version 21.2.7.

## Development server

To start a local development server, run:

```bash
corepack pnpm start
```

Once the server is running, open your browser and navigate to the worktree-specific URL printed by the launcher. The application will automatically reload whenever you modify any of the source files.

## Code scaffolding

Angular CLI includes powerful code scaffolding tools. To generate a new component, run:

```bash
ng generate component component-name
```

For a complete list of available schematics (such as `components`, `directives`, or `pipes`), run:

```bash
ng generate --help
```

## Building

To build the project run:

```bash
ng build
```

This will compile your project and store the build artifacts in the `dist/` directory. By default, the production build optimizes your application for performance and speed.

## Running unit tests

To execute unit tests with the [Vitest](https://vitest.dev/) test runner, use the following command:

```bash
ng test
```

## Running end-to-end tests

This project uses [Playwright](https://playwright.dev/) for browser testing.

### Setup

From the `frontend` folder, install dependencies and the Chromium browser binary:

```bash
corepack pnpm install
corepack pnpm exec playwright install chromium
```

The Playwright config uses `tests/e2e/run.mjs` and `tests/e2e/start-servers.mjs` to launch the backend and frontend on worktree-specific ports against a disposable SQLite database, so the live `todos.sqlite3` file is not touched during test runs.

### Run Without UI

Run the suite headless with:

```bash
corepack pnpm test:e2e
```

To limit execution to the configured browser project, run:

```bash
corepack pnpm exec playwright test --project=chromium
```

### Run With UI

Run the suite with the Playwright UI with:

```bash
corepack pnpm exec playwright test --ui
```

To open the UI for the configured browser project only, run:

```bash
corepack pnpm exec playwright test --ui --project=chromium
```

## Additional Resources

For more information on using the Angular CLI, including detailed command references, visit the [Angular CLI Overview and Command Reference](https://angular.dev/tools/cli) page.
