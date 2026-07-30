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
