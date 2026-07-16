# Brainstorm Summary

- Change: unify-memory-service
- Date: 2026-07-15

## Confirmed Technical Approach

**Approach A — user confirmed 2026-07-16 ("继续").** Convert `/learn` `get template()` → async `template(sessionID)` via `bridge.promise(Effect.gen(...))` (advisor pattern, index.ts:140-172). Handler pre-retrieves recent session summaries server-side (via Session.list() / Database service — no LLM-generated SQL) AND searches VectorStore for prior memories; injects both context sections into the template. LLM no longer writes inline SQL. `/learn` does NOT store into VectorStore in this change (store-side is out-of-scope, future enhancement — consistent with design.md "minimal change" decision). Keeps /learn working on fresh installs; smallest faithful diff.

## Design Findings (from actual code, vs Open phase assumptions)

1. `packages/opencode/src/memory/index.ts` DOES NOT EXIST. The `memory/` directory contains only `vector-store.ts`. The self-reexport `export * as VectorStore from "./vector-store"` already lives at `vector-store.ts:180`. Task 1.1 ("add export to index.ts") is based on a false premise — the export is already in-module. Nobody in the codebase imports `@/memory` at all (grep returned zero hits). → Task 1 should be reframed/dropped; registration just imports `VectorStore.node` from `@/memory/vector-store`.
2. VectorStore is fully isolated — zero consumers. Registering it in AppLayer is purely additive. `node.deps = [FSUtil.node]`, and FSUtil is already in AppLayer, so the dependency graph resolves.
3. **`/learn` semantic gap (central finding):** `/learn` currently reads `session` + `message` tables (session history) from the MAIN app DB via inline `sqlite3 ${dbPath}`. `VectorStore.search()` searches `memory_entries` in a SEPARATE `vectors.db` — different database, different schema. The Open spec says "/learn SHALL retrieve memory entries via VectorStore.search() instead of inline SQLite" but VectorStore does not contain session history. The spec conflates the two data sources and does not state whether `/learn` STORES into VectorStore (Task 5.1 implies store; spec.md only mentions retrieve).

## Candidate Approaches

- **Approach A (recommended):** Convert `/learn` `get template()` → async `template(sessionID)` via `bridge.promise(Effect.gen(...))` (advisor pattern, index.ts:140-172). Handler pre-retrieves recent session summaries server-side (via Database/Session services) AND searches VectorStore for prior memories; injects both into the template. LLM no longer writes inline SQL. Keeps /learn working on fresh installs. Smallest faithful diff.
- **Approach B (spec-literal):** /learn template only receives VectorStore.search() results; no session-DB access. Simplest, but loses fresh-session analysis and yields nothing on first run. Needs a separate populator.
- **Approach C (store-then-recall):** /learn reads session history server-side, extracts patterns, handler stores them into VectorStore via store(); later runs search() to recall. Most complete "unified memory" but biggest change (handler must capture LLM output + call store).

## Key Trade-offs and Risks

- R1 (HIGH): /learn semantic gap unresolved → confirm data flow with user (blocking question).
- R2 (MED): Template regression — pre-injected context vs LLM-generated SQL may change SKILL.md quality. Mitigation: keep session-history section (Approach A); verify in Task 5.
- R3 (LOW): Ollama unavailable → already handled (FTS5→TF-IDF fallback).
- R4 (LOW): MemOS removal breaks external workflows → document in changelog; zero internal importers confirmed.
- R5 (MED): app-runtime wiring placement — VectorStore.node must come after FSUtil.node (it does, FSUtil is early).

## Testing Strategy

- Unit: assert AppRuntime provides VectorStore.Service (Effect resolves).
- Integration: /learn end-to-end (Tasks 5.1-5.3) — store knowledge, new session, recall; no MemOS startup errors.
- Type: `bun typecheck` from packages/opencode.
- Regression: /learn still produces valid SKILL.md after template change.

## Spec Patches (candidates, pending confirmation)

- spec.md "/learn uses VectorStore" requirement: add a scenario clarifying data flow (Approach A: pre-retrieved session summaries + memory entries injected; clarify whether /learn stores into VectorStore).
- tasks.md Task 1.1: references non-existent index.ts → reframe to "import VectorStore.node from @/memory/vector-store in app-runtime.ts" (export already in-module).
