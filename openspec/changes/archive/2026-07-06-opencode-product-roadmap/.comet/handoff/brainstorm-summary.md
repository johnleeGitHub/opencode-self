# Brainstorm Summary

- Change: opencode-product-roadmap
- Date: 2026-07-03

## Confirmed Technical Approach

三阶段主题驱动路线图：Phase 1 补齐差距 → Phase 2 建立深度 → Phase 3 生态壁垒。

Phase 1（1-2月）：持久记忆(SQLite FTS5) + /goal 自主完成任务 + 长程任务持久化 + MCP 自动发现
Phase 2（3-4月）：模型路由降本 + Hashline 锚点编辑 + LSP/DAP 深度 + Advisor
Phase 3（5-6月）：MOA + TTSR + 记忆升级(向量) + 插件市场 + auto-PR

## Key Trade-offs and Risks

- MOA 80x 成本风险 → 默认关闭+预算上限
- Hashline 需侵入 Edit 工具链 → Phase 2 投入
- MiMo Code 是 OpenCode fork，核心改进会传播 → 优先做 MiMo 无法继承的能力
- omp 迭代极快(502 releases) → Prioritize 不 copy

## Testing Strategy

N/A - 产品路线图规划，非功能实现。

## Spec Patches

- 移除企业能力（用户要求）
- 移除新手引导（用户要求）
- 移除 AST（分析判定 LSP+Hashline 已覆盖）
- 新增 /goal（Phase 1 P0，来自 Codex/CC/Hermes）
- 持久记忆改用 MemOS 集成（替代自建 SQLite FTS5）
- TUI 差距分析完成：工具调用卡片/Agent 看板/记忆面板 为高优先级 TUI 缺陷