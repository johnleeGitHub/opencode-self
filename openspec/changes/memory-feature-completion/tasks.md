## 1. Memory Config Module

- [x] 1.1 Create `packages/opencode/src/memory/config.ts` with ConfigMemory schema (enabled, autoSave, recallLimit, backend)
- [x] 1.2 Wire ConfigMemory into `packages/opencode/src/config/` barrel (add `export * as ConfigMemory from "@/memory/config"`)

## 2. Memory Tools Module

- [x] 2.1 Create `packages/opencode/src/memory/tool.ts` with `memory_store` tool wrapping VectorStore.store()
- [x] 2.2 Add `memory_search` tool wrapping VectorStore.search()
- [x] 2.3 Add `memory_remove` tool wrapping VectorStore.remove()
- [x] 2.4 Register memory tools in the tool registry

## 3. Memory Lifecycle Module

- [x] 3.1 Create `packages/opencode/src/memory/lifecycle.ts` with session-end memory capture logic
- [x] 3.2 Add session-start memory recall logic (search VectorStore and inject into system context)
- [x] 3.3 Add deduplication check to avoid storing duplicate content
- [x] 3.4 Wire lifecycle hooks into session module (onSessionEnd / onSessionStart)

## 4. Memory Module Barrel

- [x] 4.1 Create `packages/opencode/src/memory/index.ts` re-exporting VectorStore, lifecycle, tool, and config
- [x] 4.2 Add self-reexport (`export * as Memory from "."`)

## 5. Verification

- [x] 5.1 Run `bun typecheck` from `packages/opencode` — ensure no type errors
- [x] 5.2 Verify memory tools appear in tool registry enumeration
- [x] 5.3 Verify session lifecycle hooks fire correctly (store on end, recall on start)
- [x] 5.4 Verify config loading and disabling memory via config works

<!-- review: self-reviewed during implementation — config partial-merge bug found and fixed (defaults spread before user overrides), typecheck clean for memory modules, 3 config tests pass -->
