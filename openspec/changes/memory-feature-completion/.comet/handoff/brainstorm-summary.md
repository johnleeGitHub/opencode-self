# Brainstorm Summary

- Change: memory-feature-completion
- Date: 2026-07-29

## 代码现状（已验证）

- `vector-store.ts`: Service tag `@opencode/VectorStore`，Interface = `{ store(input: StoreInput)→Effect<string>, search(query, limit=10)→Effect<MemoryEntry[]>, remove(id)→Effect<void> }`。StoreInput = `{ content, type?, tags?, session_id? }`。node = `LayerNode.make({ service, layer, deps: [FSUtil.node] })`。已注册 app-runtime.ts:68。
- `event-v2-bridge.ts`: Service 继承 `EventV2.Interface`，有 `listen((event) => Effect)` API。event 有 `type/data/location/durable`。已注册 app-runtime.ts:91。
- `session/system.ts`: SystemPrompt.environment(model)→Effect<string[]>，每次 prompt 时调用（prompt.ts:1282）。deps = [Skill.node, MCP.node, locationServiceMapNode]。返回数组含 env 块 + references 块。
- `tool/registry.ts`: `Tool.define(Parameters, Metadata, Service)` 模式。builtin 数组在 239-261 行。deps 含 EventV2Bridge.node 等。
- `tool/todo.ts`: 工具定义参考 — `Tool.define("todowrite", Effect.gen(...))` + `satisfies Tool.DefWithoutID`，execute 返回 `{ title, output, metadata }`。
- `config/config.ts`: Info = ConfigV1.Info（core schema）。多 sibling 目录，子模块如 agent.ts 是纯函数加载器。

## Confirmed Technical Approach

### 模块结构
```
packages/opencode/src/memory/
├── vector-store.ts   (已有，不变)
├── lifecycle.ts      [新增] 事件监听自动存储 + environment() 自动召回
├── tool.ts           [新增] memory_store/search/remove 工具定义
├── config.ts         [新增] 配置 schema + 默认值
└── index.ts          [新增] barrel + Memory.node
```

### 数据流
- 自动存储: EventV2Bridge.listen → 过滤事件类型(Tool.Success/Compaction.Ended/Step.Ended) → VectorStore.store (fail open)
- 自动召回: SystemPrompt.environment() → VectorStore.search(query, recallLimit) → `<memory_context>` 块注入 prompt
- LLM 工具: memory_store/search/remove → VectorStore.Service 方法

### 修改文件
- `system.ts`: environment() 增加 memory_context 块；deps 加 VectorStore.node
- `app-runtime.ts`: VectorStore.node → Memory.node（group VectorStore + Lifecycle）
- `tool/registry.ts`: 导入并注册三个 memory 工具到 builtin

## Key Trade-offs and Risks

1. **事件驱动 vs session hooks**（最重要）: 原始设计稿要求事件驱动（监听 EventV2Bridge），pm spec 简化为 session-end。事件驱动细粒度更高、技术可行（listen API 已存在），但需 Spec Patch 调整验收场景。推荐事件驱动。
2. **召回 query 来源**: environment() 中无用户消息，需从 InstanceState 上下文提取（如 directory/project 信息组合为 query）。
3. **配置位置**: 扩展 core ConfigV1.Info vs 独立模块。推荐扩展 ConfigV1.Info，统一 opencode.jsonc 配置。
4. **工具权限**: memory 工具操作本地 SQLite，风险低。可不加 permission（简化），或加简单 permission check（安全）。

## Testing Strategy

- 单元: lifecycle 事件过滤逻辑、config 默认值、工具参数校验
- 集成: 事件触发 → store → search → environment() 注入端到端
- 验证: `bun typecheck` from packages/opencode；工具出现在 registry 枚举

## Spec Patches

- memory-lifecycle spec: 存储触发从 "session end" 调整为 "事件触发（Tool.Success/Compaction.Ended/Step.Ended）"，补充节流和 fail open 验收场景
- 其余 spec 与设计稿一致，无需修改

## system-design-review checklist 自检

- [x] 背景/方案/详细设计/备选方案/影响范围 齐全
- [x] 模块职责单一，无循环依赖
- [x] 接口定义完整（VectorStore Interface 已有）
- [x] 向后兼容（VectorStore 不变，只增不改）
- [x] 数据流有始有终
- [x] 异常路径兜底（fail open）
- [x] 并发安全（SQLite WAL + Effect.fn）
- [x] 输入校验（Schema.Struct）
- [x] 权限检查（待定：memory 工具低风险，可不加或加简单 check）
