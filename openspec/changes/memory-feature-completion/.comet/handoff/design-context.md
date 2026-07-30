# Comet Design Handoff

- Change: memory-feature-completion
- Phase: design
- Mode: compact
- Context hash: f21daa8b7231e1ea5d135fb587c6a03c81fa4e6477315901425c2a75e26dca97

Generated-by: comet-handoff.sh

OpenSpec remains the canonical capability spec. This handoff is a deterministic, source-traceable context pack, not an agent-authored summary.

## openspec/changes/memory-feature-completion/proposal.md

- Source: openspec/changes/memory-feature-completion/proposal.md
- Lines: 1-32
- SHA256: dd23744c623d6de10773aed38f79c4605ed6c9fbb4d16271ae73debcee4679b6

```md
## Why

VectorStore (`packages/opencode/src/memory/vector-store.ts`) is fully implemented with store/search/remove operations, SQLite backend, and Effect-native integration — but it is never written to from user sessions. The `/learn` command and HTTP API can read from it, but there is no mechanism to automatically capture session context, expose memory operations to the LLM via tools, or let users configure memory behavior. The `memory/` directory also lacks a barrel export, requiring consumers to import from the internal `vector-store.ts` path directly.

## What Changes

- Add `lifecycle.ts` — automatic memory lifecycle: capture conversation context at session boundaries and recall relevant memories on session start
- Add `tool.ts` — expose memory operations (store, search, remove) as LLM-callable tools
- Add `config.ts` — user-configurable memory settings (enable/disable, auto-save, recall limits)
- Add `index.ts` — barrel export for the memory module, following the self-reexport pattern
- Wire `lifecycle.ts` into session lifecycle hooks
- Wire `tool.ts` into the tool registry

## Capabilities

### New Capabilities
- `memory-lifecycle`: Automatic capture and recall of session context via VectorStore. On session end, key conversation content is stored as memory entries. On session start, relevant prior memories are injected into system context.
- `memory-tools`: LLM-callable tools that expose VectorStore operations (`memory_store`, `memory_search`, `memory_remove`) so the model can persist and retrieve information across sessions.
- `memory-config`: User-configurable settings for the memory module, exposed via opencode.json.

### Modified Capabilities
- *(none — no existing specs in this repo require modification)*

## Impact

- `packages/opencode/src/memory/lifecycle.ts` — new file
- `packages/opencode/src/memory/tool.ts` — new file
- `packages/opencode/src/memory/config.ts` — new file
- `packages/opencode/src/memory/index.ts` — new barrel export
- `packages/opencode/src/tool/` — register memory tools in the tool registry
- `packages/opencode/src/session/` — integrate lifecycle hooks into session start/end
- `packages/opencode/src/config/` — register memory config schema in config module
```

## openspec/changes/memory-feature-completion/design.md

- Source: openspec/changes/memory-feature-completion/design.md
- Lines: 1-50
- SHA256: ad94a2eb2b25c4df8c3bc1d1ae5bb2d7ef05f904fd13403b51a47ffa43694980

