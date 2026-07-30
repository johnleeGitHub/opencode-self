---
change: memory-feature-completion
design-doc: docs/superpowers/specs/2026-07-29-memory-feature-completion-design.md
base-ref: fd9bff857ab7c42362c9de9a48a89fd16ba01a75
---

# Memory Feature Completion — Implementation Plan

## Overview

Complete the memory module: add lifecycle automation (event-driven auto-store + auto-recall), LLM tools (memory_store/search/remove), configuration schema, and barrel export. VectorStore is already implemented and registered but never written to.

## Tasks

### 1. Config Schema (config.ts + core config)
- [x] 1.1 Create `packages/opencode/src/memory/config.ts` — Schema with enabled/autoStore/autoRecall/recallLimit/recallMaxChars/recallMinScore/storeInterval + defaults
- [x] 1.2 Add `memory` optional field to `ConfigV1.Info` in `packages/core/src/v1/config/config.ts`
- [x] 1.3 Wire `export * as ConfigMemory from "./memory"` in `packages/opencode/src/config/config.ts`

### 2. Lifecycle (lifecycle.ts)
- [x] 2.1 Create `packages/opencode/src/memory/lifecycle.ts` — Layer subscribing to EventV2Bridge events (tool.success/compaction.ended/step.ended), extract content, store to VectorStore (fail open, throttle step.ended by storeInterval, dedup via search score > 0.95)
- [x] 2.2 Export `Lifecycle.node` (LayerNode with deps: VectorStore.node, EventV2Bridge.node, Config.node)

### 3. LLM Tools (tool.ts)
- [x] 3.1 Create `packages/opencode/src/memory/tool.ts` — memory_store, memory_search, memory_remove tools using Tool.define pattern
- [x] 3.2 Register memory tools in `packages/opencode/src/tool/registry.ts` (Effect.all init + builtin array, conditional on config.memory?.enabled !== false)

### 4. Barrel (index.ts)
- [x] 4.1 Create `packages/opencode/src/memory/index.ts` — re-export vector-store/config/lifecycle/tool + `Memory.node = LayerNode.group([VectorStore.node, Lifecycle.node])` + `export * as Memory from "."`

### 5. Integration
- [x] 5.1 Modify `packages/opencode/src/session/system.ts` — add `<memory_context>` block to environment(), add VectorStore.node to deps
- [x] 5.2 Modify `packages/opencode/src/effect/app-runtime.ts` — replace `VectorStore.node` with `Memory.node`

### 6. Verification
- [x] 6.1 Run `bun typecheck` from `packages/opencode`
- [x] 6.2 Verify memory tools appear in tool registry
- [x] 6.3 Verify config loading and disabling memory via config
