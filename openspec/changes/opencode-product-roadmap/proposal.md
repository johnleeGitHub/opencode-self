## Why

OpenCode 在 AI 编程 Agent 赛道拥有顶尖的安全评级和模型覆盖，但竞品深度调研揭示了关键差距：

- **持久记忆**：OpenCode 为 0，但 MemOS（Apache 2.0, 10k stars）已提供成熟方案，LoCoMo 92.34 / LongMemEval 93.40
- **编辑准确率**：Oh My Pi 的 Hashline 锚点策略将首次编辑准确率从 6.7% 提升至 68.3%，OpenCode 无类似机制
- **模型路由**：Oh My Pi 支持 6 角色路由 + fallback chains，OpenCode 仅手动模型切换
- **易用性**：OpenCode 评分 2.5/5 为所有竞品最低，新手引导完全缺失

若不系统性地补齐这些差距，OpenCode 在开发者群体中的采用率将持续被体验更优的竞品侵蚀。

## What Changes

- 制定 OpenCode 三阶段产品路线图（短期/中期/长期），覆盖 4 个方向
- 每阶段基于竞品深度对标（标注具体版本号和功能名），确保规划有依据
- Phase 1（1-2月）：持久记忆 MVP + `/goal` 自主完成任务 + 长程任务持久化 + MCP 自动发现
- Phase 2（3-4月）：模型路由降本 + Hashline 编辑 + LSP/DAP 深度 + Advisor
- Phase 3（5-6月）：MOA 多模型协同 + TTSR + 记忆升级 + 插件市场 + auto-PR
- 每项能力标注对标竞品、关键交付物、验收标准

## Capabilities

### New Capabilities
- `user-experience`: 持久记忆系统（基于 SQLite FTS5）、长程任务持久化
- `ecosystem-extensibility`: 模型路由降本（任务级路由 + fallback chains）、MCP 自动发现、插件市场
- `agent-capabilities`: `/goal` 自主完成任务、Hashline 锚点编辑、LSP 深度集成（rename 追踪）、DAP 调试集成、Advisor 第二模型监控
- `moa-orchestration`: MOA 多模型协同（参考 Hermes Agent 模式，严格成本控制）

### Modified Capabilities
<!-- No existing spec requirements are changing -->

## Impact

- 架构演进：记忆系统基于 **MemOS**（Apache 2.0）集成，OpenCode 通过 plugin adapter 接入，无需自建基础设施
- 编辑系统：Hashline 锚点需要侵入式修改 Edit 工具
- 成本控制：模型路由和 MOA 需要新增预算管理机制
- 无 API 破坏性变更