# Comet Design Handoff

- Change: unify-memory-service
- Phase: design
- Mode: compact
- Context hash: 100c65cbf4c5d9ebd7a4081d3689fd5e994cc77186b2d0cd5dfc79d106bcac67

Generated-by: comet-handoff.sh

OpenSpec remains the canonical capability spec. This handoff is a deterministic, source-traceable context pack, not an agent-authored summary.

## openspec/changes/unify-memory-service/proposal.md

- Source: openspec/changes/unify-memory-service/proposal.md
- Lines: 1-26
- SHA256: 1c4ed15394002a608bd880727e8ac8e5c0e3c69e4360412bb24ee56c84187d34

```md
## Why

Currently OpenCode has three independent memory systems (VectorStore, MemOS plugin, `/learn` command) with no shared infrastructure. VectorStore is fully implemented but not wired into the runtime, while `/learn` bypasses it with inline SQLite queries and MemOS duplicates the same capability via an external service. This change consolidates all memory functions into a single VectorStore service, eliminating the MemOS dependency and making `/learn` a proper consumer of the unified store.

## What Changes

- Export `VectorStore` Service / Layer / node from `packages/opencode/src/memory/index.ts`
- Register `VectorStore` node in `app-runtime.ts` AppLayer
- Refactor `/learn` command to call VectorStore instead of inline SQLite
- **BREAKING**: Delete `packages/memos-opencode-plugin/` entirely (replace MemOS with VectorStore)

## Capabilities

### New Capabilities
- `vector-store`: Unified memory service with store/search/remove operations, SQLite+Ollama+TF-IDF search, and Effect-native integration

### Modified Capabilities
- *(none — no existing specs in this repo)*

## Impact

- `packages/opencode/src/memory/index.ts` — add VectorStore export
- `packages/opencode/src/effect/app-runtime.ts` — register VectorStore node in AppLayer
- `packages/opencode/src/command/template/learn.txt` — replace inline SQLite query with VectorStore search
- `packages/opencode/src/command/index.ts` — update `/learn` command template wiring
- `packages/memos-opencode-plugin/` — remove entire directory
- `packages/opencode/package.json` — remove `@memtensor/memos-opencode-plugin` dependency if listed```

## openspec/changes/unify-memory-service/design.md

- Source: openspec/changes/unify-memory-service/design.md
- Lines: 1-39
- SHA256: d3f06abccf86ad519c11656af2d29852f28d2aefb80a164b21df5ed79fa3ed03

```md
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
- **MemOS removal breaks external workflows** → Any user relying on the external MemOS service will lose that integration. Mitigation: document the removal in the changelog```

## openspec/changes/unify-memory-service/tasks.md

- Source: openspec/changes/unify-memory-service/tasks.md
- Lines: 1-24
- SHA256: 495c7648305409b25dd62429e02ed1ca3ef781f3f478da264695567baabd4344

```md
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
```

## openspec/changes/unify-memory-service/specs/vector-store/spec.md

- Source: openspec/changes/unify-memory-service/specs/vector-store/spec.md
- Lines: 1-63
- SHA256: 4f57536ec7727e8f9f320736a1db1c0f367810b442b3911e0fd5de892083652f

```md
## ADDED Requirements

### Requirement: VectorStore stores memory entries
The system SHALL persist memory entries with content, type, tags, session_id, and timestamp to a local SQLite database.

#### Scenario: Store a new memory entry
- **WHEN** a caller invokes `store` with valid content
- **THEN** the entry is persisted to `vectors.db` and a unique UUID is returned

#### Scenario: Store with optional metadata
- **WHEN** a caller invokes `store` with content, type, tags, and session_id
- **THEN** all metadata fields are persisted alongside the content

### Requirement: VectorStore searches memory entries
The system SHALL search stored memory entries using a three-tier fallback strategy: Ollama embedding similarity, FTS5 full-text search, then TF-IDF cosine similarity.

#### Scenario: Search with Ollama embeddings available
- **WHEN** Ollama server is running and `search` is called with a query
- **THEN** entries are ranked by cosine similarity to the query embedding and returned sorted by score descending

#### Scenario: Search falls back to FTS5
- **WHEN** Ollama is unavailable but FTS5 index exists
- **THEN** results are returned from FTS5 full-text search ranked by relevance

#### Scenario: Search falls back to TF-IDF
- **WHEN** neither Ollama nor FTS5 return results
- **THEN** results are returned using TF-IDF vector cosine similarity

### Requirement: VectorStore removes memory entries
The system SHALL delete a memory entry by its unique ID.

#### Scenario: Remove existing entry
- **WHEN** `remove` is called with a valid entry ID
- **THEN** the entry is deleted from the database and subsequent searches do not return it

### Requirement: VectorStore is registered in AppRuntime
The system SHALL register the VectorStore Service and Layer in the AppLayer so it is available to all Effect consumers.

#### Scenario: VectorStore node is in AppLayer
- **WHEN** the application runtime initializes
- **THEN** VectorStore is available as a depended-upon service in the AppLayer dependency graph

### Requirement: /learn uses VectorStore instead of inline SQLite
The `/learn` command SHALL retrieve memory entries via VectorStore.search() instead of embedding raw SQLite queries in the LLM prompt. The handler SHALL pre-retrieve recent session summaries server-side (via Session/Database services) and prior memory entries via VectorStore, injecting both into the prompt template. The LLM SHALL NOT generate inline SQL. `/learn` SHALL NOT store into VectorStore in this change (store-side is out of scope).

#### Scenario: /learn retrieves from VectorStore
- **WHEN** a user runs `/learn`
- **THEN** the prompt template receives pre-retrieved VectorStore entries rather than a database path for inline SQL queries

#### Scenario: /learn pre-retrieves session history server-side
- **WHEN** a user runs `/learn`
- **THEN** the handler fetches recent session summaries via Session.list() server-side and injects them into the prompt template
- **AND** the LLM does not generate or execute inline SQLite queries

#### Scenario: /learn does not store into VectorStore
- **WHEN** a user runs `/learn`
- **THEN** VectorStore.store() is not called by the /learn handler (store-side is a future enhancement, out of scope)

### Requirement: MemOS plugin is removed
The `packages/memos-opencode-plugin/` directory and its dependencies SHALL be deleted.

#### Scenario: MemOS plugin directory removed
- **WHEN** the change is applied
- **THEN** `packages/memos-opencode-plugin/` no longer exists in the repository```

