## 1. Export VectorStore from memory module

- [ ] 1.1 Add `export * as VectorStore from "./vector-store"` to `packages/opencode/src/memory/index.ts`
- [ ] 1.2 Verify the export includes `Service`, `Layer`, and `node` objects

## 2. Register VectorStore in AppRuntime

- [ ] 2.1 Import VectorStore node in `packages/opencode/src/effect/app-runtime.ts`
- [ ] 2.2 Add VectorStore node to the `AppLayer` definition
- [ ] 2.3 Verify the dependency graph resolves (VectorStore depends on FSUtil)

## 3. Refactor /learn to use VectorStore

- [ ] 3.1 Modify `/learn` command template or handler to call VectorStore.search() instead of passing Database.path() for inline SQLite queries
- [ ] 3.2 Update `packages/opencode/src/command/template/learn.txt` prompt to receive pre-retrieved memory entries
- [ ] 3.3 Verify the `/learn` command still produces valid SKILL.md output

## 4. Remove MemOS plugin

- [ ] 4.1 Delete `packages/memos-opencode-plugin/` directory
- [ ] 4.2 Remove `@memtensor/memos-opencode-plugin` dependency from root or workspace `package.json` if present

## 5. Verify cross-session recall

- [ ] 5.1 Run `/learn` in a session to store knowledge via VectorStore
- [ ] 5.2 Start a new session and verify the stored knowledge is recallable via VectorStore.search()
- [ ] 5.3 Confirm no MemOS-related errors during startup or runtime