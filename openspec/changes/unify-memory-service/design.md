## Context

OpenCode has three disjoint memory systems. VectorStore (`packages/opencode/src/memory/vector-store.ts`) is a complete Effect-native service with SQLite backend, FTS5 full-text search, Ollama embedding support, and TF-IDF fallback — but it is not wired into the runtime's AppLayer. The `/learn` command reads session history via inline SQLite queries and produces SKILL.md files. The MemOS plugin (`packages/memos-opencode-plugin/`) is a separate external-service adapter. This change consolidates all three into VectorStore as the single memory backend.

## Goals / Non-Goals

**Goals:**
- Export VectorStore Service, Layer, and node from the memory module
- Register VectorStore in AppRuntime so it's available to all Effect consumers
- Refactor `/learn` to use VectorStore search instead of raw SQLite
- Remove the MemOS plugin entirely

**Non-Goals:**
- No changes to VectorStore's internal search algorithm (Ollama → FTS5 → TF-IDF stays)
- No new embedding providers or search backends
- No migration of existing MemOS data (no standard export format)
- No UI or CLI changes beyond the `/learn` command behavior

## Decisions

**1. Register VectorStore as an AppLayer node alongside other services**
- VectorStore already has the standard `{ service, layer, deps }` pattern matching every other node in `app-runtime.ts`
- Adding it to `AppLayer` is a one-line addition; no new wiring patterns needed
- Alternative considered: lazy-init on first use via a singleton — rejected because it breaks Effect's dependency injection and testability

**2. Refactor `/learn` to call VectorStore.search() instead of SQLite**
- The `/learn` command's template currently passes `Database.path()` to the LLM prompt, which instructs the LLM to generate inline SQLite queries
- Simpler approach: inject VectorStore's search results directly into the prompt template, so the LLM receives pre-retrieved memory entries instead of having to query SQLite itself
- This avoids the LLM needing to generate correct SQL and makes the memory retrieval consistent

**3. Delete MemOS plugin directory outright**
- No active migration needed: MemOS is an external service adapter; stored data lives in the external MemOS service, not in the plugin directory
- The plugin's `recall` and `retain` functions are not called from anywhere else in the codebase
- Remove the dependency from `package.json` if present

## Risks / Trade-offs

- **Ollama embedding unavailable** → VectorStore already falls back to FTS5 → TF-IDF, so search degrades gracefully
- **`/learn` behavior change** → The LLM currently constructs SQL queries; after the change it receives pre-fetched entries. This changes the prompt's structure slightly — verify that the output quality (SKILL.md generation) is preserved
- **MemOS removal breaks external workflows** → Any user relying on the external MemOS service will lose that integration. Mitigation: document the removal in the changelog