```md
## Context

The memory module currently consists of a single file (`vector-store.ts`) with a full store/search/remove implementation backed by SQLite + FTS5 + Ollama embeddings + TF-IDF fallback. It is registered in `AppRuntime` and `HttpApi`, and consumed by the `/learn` command and an HTTP experimental endpoint. However:

- No automatic lifecycle: memory is never written during normal session operation
- No LLM-accessible tools: the model cannot store or retrieve memories
- No configuration: behavior is hardcoded
- No barrel export: consumers import from the internal file path directly

This change adds those missing pieces while keeping VectorStore as the single backend.

## Goals / Non-Goals

**Goals:**
- Add `lifecycle.ts` — hook into session start/end to auto-store conversation context and auto-recall relevant memories
- Add `tool.ts` — register `memory_store`, `memory_search`, `memory_remove` tools for the LLM
- Add `config.ts` — define memory config schema and wire into ConfigAgent/ConfigMemory
- Add `index.ts` — barrel export following the self-reexport pattern (`export * as Memory from "."`)

**Non-Goals:**
- No changes to VectorStore's internal search algorithm or storage backend
- No migration of data from other stores
- No UI/CLI changes other than tool registration

## Decisions

**1. Lifecycle as session hooks, not a standalone daemon**
- Session lifecycle hooks (`onSessionStart`, `onSessionEnd`) already exist in the session module
- Memory lifecycle is a natural listener: on session end, extract key content and call `VectorStore.store()`; on session start, call `VectorStore.search()` and inject results into system context
- Alternative: cron-like background saver — rejected because session boundaries are the natural recall points and avoid extra threads

**2. Memory tools wrap VectorStore directly, no middleware**
- Each tool (`memory_store`, `memory_search`, `memory_remove`) calls the corresponding `VectorStore.Service` method
- No caching layer, no rate limiting — VectorStore is local SQLite, latency is sub-ms
- Tool definitions follow the existing tool pattern in `src/tool/` (Effect-native, Schema-validated input/output)

**3. Config as a standard config module**
- Follow the `src/config/` pattern: `export * as ConfigMemory from "./config"` in the config barrel
- ConfigAgent can present settings via opencode.json
- Defaults: enabled=true, autoSave=true, recallLimit=5, backend="vector-store"

**4. index.ts as barrel only**
- Re-export `VectorStore` from `./vector-store`, plus new exports from `./lifecycle`, `./tool`, `./config`
- Self-reexport: `export * as Memory from "."` at file bottom

## Risks / Trade-offs

- **Session lifecycle hooks may change** → Memory lifecycle is implemented as a leaf listener; if the hook API changes, only `lifecycle.ts` needs updating, not the core session code
- **Tool injection at session boundaries** → If session context injection is not yet scoped for third-party modules, memory recall may need manual wiring — mitigate by keeping `lifecycle.ts` as a standalone module that session code calls explicitly
- **Auto-save captures noise** → Only store messages with explicit user intent (not every keystroke); content extraction heuristics in `lifecycle.ts` filter for substantive turns
```

## openspec/changes/memory-feature-completion/tasks.md

- Source: openspec/changes/memory-feature-completion/tasks.md
- Lines: 1-30
- SHA256: d3d138a8df28c7f789c40be42d1e4e1df75f38ac71c91fd510f0a0938f9cd186

```md
## 1. Memory Config Module

- [ ] 1.1 Create `packages/opencode/src/memory/config.ts` with ConfigMemory schema (enabled, autoSave, recallLimit, backend)
- [ ] 1.2 Wire ConfigMemory into `packages/opencode/src/config/` barrel (add `export * as ConfigMemory from "@/memory/config"`)

## 2. Memory Tools Module

- [ ] 2.1 Create `packages/opencode/src/memory/tool.ts` with `memory_store` tool wrapping VectorStore.store()
- [ ] 2.2 Add `memory_search` tool wrapping VectorStore.search()
- [ ] 2.3 Add `memory_remove` tool wrapping VectorStore.remove()
- [ ] 2.4 Register memory tools in the tool registry

## 3. Memory Lifecycle Module

- [ ] 3.1 Create `packages/opencode/src/memory/lifecycle.ts` with session-end memory capture logic
- [ ] 3.2 Add session-start memory recall logic (search VectorStore and inject into system context)
- [ ] 3.3 Add deduplication check to avoid storing duplicate content
- [ ] 3.4 Wire lifecycle hooks into session module (onSessionEnd / onSessionStart)

## 4. Memory Module Barrel

- [ ] 4.1 Create `packages/opencode/src/memory/index.ts` re-exporting VectorStore, lifecycle, tool, and config
- [ ] 4.2 Add self-reexport (`export * as Memory from "."`)

## 5. Verification

- [ ] 5.1 Run `bun typecheck` from `packages/opencode` — ensure no type errors
- [ ] 5.2 Verify memory tools appear in tool registry enumeration
- [ ] 5.3 Verify session lifecycle hooks fire correctly (store on end, recall on start)
- [ ] 5.4 Verify config loading and disabling memory via config works
```

## openspec/changes/memory-feature-completion/specs/memory-config/spec.md

