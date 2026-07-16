---
comet_change: unify-memory-service
role: technical-design
canonical_spec: openspec
---

# Design Doc — 统一记忆服务 (unify-memory-service)

## 1. 概述

将三个互不关联的内存系统统一到单一 VectorStore 服务：

- **VectorStore** (`packages/opencode/src/memory/vector-store.ts`) — 已完整实现的 Effect-native 服务（SQLite + Ollama embedding + FTS5 + TF-IDF 三层搜索），但未接入 AppRuntime。
- **`/learn` 命令** (`packages/opencode/src/command/template/learn.txt` + `command/index.ts:106-114`) — 直连主 app DB 让 LLM 生成内联 `sqlite3` 查询。
- **MemOS 插件** (`packages/memos-opencode-plugin/`) — 外部服务适配器，重复 VectorStore 的能力。

本变更：注册 VectorStore → 改造 `/learn` 为其消费者 → 删除 MemOS。

## 2. 设计发现（实际代码 vs Open 假设）

### 2.1 `memory/index.ts` 不存在

`packages/opencode/src/memory/` 目录仅有 `vector-store.ts`，无 `index.ts`。自重导出 `export * as VectorStore from "./vector-store"` 已存在于 `vector-store.ts:180`。全代码库无任何文件 import `@/memory`（grep 零命中）。

→ **Open tasks.md Task 1.1（"在 index.ts 加 export"）基于错误前提，为空操作。** 注册时直接 `import { VectorStore } from "@/memory/vector-store"` 取 `VectorStore.node`。Task 1 改写为 app-runtime 接线即可。

### 2.2 VectorStore 完全孤立

零消费者。`node = { service, layer, deps: [FSUtil.node] }`，FSUtil 已在 AppLayer 靠前位置，依赖图自然解析。注册纯增量、零风险。

### 2.3 `/learn` 语义缺口（核心）

| | 当前 `/learn` 读取 | VectorStore.search() 搜索 |
|---|---|---|
| **数据库** | 主 app DB (`Database.path()`) | 独立 `vectors.db` |
| **数据** | `session`、`message` 表（会话历史） | `memory_entries`（知识条目：content/type/tags） |

Open spec 写 "/learn SHALL retrieve memory entries via VectorStore.search()"，但 VectorStore 不含会话历史。spec 混淆了两类数据源；且 spec 仅提 search/retrieve，Task 5.1 却暗示 store。

**决策（用户已确认 2026-07-16）：方案 A。** `/learn` 保留会话历史分析（改由服务端预检索），同时召回 VectorStore 既有记忆。`/learn` **不** store 进 VectorStore（store 侧列为 Out-of-Scope，与 design.md "最小改动" 决策一致）。

## 3. 架构方案

### 3.1 组件图

```
                    AppLayer (app-runtime.ts)
                   ┌─────────────────────────────┐
   FSUtil.node ────┤                             │
                   │   ... existing nodes ...    │
                   │   VectorStore.node  ◄ NEW    │  deps: [FSUtil.node]
                   │   Session.node              │
                   │   Command.node              │
                   └──────────┬──────────────────┘
                              │
                   Command Service (command/index.ts)
                              │
              ┌───────────────┼───────────────┐
              ▼               ▼               ▼
          /learn          /advisor         (other cmds)
              │
              ▼  template(sessionID) — async, bridge.promise(Effect.gen)
   ┌──────────────────────────────────────┐
   │ yield* VectorStore.Service           │ → search() → prior memories
   │ yield* Session.Service (or Database) │ → list()  → recent session summaries
   │ format both → inject into template   │
   └──────────────────────────────────────┘
```

### 3.2 数据流

**`/learn` 改造后（方案 A）：**

1. 用户运行 `/learn`，触发 `commands.learn.template(sessionID)`。
2. `bridge.promise(Effect.gen(...))` 内：
   - `yield* VectorStore.Service` → `search("*" or sessionID, limit)` 召回既有记忆条目。
   - `yield* Session.Service` → `list()` 取近期会话列表（id/title/agent/time_created）；按需取会话消息（经 Database 或 Session 相关服务）。
3. 将两段上下文格式化注入 template：`## Prior Memories` + `## Recent Sessions`。
4. LLM 收到预检索上下文，分析并产出 SKILL.md —— **不再生成内联 SQL**。

