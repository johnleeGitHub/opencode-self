---
comet_change: opencode-phase1-implement
role: technical-design
canonical_spec: openspec
archived-with: 2026-07-06-opencode-phase1-implement
status: final
---

# Phase 1 实现设计文档

## MemOS 持久记忆
- 创建 OpenCode Plugin adapter，参考 `apps/memos-local-plugin/adapters/openclaw/`
- Hook 到 session.created（auto-recall）、session.compacted（auto-retain）
- 暴露 memory_search / memory_store 工具
- 本地优先（SQLite FTS5 + 向量），可选 MemOS Cloud

## /goal 自主任务
- 实现 /goal set <condition>：启动 Judge 循环
- 每轮结束后调用轻量模型评估完成度
- 默认 20 turn budget，fail-open（judge 失败时继续）
- /goal pause / resume / clear

## 长程任务持久化
- BackgroundJob 从 SynchronizedRef 迁移到 SQLite
- 进程重启后可查询恢复

## MCP 自动发现
- 启动时扫描 ~/.config/opencode/mcp/ 和 .opencode/mcp/ 目录

## 工具调用卡片
- 新增 ToolCard 组件替代纯文本渲染
- 编辑前 staged diff 预览
