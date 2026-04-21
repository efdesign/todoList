# Project Guidelines

## Customization Guide
- Use custom instructions for repository-wide conventions that apply to most tasks.
- Use a skill for repeatable on-demand workflows such as commit protocol, regression checks, or release versioning.
- Use a custom agent when a task needs a specialist persona with a constrained toolset.
- Use hooks or MCP only when policy enforcement or external-system access is required.

## Agent Routing
- Use [architect](.github/agents/architect.agent.md) for PRDs, architecture, backlog updates, and API contract design.
- Use [ui-designer](.github/agents/ui-designer.agent.md) for visual specs and layout direction.
- Use [frontend-dev](.github/agents/frontend-dev.agent.md) for React, Tailwind, and Shadcn UI work.
- Use [backend-dev](.github/agents/backend-dev.agent.md) for FastAPI, FastMCP, and server-side logic.
- Use [sqlite-developer-dba](.github/agents/sqlite-developer-dba.agent.md) for SQLite schema, query, and migration work.
- Use [release-manager](.github/agents/release-manager.agent.md) for regression gating and release readiness.
- Use [agent-evolver](.github/agents/agent-evolver.agent.md) when a custom agent needs to be tightened or re-scoped.

## Handoff Map
- architect -> ui-designer for visual specification.
- architect -> frontend-dev for UI implementation.
- architect -> backend-dev for API and server implementation.
- architect -> release-manager when a feature spec is ready for development.
- frontend-dev -> backend-dev when the UI needs contract clarification.
- backend-dev -> sqlite-developer-dba when schema, query, or migration work is needed.
- release-manager -> regression-check before merge or release.
- release-manager -> release-version after a successful regression check.

## Project Conventions
- Keep implementation work in the specialized agents rather than the architect role.
- Use the architect agent handoff buttons for guided transitions between specialist agents.
- Use the commit-protocol skill before saving work that is meant to become a commit.
- Use the regression-check skill before any merge or release decision.
- Keep database changes and query tuning inside the SQLite specialization.