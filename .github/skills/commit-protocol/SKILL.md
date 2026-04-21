---
name: commit-protocol
description: Conventional atomic commit protocol for repository changes. Use when saving work, reviewing git diff, or deciding whether a change must be split into multiple commits.
argument-hint: Commit review or semantic commit planning task.
user-invocable: true
---

# Conventional Atomic Commits

Use this skill when code is about to be committed or when a change set needs to be checked for commit scope.

## Rules
- One commit must represent one feature or one fix.
- Do not mix unrelated changes in the same commit.
- Use the format `<type>(<scope>): <description>`.
- Allowed types are `feat`, `fix`, `chore`, `docs`, `test`, and `refactor`.

## Procedure
1. Review the current git diff.
2. Determine whether the changes belong to one cohesive commit.
3. If they span multiple features or fixes, split them before committing.
4. If the scope is clear, propose the semantic commit message.

## Output
- Commit scope assessment.
- Recommended commit message or split recommendation.