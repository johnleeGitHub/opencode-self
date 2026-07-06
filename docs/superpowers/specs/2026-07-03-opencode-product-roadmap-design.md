---
comet_change: opencode-product-roadmap
role: technical-design
canonical_spec: openspec
archived-with: 2026-07-06-opencode-product-roadmap
status: final
---

# OpenCode 三阶段产品路线图设计

## 背景

基于 2026 年 7 月 11 款 AI 编程 Agent 竞品深度调研形成。OpenCode 在模型覆盖（75+）和 MCP 生态（500+）上有显著优势，但在持久记忆、编辑准确率、模型路由降本、`/goal` 自主完成任务等方面存在关键差距。

## 三阶段规划

### Phase 1：补齐差距（1-2月）
- **持久记忆 — 集成 MemOS**：基于 MemOS（Apache 2.0, 10k stars, LoCoMo 92.34）写 OpenCode Plugin adapter。参考 memos-local-plugin OpenClaw adapter 模式。session.created→auto-recall，session.compacted→auto-retain，暴露 memory_search/memory_store 工具。
- **`/goal` 自主完成任务**：设置可验证条件 → Agent 跨轮次工作 → 轻量模型评估 → 完成或超时
- **长程任务持久化**：BackgroundJob 从内存迁移到 SQLite
- **MCP 自动发现**：启动时扫描常见路径和端口

### Phase 2：建立深度（3-4月）
- **模型路由降本**：按任务类型自动路由 + fallback chains
- **Hashline 锚点编辑**：基于内容哈希的编辑精度提升（参考 omp 6.7%→68.3%）
- **LSP/DAP 深度集成**：rename 引用追踪、断点调试
- **Advisor 第二模型**：监控主 Agent 输出并注入反馈

### Phase 3：生态壁垒（5-6月）
- **MOA 多模型协同**：参考 Hermes Agent，严格成本控制
- **TTSR 流规则**：正则触发中断+注入+重试，0 token 成本
- **记忆升级**：引入向量嵌入 + 语义检索
- **插件市场 + auto-PR**

## 竞品对标

| 能力 | 对标竞品 | 版本/数据源 |
|------|---------|-----------|
| 持久记忆 | MemOS（非竞品，直接集成） | Apache 2.0, LoCoMo 92.34 |
| /goal | Codex CLI / Claude Code / Hermes | v0.128.0 / v2.1.139 / v0.13.0 |
| 模型路由 | omp 6角色路由+fallback | v16.3.4 |
| Hashline | omp Hashline 68.3% | v16.3.4 |
| LSP/DAP | omp 14 LSP ops + 28 DAP ops | v16.3.4 |
| Advisor | omp Advisor role | v16.3.4 |
| MOA | Hermes Agent v0.18.0 | 80x成本经验 |
| TTSR | omp 时间旅行流规则 | v16.3.4 |
| auto-PR | Claude Code v2.1.198 | 2026-07-01 |
| 插件市场 | Codex Plugin marketplace | v0.142.2 |
| MCP生态 | 全行业标准 | - |

## 排除范围
- 企业级能力（团队协作/审计/SSO）— 用户排除
- 新手引导 — 用户排除
- AST 结构查询 — 分析后判定 LSP+Hashline 已覆盖
- GUI IDE — 不在范围
