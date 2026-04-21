---
name: regression-check
description: Run the global Playwright E2E regression suite and report pass or block status. Use before merges or releases to validate the application end to end.
argument-hint: Run the E2E regression suite.
user-invocable: true
---

# Regression Check

Use this skill to validate the application before merge or release decisions.

## Prerequisites
- A Python virtual environment must exist at `<repo-root>/.venv`. Create it with `python -m venv .venv` from the repo root, then run `pip install -r backend/requirements.txt`.
- Node modules must be installed in `frontend/`. Run `npm install` from `frontend/` if not present.
- Playwright browser binaries must be installed. Run `npx playwright install chromium` from `frontend/`.

## Rules
1. Change directory to `frontend/` before running any command.
2. Execute `npx playwright test --project=chromium` from the `frontend/` directory.
3. Wait for the full test output — do not rely on the exit code alone.
4. If any test fails, return `BLOCKED` and include the failure log.
5. If all tests pass, return `SUCCESS`.

## Procedure
1. Verify the `.venv` exists at the repo root. If missing, stop and report `BLOCKED: .venv not found — run python -m venv .venv && pip install -r backend/requirements.txt from repo root`.
2. From the `frontend/` directory, run: `npx playwright test --project=chromium`
3. Read the full console output.
4. Summarize the result in a single clear status line.

## Output
- Status: `SUCCESS` or `BLOCKED`.
- Failing test names and error snippets, or a pass summary with test count.