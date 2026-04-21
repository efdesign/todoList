---
name: regression-check
description: Run the global Playwright E2E regression suite and report pass or block status. Use before merges or releases to validate the application end to end.
argument-hint: Run the E2E regression suite.
user-invocable: true
---

# Regression Check

Use this skill to validate the application before merge or release decisions.

## Rules
1. Execute `npm run test:e2e`.
2. Wait for the JSON test report.
3. If any test fails, return `BLOCKED` and include the failure log.
4. If all tests pass, return `SUCCESS`.

## Procedure
1. Run the global end-to-end suite.
2. Read the report output, not just the terminal exit code.
3. Summarize the result in a single clear status.

## Output
- Status: `SUCCESS` or `BLOCKED`.
- Failing tests or the pass summary.