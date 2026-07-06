---
change: opencode-product-roadmap
design-doc: docs/superpowers/specs/2026-07-03-opencode-product-roadmap-design.md
base-ref: 458ec7b372f1191f85d2c27419b754dae3d7771d
archived-with: 2026-07-06-opencode-product-roadmap
---

# OpenCode 三阶段产品路线图 — 实施计划

## 阶段总览

| Phase | 时间 | 主题 | 核心交付 |
|-------|------|------|---------|
| 1 | 1-2月 | 补齐差距 | MemOS 持久记忆 + /goal + 工具卡片 + 斜杠命令 + WebBridge |
| 2 | 3-4月 | 建立深度 | 模型路由 + Hashline + LSP/DAP + Advisor + Agent看板 + 记忆面板 |
| 3 | 5-6月 | 生态壁垒 | MOA + TTSR + auto-PR + 会话分支 + 插件市场 + 自进化 |

## Phase 1 任务分解

### Task 1：持久记忆 — 集成 MemOS（P0）
- 开发 MemOS 的 OpenCode Plugin adapter
- 参考 memos-local-plugin 的 OpenClaw adapter 模式
- Hook 到 session.created（auto-recall）和 session.compacted（auto-retain）
- 暴露 memory_search / memory_store 工具给 Agent
- 本地优先（SQLite FTS5 + 向量），可选 MemOS Cloud
- 交付：@memtensor/memos-opencode-plugin（npm 包）

### Task 2：/goal 自主完成任务（P0）
- 实现 /goal 命令：设置可验证完成条件
- 轻量评估模型（如 GPT-4o-mini）作为 verifier
- Turn budget 控制（默认 20 轮）
- pause / resume / clear 生命周期管理
- 对标：Codex CLI v0.128.0 / Claude Code v2.1.139 / Hermes v0.13.0
- 验收：/goal "使所有测试通过" 后 Agent 自动迭代直到测试绿色

### Task 3：工具调用卡片 + 编辑预览（P1）
- 工具调用结果以结构化卡片渲染（区别于普通文本）
- 编辑前显示 staged diff 预览
- 对标：omp 工具卡片、Crush staged diff

### Task 4：斜杠命令 + Shell 插值（P1）
- 支持 .opencode/commands/ 目录的自定义命令
- $1 / $ARGUMENTS / !command 插值
- 对标：Trae CLI 斜杠命令

### Task 5：WebBridge 浏览器操控（P1）
- 浏览器扩展 + CDP 协议
- Agent 可操作已登录的浏览器上下文
- 对标：Kimi Work WebBridge

### Task 6：长程任务持久化 + MCP 自动发现（P2）

## Phase 2 任务分解

### Task 7：模型路由降本系统
- 按任务类型自动路由（简单→低成本模型，复杂→强模型）
- Fallback chains（429/配额耗尽自动降级）
- 对标：omp 6 角色路由 + Trae 多模型调度

### Task 8：Hashline 锚点编辑
- 基于内容哈希定位编辑位置
- 编辑准确率 6.7% → 68.3%
- 对标：omp Hashline（独家）

### Task 9：LSP/DAP 深度集成
- LSP：从查询扩展到 workspace/willRenameFiles（rename 引用追踪）
- DAP：支持 lldb-dap/dlv/debugpy 三大适配器
- 对标：omp 14 LSP ops + 28 DAP ops

### Task 10：Agent 看板 + 后台任务管理面板
- 统一管理所有后台 task 状态/进度/成本
- 对标：Claude Code `claude agents` / Hermes 背景监控

### Task 11：记忆管理面板 + Collab 增强 + 紧凑模式
- 记忆查看/编辑/删除 UI（与 MemOS 集成配套）
- Collab QR 码 + 浏览器查看模式
- 紧凑模式 + 桌面通知 + 鼠标交互

### Task 12：Advisor + TTSR 流规则

## Phase 3 任务分解

### Task 13：MOA 多模型协同
- 参考 Hermes Agent v0.18.0
- 严格成本控制（默认关闭 + 预算上限 + 用户确认）

### Task 14：插件市场 + TTSR + auto-PR + 会话分支 + 自进化
- 插件市场/MCP 商店
- TTSR 时间旅行流规则（对标 omp）
- 后台 Agent auto-PR（对标 Claude Code）
- 会话分支可视化（对标 ZCode）
- 自进化 /learn（对标 Hermes）
- 记忆升级引入向量

### Task 15：路线图定稿
- 产出竞品能力矩阵表
- 产出最终路线图文档（含时间轴和甘特图）
- 收集核心团队反馈