**删除 MemOS：** `packages/memos-opencode-plugin/` 整目录删除。零内部引用（grep 确认），数据存于外部 MemOS 服务而非插件目录，无需迁移。

### 3.3 接口定义

**VectorStore.Service（已存在，不变）：**
```ts
interface Interface {
  readonly store: (input: StoreInput) => Effect.Effect<string>
  readonly search: (query: string, limit?: number) => Effect.Effect<MemoryEntry[]>
  readonly remove: (id: string) => Effect.Effect<void>
}
export const node = { service: Service, layer, deps: [FSUtil.node] }
```

**`/learn` template 签名变更：**
```ts
// before (sync getter):
get template() { return PROMPT_LEARN.replace("${dbPath}", Database.path()) }

// after (async, advisor pattern index.ts:140-172):
template(sessionID: string) {
  return bridge.promise(Effect.gen(function* () {
    const vs = yield* VectorStore.Service
    const memories = yield* vs.search("*", 20)         // prior memory entries
    const sessions = yield* Session.Service            // recent session summaries
    const recent = yield* sessions.list()
    return PROMPT_LEARN
      .replace("${memories}", formatMemories(memories))
      .replace("${sessions}", formatSessions(recent))
  }))
}
```

`learn.txt` template 相应改造：删除 `sqlite3 ${dbPath}` 指令块，改为 `${memories}` / `${sessions}` 占位段。

## 4. 方案对比

| | 方案 A（推荐 ✓） | 方案 B | 方案 C |
|---|---|---|---|
| `/learn` 读会话历史 | ✓ 服务端预检索 | ✗ 丢弃 | ✓ 服务端 |
| `/learn` 用 VectorStore | ✓ search 召回 | ✓ 仅 search | ✓ search + store |
| fresh install 可用 | ✓ | ✗ VectorStore 空 | ✓ |
| 改动量 | 中（template + handler） | 小 | 大（捕获 LLM 输出 + store） |
| 符合"最小改动" | ✓ | ✓ | ✗ |
| 风险 | 低 | 中（破坏核心功能） | 中 |

**选定方案 A**：忠实于 spec（消除内联 SQL、注入预检索条目），保留 fresh install 可用性，diff 最小。

## 5. 风险登记表

| ID | 风险 | 级别 | 缓解 |
|----|------|------|------|
| R1 | template 改造（预注入 vs LLM 写 SQL）影响 SKILL.md 质量 | 中 | 方案 A 保留会话历史段；Task 5 端到端验证输出 |
| R2 | Ollama 不可用 | 低 | VectorStore 已有 FTS5→TF-IDF 兜底，无需新增 |
| R3 | 删除 MemOS 破坏外部工作流 | 低 | changelog 记录；grep 确认零内部引用 |
| R4 | app-runtime 接线位置错误 | 低 | VectorStore.node 置于 FSUtil.node 之后；`bun typecheck` 验证 |
| R5 | `Database.path()` import 变为孤儿 | 低 | `/learn` 改造后若不再用 Database，移除该 import |

## 6. 测试策略

| 层级 | 内容 |
|------|------|
| **单元** | 断言 AppRuntime 能解析 `VectorStore.Service`（Effect 成功 yield） |
| **集成** | `/learn` 端到端（Task 5.1-5.3）：运行 `/learn`、验证产出 SKILL.md、新 session 内 VectorStore.search 可召回 |
| **类型** | `bun typecheck`（packages/opencode） |
| **回归** | template 改造后 `/learn` 仍产出有效 SKILL.md；启动无 MemOS 报错 |

## 7. Spec Patches（回写 delta spec）

1. **`specs/vector-store/spec.md`** — "/learn uses VectorStore" 需求补充场景：明确数据流为方案 A（服务端预检索会话摘要 + VectorStore 记忆条目注入；不 store）。
2. **`tasks.md`** — Task 1.1 改写：指向不存在的 `index.ts` → "在 `app-runtime.ts` 中 `import { VectorStore } from \"@/memory/vector-store\"` 并将 `VectorStore.node` 加入 AppLayer"。

## 8. 不做什么（Out of Scope）

- 不改 VectorStore 内部搜索算法（Ollama → FTS5 → TF-IDF 保持）
- 不新增 embedding provider / 搜索后端
- 不迁移 MemOS 已有数据（无标准导出格式）
- `/learn` 不 store 进 VectorStore（store 侧为未来增强）
- 无前端 UI / CLI 变更（除 `/learn` 行为本身）
