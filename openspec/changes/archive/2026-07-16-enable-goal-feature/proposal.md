# Proposal: Enable /goal Feature

## Problem
The `/goal` command is registered in TUI but functions as a simple prompt template. GoalManager service exists in core but is not integrated (comment at prompt.ts:1490: `// GoalManager removed - feature deferred`). Pause/resume/clear subcommands are missing.

## Changes
1. Extend GoalManager with pause/resume/clear methods
2. Integrate GoalManager into session prompt flow (setGoal call)
3. Implement `/goal pause|resume|clear` subcommand routing
4. Update spec documentation

## Capabilities Delivered
- `/goal <text>` — sets a goal with turn budget tracking (default 25)
- `/goal pause` — pauses active goal tracking
- `/goal resume` — resumes paused goal
- `/goal clear` — clears current goal from session

## Out of Scope (this iteration)
- `goal-auto-loop` (multi-turn auto-run + turn budget exhaustion + auto-summary)
- Persistence (in-memory Map only)

## Impact
- packages/core: GoalManager 3 new methods + 1 new status value
- packages/opencode: prompt.ts integration + subcommand parsing
- Tests: 6 new test cases
