# Comet Design Handoff

- Change: unify-memory-service
- Phase: design
- Mode: compact
- Context hash: f961c02835d1b3acd40af7fabcdf336e18539a076488874102990a16c6a04703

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
- Lines: 1-26
- SHA256: 3f5747480551228ac117b9a8a9e437ecec48df7d5eae69b4fdbee55a10ff9dc3

```md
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
- [ ] 5.3 Confirm no MemOS-related errors during startup or runtime```

## openspec/changes/unify-memory-service/specs/vector-store/spec.md

- Source: openspec/changes/unify-memory-service/specs/vector-store/spec.md
- Lines: 1-54
- SHA256: 928edae74c0736fa90c69514396fb48c20abd074d076f7b4433012ff6b51950e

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
The `/learn` command SHALL retrieve memory entries via VectorStore.search() instead of embedding raw SQLite queries in the LLM prompt.

#### Scenario: /learn retrieves from VectorStore
- **WHEN** a user runs `/learn`
- **THEN** the prompt template receives pre-retrieved VectorStore entries rather than a database path for inline SQL queries

### Requirement: MemOS plugin is removed
The `packages/memos-opencode-plugin/` directory and its dependencies SHALL be deleted.

#### Scenario: MemOS plugin directory removed
- **WHEN** the change is applied
- **THEN** `packages/memos-opencode-plugin/` no longer exists in the repository```

