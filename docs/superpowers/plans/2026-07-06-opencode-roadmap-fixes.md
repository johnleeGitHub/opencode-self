---
change: opencode-product-roadmap
design-doc: docs/superpowers/specs/2026-07-03-opencode-product-roadmap-design.md
base-ref: 5bf5076540a7925c1c9cc6b7c269d49f6d49b7e6
archived-with: opencode-product-roadmap
status: archived
---

# OpenCode 产品路线图 — 代码审查修复计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task.

**Goal:** 修复验证阶段代码审查发现的 3 个 Important 项

**Scope:** 文档编辑，无代码变更

**Files to edit:**
- `openspec/changes/opencode-product-roadmap/tasks.md` — 追加 3 项任务
- `openspec/changes/opencode-product-roadmap/specs/user-experience/spec.md` — 补充工具调用卡片/斜杠命令/WebBridge 场景
- `openspec/changes/opencode-product-roadmap/specs/ecosystem-extensibility/spec.md` — 补充 MCP 自动发现/插件市场场景
- `openspec/changes/opencode-product-roadmap/design.md` — 补充资源估算和成功指标

---

### Task A: 补充 delta spec 场景

**Files:**
- Modify: `openspec/changes/opencode-product-roadmap/tasks.md`
- Modify: `openspec/changes/opencode-product-roadmap/specs/user-experience/spec.md`

**Description:** 工具调用卡片、斜杠命令、WebBridge 在 plan.md 中规划但在 delta spec 中缺少对应场景。需在 `user-experience` spec 中补充。

- [x] **Step 1: 在 user-experience spec 补充工具调用卡片场景**

  在 openspec/changes/opencode-product-roadmap/specs/user-experience/spec.md 中追加：

  ```markdown
  ### Requirement: 工具调用卡片渲染
  OpenCode SHALL 以结构化卡片形式渲染工具调用结果，区别于普通文本消息，便于用户快速识别和审查工具操作。

  #### Scenario: 工具调用显示卡片
  - **WHEN** Agent 执行文件编辑或命令工具
  - **THEN** 工具调用结果以卡片形式展示，包含工具名称、输入参数、执行状态、输出摘要

  ### Requirement: 斜杠命令 + Shell 插值
  OpenCode SHALL 支持 .opencode/commands/ 目录的自定义斜杠命令，支持参数插值。

  #### Scenario: 自定义斜杠命令执行
  - **WHEN** 用户在 .opencode/commands/ 中定义命令模板并输入 `/my-command $arg1`
  - **THEN** $arg1 被替换为用户输入，执行结果返回给会话

  ### Requirement: WebBridge 浏览器操控
  OpenCode SHALL 支持通过浏览器扩展 + CDP 协议操控用户浏览器，复用用户登录态。

  #### Scenario: 浏览器操作
  - **WHEN** Agent 需要访问需登录态保护的网页
  - **THEN** CDP 连接用户浏览器打开目标页面，读取页面内容返回给 Agent
  ```

- [x] **Step 2: 更新 tasks.md 追加任务项**

  在 tasks.md 末尾追加：

  ```markdown
  ## 6. 代码审查修复

  - [x] 6.1 补充 delta spec 场景（工具调用卡片/斜杠命令/WebBridge）
  - [x] 6.2 补充资源估算（团队规模/依赖关系图）
  - [x] 6.3 补充成功指标（召回率/完成轮数/降本幅度）
  ```

- [x] **Step 3: Commit**

  ```bash
  git add openspec/changes/opencode-product-roadmap/specs/user-experience/spec.md
  git add openspec/changes/opencode-product-roadmap/tasks.md
  git commit -m "fix(roadmap): add tool-cards, slash-commands, WebBridge scenarios to delta spec"
  ```

---

### Task B: 补充资源估算

**Files:**
- Modify: `openspec/changes/opencode-product-roadmap/design.md`

**Description:** 在 design.md 中增加团队规模假设和功能依赖关系 mermaid 图。

