# Tasks: Enable /goal Feature

## Group 1: GoalManager Extension (packages/core)
- [x] Add `"paused"` to GoalState.status
- [x] Implement pause(sessionID) with active-only guard
- [x] Implement resume(sessionID) with paused-only guard
- [x] Implement clear(sessionID)
- [x] Write 6 new tests for pause/resume/clear + noop cases

## Group 2: Integration (packages/opencode)
- [x] Uncomment GoalManager import in prompt.ts
- [x] Add setGoal call for `/goal <text>`
- [x] Implement subcommand parsing (pause/resume/clear)
- [x] Wire through Effect.provide(GoalManagerNode.layer)

## Group 3: Verification
- [x] All 11 tests pass
- [x] TypeScript type checking passes (no new errors)
