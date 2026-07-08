---
archived-with: 2026-07-08-linux-task-notify
status: final
---
# Linux Task Desktop Notify Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add `notify-send` desktop notification on Linux when an agent task completes.

**Architecture:** In the existing `session.status idle` handler in `notifications.ts`, after the existing `notify()` call (which handles terminal OSC notifications), spawn `Bun.spawn(["notify-send", ...])` asynchronously. No config switch, no blocking, silent failure via `.catch(() => {})`.

**Tech Stack:** TypeScript, Bun, notify-send (Linux desktop notification CLI)

## Global Constraints

- One file modified: `packages/tui/src/feature-plugins/system/notifications.ts`
- No new dependencies, no config changes
- No blocking TUI — `Bun.spawn` is fire-and-forget
- Subagent sessions (`session?.parentID !== undefined`) excluded
- Language detection via `process.env.LANG`

---

### Task 1: Add `notify-send` spawn in idle branch

**Files:**
- Modify: `packages/tui/src/feature-plugins/system/notifications.ts:76-78`

**Interfaces:**
- Consumes: existing `session` variable from `api.state.session.get(sessionID)` on line 76
- Produces: no new exports — side effect only

- [x] **Step 1: Read the current file to confirm state**

```bash
cat packages/tui/src/feature-plugins/system/notifications.ts
```

Expected: Lines 76-78 show the idle branch:

```typescript
const session = api.state.session.get(sessionID)
notify(api, sessionID, "Session done", session?.parentID ? "subagent_done" : "done")
```

- [x] **Step 2: Add `notify-send` spawn after `notify()` call**

Insert the following code after line 77 (the `notify()` call), inside the `if` block:

```typescript
const lang = process.env.LANG ?? ""
if (!session?.parentID) {
  const body = session?.title ?? (lang.startsWith("zh") ? "任务完成" : "Task complete")
  Bun.spawn(["notify-send", "OpenCode", body]).catch(() => {})
}
```

Note: The `session?.parentID` check is the same `isSubagent` check used in the `notify()` call on line 77. This ensures subagent sessions don't trigger desktop notifications.

- [x] **Step 3: Verify the final code**

```bash
sed -n '74,92p' packages/tui/src/feature-plugins/system/notifications.ts
```

Expected output showing the idle branch (lines 76-78 extended with the new block):

```typescript
    const session = api.state.session.get(sessionID)
    notify(api, sessionID, "Session done", session?.parentID ? "subagent_done" : "done")
    const lang = process.env.LANG ?? ""
    if (!session?.parentID) {
      const body = session?.title ?? (lang.startsWith("zh") ? "任务完成" : "Task complete")
      Bun.spawn(["notify-send", "OpenCode", body]).catch(() => {})
    }
```

- [x] **Step 4: Run typecheck to verify no errors**

```bash
cd packages/tui && bun typecheck
```

Expected: No type errors. `Bun.spawn` is a Bun built-in, no import needed.

- [x] **Step 5: Commit**

```bash
git add packages/tui/src/feature-plugins/system/notifications.ts
git commit -m "feat(tui): spawn notify-send on Linux task completion"
```
