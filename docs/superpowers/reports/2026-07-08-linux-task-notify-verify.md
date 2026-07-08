# Verify Report: linux-task-notify

- Date: 2026-07-08
- verify_mode: full
- verify_result: pass

## Checks

1. ✅ tasks.md all completed
2. ✅ Implementation matches design.md decisions
3. ✅ Implementation matches Design Doc
4. ✅ All spec scenarios pass
5. ✅ proposal.md goals satisfied
6. ✅ No contradictions
7. ✅ Design Doc locatable

## Implementation

Modified 1 file: `packages/tui/src/feature-plugins/system/notifications.ts` (+5 lines)

In the `session.status idle` handler, after existing `notify()` call:
- Detect LANG for localized text (zh → "任务完成", else → "Task complete")
- `Bun.spawn(["notify-send", "OpenCode", body])` with try/catch for silent failure
- Only for non-subagent sessions

## Build

`bun typecheck` in packages/tui: PASS

## Branch

- Base: dev
- Feature branch: feature/20260708/linux-task-notify
- Merged to dev via cherry-pick