- [x] **Step 1: 在 design.md 追加资源估算章节**

  在 design.md 的 Risks/Trade-offs 之后、竞品 Standout Features 之前插入资源估算段落：

  ```markdown
  ## 资源估算与依赖关系

  **假设团队规模：** 3 名全栈工程师 + 1 名 AI infra 工程师

  **功能依赖关系：**

  ```mermaid
  graph LR
      subgraph Phase1
          A[MemOS 集成] --> B[/goal 执行引擎]
          A --> C[长程任务持久化]
          D[MCP 自动发现] --> E[工具调用卡片]
          F[斜杠命令] --> G[WebBridge]
      end
      subgraph Phase2
          H[模型路由降本] --> I[Hashline 锚点编辑]
          J[LSP 深度集成] --> K[DAP 调试集成]
          A --> L[记忆管理面板]
          B --> M[Advisor 第二模型]
      end
      subgraph Phase3
          H --> N[MOA 多模型协同]
          E --> O[插件市场]
          K --> P[TTSR 流规则]
          B --> Q[背景 auto-PR]
      end
  ```

  **Phase 1 估算（假设 3 名全栈）：** 6-8 周
  - MemOS 集成：2 周（1 人，含原型验证）
  - /goal 引擎：3 周（2 人）
  - 工具调用卡片 + 斜杠命令：2 周（1 人）
  - MCP 自动发现 + 长程持久化：2 周（1 人）
  - WebBridge：2 周（1 人）
  - 集成测试 + 缓冲：1 周

  **Phase 2 估算（假设 4 人）：** 8-10 周
  **Phase 3 估算（假设 4 人）：** 8-10 周
  ```

- [x] **Step 2: Commit**

  ```bash
  git add openspec/changes/opencode-product-roadmap/design.md
  git commit -m "fix(roadmap): add resource estimation and dependency graph"
  ```

---

### Task C: 补充成功指标

**Files:**
- Modify: `openspec/changes/opencode-product-roadmap/design.md`

**Description:** 在 design.md 的 Phase 描述中每关键功能增加"成功指标"列。

- [x] **Step 1: 在 design.md 追加成功指标**

  在 design.md 的综合优先级排序区域，为每个 Phase 增加成功指标表格。

  定位设计.md中"综合优先级排序"章节（约第196行），在每个 Phase 列表后插入成功指标表格：

  ```markdown
  **Phase 1 成功指标：**

  | 功能 | 关键指标 | 目标值 | 测量方式 |
  |------|---------|:-----:|---------|
  | MemOS 持久记忆 | 跨会话回忆准确率 | ≥85% | 用户反馈问卷 |
  | /goal 自主完成任务 | 平均完成轮数 | ≤15 轮 | 内部统计 |
  | /goal 自主完成任务 | 用户手动干预率 | ≤20% | 内部统计 |
  | 工具调用卡片 | 用户点击卡片查看详情率 | ≥40% | 埋点 |
  | 斜杠命令 | 命令模板创建数/周 | ≥5 | 内部统计 |
  | MCP 自动发现 | 发现成功率 | ≥95% | 启动检测 |
  | 长程任务持久化 | 中断恢复成功率 | ≥99% | 集成测试 |

  **Phase 2 成功指标：**

  | 功能 | 关键指标 | 目标值 | 测量方式 |
  |------|---------|:-----:|---------|
  | 模型路由降本 | 每会话 token 成本降幅 | ≥30% | 内部统计 |
  | Hashline 锚点编辑 | 首次编辑准确率 | ≥50%（从 6.7%） | A/B 测试 |
  | LSP 深度集成 | Rename 引用更新成功率 | 100% | 集成测试 |
  | DAP 调试集成 | 调试会话启动成功率 | ≥95% | 集成测试 |
  | Agent 看板 | 用户查看面板率/天 | ≥1 | 埋点 |

  **Phase 3 成功指标：**

  | 功能 | 关键指标 | 目标值 | 测量方式 |
  |------|---------|:-----:|---------|
  | MOA 多模型协同 | 代码正确率对比单模型提升 | ≥15% | A/B 测试 |
  | TTSR 流规则 | 规则触发误报率 | ≤5% | 内部统计 |
  | 插件市场 | 上架 MCP 服务器数 | ≥20 | 手动静检 |
  | 背景 auto-PR | PR 接受率 | ≥70% | 内部统计 |
  ```

- [x] **Step 2: Commit**

  ```bash
  git add openspec/changes/opencode-product-roadmap/design.md
  git commit -m "fix(roadmap): add success metrics for all phases"
  ```

---

### Task D: 同步更新 Design Doc

**Files:**
- Modify: `docs/superpowers/specs/2026-07-03-opencode-product-roadmap-design.md`

**Description:** 确保 canonical design doc 与 delta design.md 保持一致。

- [x] **Step 1: 在 canonical design doc 中增加引用指向完整版本**

  在 design doc 末尾追加：

  ```markdown
  ## 参考与延伸阅读

  本 Design Doc 为精简版路线图概览。完整竞品分析、资源估算、成功指标和功能依赖关系见：
  - `openspec/changes/opencode-product-roadmap/design.md` — 完整分析文档
  - `docs/superpowers/plans/2026-07-03-opencode-roadmap-plan.md` — 实施计划
  ```

- [x] **Step 2: Commit**

  ```bash
  git add docs/superpowers/specs/2026-07-03-opencode-product-roadmap-design.md
  git commit -m "fix(roadmap): add cross-reference to full analysis in design doc"
  ```
