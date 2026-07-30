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
