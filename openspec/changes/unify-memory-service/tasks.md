## 1. Register VectorStore in AppRuntime

- [ ] 1.1 `memory/index.ts` does not exist; the VectorStore self-reexport already lives at `vector-store.ts:180`. No new export needed — import `VectorStore` node directly in `app-runtime.ts`.
- [ ] 1.2 Import `VectorStore` from `@/memory/vector-store` in `packages/opencode/src/effect/app-runtime.ts` and add `VectorStore.node` to the `AppLayer` `LayerNode.group` (after `FSUtil.node`)
- [ ] 1.3 Verify `bun typecheck` passes and the dependency graph resolves (VectorStore depends on FSUtil)

## 2. Refactor /learn to use VectorStore

- [ ] 2.1 Convert `/learn` `get template()` getter to async `template(sessionID)` via `bridge.promise(Effect.gen(...))` (advisor pattern, `command/index.ts:140-172`); `yield* VectorStore.Service` and call `search()` for prior memories
- [ ] 2.2 Pre-retrieve recent session summaries server-side (via `Session.Service.list()`) and inject both `${memories}` and `${sessions}` into the prompt; the LLM no longer generates inline SQL
- [ ] 2.3 Update `packages/opencode/src/command/template/learn.txt` — remove `sqlite3 ${dbPath}` instruction blocks, replace with `${memories}` / `${sessions}` context sections
- [ ] 2.4 Remove the now-unused `Database` import from `command/index.ts` if `/learn` was its only consumer
- [ ] 2.5 Verify the `/learn` command still produces valid SKILL.md output

## 3. Remove MemOS plugin

- [ ] 3.1 Delete `packages/memos-opencode-plugin/` directory
- [ ] 3.2 Remove `@memtensor/memos-opencode-plugin` dependency from root or workspace `package.json` if present

## 4. Verify cross-session recall

- [ ] 4.1 Run `/learn` in a session and verify it receives pre-retrieved VectorStore entries + session summaries (no inline SQL generated)
- [ ] 4.2 Start a new session and verify prior knowledge in `vectors.db` is recallable via `VectorStore.search()`
- [ ] 4.3 Confirm no MemOS-related errors during startup or runtime
