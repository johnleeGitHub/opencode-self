# Comet Design Handoff

- Change: opencode-phase3-implement
- Phase: design
- Mode: compact
- Context hash: e17782d032f506d3269a592a72af94364c7d322434a1e61537d253be42e377d8

Generated-by: comet-handoff.sh

OpenSpec remains the canonical capability spec. This handoff is a deterministic, source-traceable context pack, not an agent-authored summary.

## openspec/changes/opencode-phase3-implement/proposal.md

- Source: openspec/changes/opencode-phase3-implement/proposal.md
- Lines: 1-12
- SHA256: c069c540363ba2a365ad4248834244a4dc7ab36b8d9fae6cbad9bec71a2a99da

```md
## Why

Phase 1 和 Phase 2 已补齐 OpenCode 的基础和深度能力。Phase 3 聚焦前沿能力和生态壁垒：MOA 多模型协同、TTSR 流规则、插件市场、auto-PR、会话分支、自进化。

## What Changes

- MOA 多模型协同：参考 Hermes Agent v0.18.0 模式，严格成本控制
- 插件市场 / MCP 商店：可浏览的一键安装
- TTSR 时间旅行流规则：正则触发中断+注入+重试
- 持久记忆升级：引入向量嵌入 + 语义检索
- 后台 Agent auto-PR：完成后自动创建 PR
- 会话分支可视化：从任意点 fork
- 自进化 /learn：工作流蒸馏为可复用 skill```

## openspec/changes/opencode-phase3-implement/design.md

- Source: openspec/changes/opencode-phase3-implement/design.md
- Lines: 1-0
- SHA256: 95208f49b682f84c04d1f6bbde2d2ddc8ae4247720aecd7a3a8363eed61b9133

```md
Phase 3 实现基于路线图设计，覆盖 MOA、插件市场、TTSR、记忆升级、auto-PR、会话分支、自进化 7 个方向。```

## openspec/changes/opencode-phase3-implement/tasks.md

- Source: openspec/changes/opencode-phase3-implement/tasks.md
- Lines: 1-32
- SHA256: d1299e6caa851de9f4618a49c7a56da4a41e935bf013943252910787527896a8

```md
## 1. MOA

- [ ] 1.1 实现 MOA Provider：参考模型并行 + 聚合器
- [ ] 1.2 成本控制：预算上限 + 用户确认
- [ ] 1.3 默认预设：2 参考 + 1 聚合

## 2. 插件市场

- [ ] 2.1 MCP 商店目录 API
- [ ] 2.2 一键安装流程

## 3. TTSR

- [ ] 3.1 流规则引擎：正则匹配 + 中断 + 重试

## 4. 记忆升级

- [ ] 4.1 向量嵌入集成
- [ ] 4.2 语义检索升级

## 5. auto-PR

- [ ] 5.1 后台 agent 完成后 git push + PR

## 6. 会话分支

- [ ] 6.1 从时间线 fork 新会话
- [ ] 6.2 分支可视化

## 7. 自进化

- [ ] 7.1 /learn 命令
- [ ] 7.2 工作流蒸馏```