- Source: openspec/changes/memory-feature-completion/specs/memory-config/spec.md
- Lines: 1-60
- SHA256: cf1e0ce3a9299f279589534baf9cd8d780fbcbb9ccea33c47f30e0bed2b02eef

```md
## ADDED Requirements

### Requirement: Memory enable/disable toggle
The system SHALL provide an `enabled` configuration option (default: true) to enable or disable the entire memory module.

#### Scenario: Memory disabled
- **WHEN** the user sets `memory.enabled` to false
- **THEN** no memory entries are stored during sessions
- **THEN** memory tools are not available to the LLM
- **THEN** no `<memory_context>` block is injected into the system prompt

#### Scenario: Memory re-enabled
- **WHEN** the user sets `memory.enabled` back to true after having it disabled
- **THEN** lifecycle capture and memory tools resume normal operation

### Requirement: Configurable auto-store
The system SHALL provide an `autoStore` option (default: true) to enable or disable event-driven automatic memory capture.

#### Scenario: Auto-store disabled
- **WHEN** the user disables `autoStore` in the memory configuration
- **THEN** session content is not automatically stored on events
- **THEN** the LLM can still manually store memories via the `memory_store` tool

### Requirement: Configurable auto-recall
The system SHALL provide an `autoRecall` option (default: true) to enable or disable automatic memory injection into the system prompt.

#### Scenario: Auto-recall disabled
- **WHEN** the user disables `autoRecall`
- **THEN** no `<memory_context>` block is injected into the system prompt
- **THEN** the LLM can still manually search memories via the `memory_search` tool

### Requirement: Configurable recall limit
The system SHALL provide a `recallLimit` option (default: 5) to set the maximum number of memories recalled per prompt.

#### Scenario: Recall limit applied
- **WHEN** the user sets `recallLimit` to 3
- **THEN** at most 3 memory entries are injected into the system prompt per prompt

#### Scenario: Default recall limit
- **WHEN** the user does not set `recallLimit`
- **THEN** the default limit of 5 entries is used

### Requirement: Configurable recall filtering
The system SHALL provide `recallMinScore` (default: 0.3) and `recallMaxChars` (default: 1200) options to filter and bound recalled memory content.

#### Scenario: Low-score memories filtered out
- **WHEN** a memory entry's relevance score is below `recallMinScore`
- **THEN** that entry is excluded from the `<memory_context>` block

#### Scenario: Recalled content truncated
- **WHEN** the total recalled content exceeds `recallMaxChars`
- **THEN** the content is truncated to fit within the limit

### Requirement: Configurable step throttle
The system SHALL provide a `storeInterval` option (default: 3) to throttle `session.next.step.ended` event storage.

#### Scenario: Step throttle applied
- **GIVEN** `storeInterval` is set to 3
- **WHEN** 3 consecutive `session.next.step.ended` events occur
- **THEN** only the 3rd event produces a memory entry
```

## openspec/changes/memory-feature-completion/specs/memory-lifecycle/spec.md

- Source: openspec/changes/memory-feature-completion/specs/memory-lifecycle/spec.md
- Lines: 1-58
- SHA256: 4235f6d21608b870c62256fbabc062539b7f6a9571488d40c5d676261a680a26

