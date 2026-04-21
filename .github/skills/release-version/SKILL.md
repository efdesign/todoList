---
name: release-version
description: Bump semantic versions for approved releases. Use after a successful regression check when a change is ready to ship.
argument-hint: Semantic version bump task.
user-invocable: true
---

# Release Version

Use this skill when a release has passed regression and needs a semantic version bump.

## Rules
- Follow semantic versioning: `MAJOR.MINOR.PATCH`.
- `patch` for bug fixes with no API or schema changes.
- `minor` for new features that are backwards-compatible.
- `major` for breaking changes to the API or data model.
- Do not bump versions for blocked or unverified work.

## Procedure
1. Review the approved change scope and regression result.
2. Decide bump type: `patch`, `minor`, or `major`.
3. Update **all** of the following to the new version:
   - `frontend/package.json` → `"version"` field
   - `requirements.md` → append a new step entry with the version and change summary
   - Any visible version label in `hero-panel.component.ts` or the `app.ts` version signal if it reads from `package.json`
4. Keep the output concise and auditable.

## Output
- Selected semver bump (`patch` / `minor` / `major`).
- New version string (e.g., `v0.1.22`).
- Files updated.