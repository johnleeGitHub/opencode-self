# Design: Enable /goal Feature

## Decision 1: GoalManager Extension
- Add `"paused"` to GoalState.status union type
- New methods: `pause(sessionID)`, `resume(sessionID)`, `clear(sessionID)`
- Guards: pause only on active, resume only on paused, clear always safe

## Decision 2: Integration Point
- Integration at `packages/opencode/src/session/prompt.ts` in the command branch
- Call `GoalManager.set(sessionID, args, DEFAULT_BUDGET=25)` when `/goal <text>` is used
- Use `Effect.provide(GoalManagerNode.layer)` for Effect context isolation

## Decision 3: Subcommand Implementation
- Parse first token of `input.arguments` in prompt.ts command handler
- `pause`/`resume`/`clear` → call respective GoalManager method
- Anything else (or empty) → normal goal set

## Decision 4: Default Budget
- Default turn budget: 25
- No user-configurable budget in this iteration