```md
## ADDED Requirements

### Requirement: Event-driven memory capture
The system SHALL listen to EventV2 events (`session.next.tool.success`, `session.next.compaction.ended`, `session.next.step.ended`) and store meaningful content to VectorStore via the lifecycle listener.

#### Scenario: Tool success triggers memory storage
- **WHEN** a `session.next.tool.success` event is published
- **THEN** the system extracts the tool result (title + output, truncated to 500 chars) and stores it as a memory entry with type "action"
- **THEN** the stored memory is retrievable via VectorStore search

#### Scenario: Compaction ended triggers memory storage
- **WHEN** a `session.next.compaction.ended` event is published
- **THEN** the system stores the compaction summary text as a memory entry with type "summary"

#### Scenario: Empty or meaningless content produces no memory
- **WHEN** an event carries no meaningful content (e.g. empty tool output)
- **THEN** the system does not store a memory entry

### Requirement: Step.Ended throttling
The system SHALL throttle `session.next.step.ended` events by `storeInterval` (default: 3) to prevent noise — only every Nth step event produces a memory entry.

#### Scenario: Step events throttled by storeInterval
- **GIVEN** storeInterval is set to 3
- **WHEN** 3 consecutive `session.next.step.ended` events occur
- **THEN** only the 3rd event produces a memory entry (type "reasoning")

### Requirement: Fail-open storage
Memory storage failures SHALL NOT break the event flow or session operation.

#### Scenario: Storage failure does not block events
- **WHEN** VectorStore.store() fails
- **THEN** the error is swallowed and the event flow continues uninterrupted

### Requirement: Per-prompt memory recall
The system SHALL search VectorStore for relevant memories on every prompt and inject matching entries into SystemPrompt.environment() as a `<memory_context>` block.

#### Scenario: Relevant memories injected into system prompt
- **WHEN** a prompt is sent to the model
- **THEN** the system searches VectorStore for memories relevant to the session context
- **THEN** matching memories (score >= recallMinScore, up to recallLimit) are included in the system prompt as context

#### Scenario: No relevant memories found
- **WHEN** a prompt is sent and VectorStore returns no relevant matches
- **THEN** the system proceeds without memory context

### Requirement: Memory deduplication
The system SHALL avoid storing duplicate or near-identical memory entries for the same conversation context.

#### Scenario: Duplicate content not stored
- **WHEN** the same content is about to be stored and a near-identical entry already exists (score > 0.95)
- **THEN** the system skips the storage

### Requirement: Per-session memory tagging
Stored memory entries SHALL include the session ID and type metadata for filtered retrieval.

#### Scenario: Memory tagged with session metadata
- **WHEN** an event triggers memory storage
- **THEN** the memory entry contains the session ID and a type tag reflecting the source event type
```

## openspec/changes/memory-feature-completion/specs/memory-tools/spec.md

- Source: openspec/changes/memory-feature-completion/specs/memory-tools/spec.md
- Lines: 1-42
- SHA256: 940d93abf0ebdc974460acc38d67845954dd02de246d0e9f575c9002de8180c4

```md
## ADDED Requirements

### Requirement: Store memory tool
The system SHALL provide the LLM with a `memory_store` tool that accepts content, optional type, tags, and session_id, then calls VectorStore.store() and returns the new memory ID.

#### Scenario: LLM stores a memory
- **WHEN** the LLM calls the `memory_store` tool with content "remember that user prefers dark mode"
- **THEN** the entry is stored in VectorStore and the tool returns a unique memory ID

#### Scenario: Store with tags
- **WHEN** the LLM calls `memory_store` with content and tags "preferences,ui"
- **THEN** the entry is stored with the specified tags for filtered retrieval

### Requirement: Search memory tool
The system SHALL provide the LLM with a `memory_search` tool that accepts a query string and optional limit, calls VectorStore.search(), and returns matching memory entries ranked by relevance.

#### Scenario: LLM searches memories
- **WHEN** the LLM calls `memory_search` with query "user preferences"
- **THEN** the tool returns ranked memory entries matching the query

#### Scenario: Search with custom limit
- **WHEN** the LLM calls `memory_search` with query "project context" and limit 3
- **THEN** the tool returns at most 3 matching entries

### Requirement: Remove memory tool
The system SHALL provide the LLM with a `memory_remove` tool that accepts a memory ID and calls VectorStore.remove().

#### Scenario: LLM removes a memory
- **WHEN** the LLM calls `memory_remove` with a valid memory ID
- **THEN** the entry is removed from VectorStore
- **THEN** subsequent searches no longer return that entry

#### Scenario: Remove non-existent memory
- **WHEN** the LLM calls `memory_remove` with an invalid memory ID
- **THEN** the tool completes without error (no-op)

### Requirement: Tool registration
The three memory tools SHALL be registered in the tool registry alongside existing tools.

#### Scenario: Tools appear in tool list
- **WHEN** the system enumerates available tools
- **THEN** `memory_store`, `memory_search`, and `memory_remove` are included
```

