# Comet Design Handoff

- Change: opencode-product-roadmap
- Phase: design
- Mode: compact
- Context hash: 55e9c6a7d01a23c6b3016c405afe91030855766c62c3bce23db25809a4f0ff14

Generated-by: comet-handoff.sh

OpenSpec remains the canonical capability spec. This handoff is a deterministic, source-traceable context pack, not an agent-authored summary.

## openspec/changes/opencode-product-roadmap/proposal.md

- Source: openspec/changes/opencode-product-roadmap/proposal.md
- Lines: 1-36
- SHA256: 528de2e7d7cc65fe2c761bf3be10f27f4c0f5e358acc0b67b81156d34de65572

```md
## Why

OpenCode 在 AI 编程 Agent 赛道拥有顶尖的安全评级和模型覆盖，但竞品深度调研揭示了关键差距：

- **持久记忆**：Oh My Pi（Hindsight 完整集成）、Hermes Agent（三层记忆）均已实现生产级跨会话记忆，OpenCode 为 0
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

- 架构演进：记忆系统需要新的基础设施（SQLite FTS5 / 后续向量嵌入）
- 编辑系统：Hashline 锚点需要侵入式修改 Edit 工具
- 成本控制：模型路由和 MOA 需要新增预算管理机制
- 无 API 破坏性变更```

## openspec/changes/opencode-product-roadmap/design.md

- Source: openspec/changes/opencode-product-roadmap/design.md
- Lines: 1-113
- SHA256: 1c5a4ee9b86af13f5093264c4cbc15fea8b4282f2f24eaf35cdf5d732ec363f4

[TRUNCATED]

```md
## Context

本路线图基于 2026 年 7 月 11 款竞品深度调研，对比 OpenCode 现有能力后形成。

### 竞品全景

| # | 竞品 | 版本 | 日期 | Stars | 技术栈 | 定位 |
|---|------|------|------|-------|--------|------|
| 1 | **Oh My Pi** | v16.3.4 | 2026-07-03 | 15.8k | TS+Rust | 终端 AI 编码 Agent（IDE 级深度） |
| 2 | **Claude Code** | v2.1.198 | 2026-07-01 | - | TS | 终端优先完整工程 Agent |
| 3 | **Crush** | v0.80.0 | 2026-06-25 | 25.8k | Go | 终端 TUI AI 编码助手 |
| 4 | **OpenAI Codex CLI** | v0.142.2 | 2026-06-25 | 95k | Rust | 云端/本地自主软件工程 Agent |
| 5 | **Hermes Agent** | v0.18.0 | 2026-07-01 | 208k | Python | 自进化个人 AI 伙伴 |
| 6 | **MiMo Code** | V0.1.0 | 2026-06-10 | - | OpenCode Fork | 长程 CLI 编程 Agent |
| 7 | **Trae CLI/IDE** | v3.6.65 | 2026-06-09 | - | - | 大型项目重构+团队协作 |
| 8 | **Qoder CN CLI** | v1.4.2 | 2026-06-27 | - | Python | 阿里云生态 AI 编码助手 |
| 9 | **ZCode** | v3.2.3 | 2026-07-03 | - | VS Code 内核 | 桌面端 AI IDE |
| 10 | **Kimi Work** | Beta | 2026-06-04 | - | - | 桌面端全场景 Agent |
| 11 | **WorkBuddy** | GA | 2026-06 | - | OpenClaw | 企业级 AI 工作台 |

### 关键竞品能力矩阵（与 OpenCode 直接相关）

```
能力                  OpenCode   omp      CC       Codex    Crush    Hermes   MiMo     Trae     Qoder
──────────────────────────────────────────────────────────────────────────────────────────────────
持久记忆                ❌       ✅       △        ❌       ❌       ✅       ✅       ❌       ❌
                       -        Hindsight 4层200行   -        -        3层      SQLite   -        -
                                                              FTS5
子Agent                ✅       ✅       ✅       △        ❌       ✅       ✅       ✅       ✅
                       task工具  32并发    bg默认   path寻址   -       Supervisor  -       -       -
长程任务持久化           ❌       △       △        ❌       ❌       ❌       ✅       ❌       ❌
                       内存级    弱       弱       -        -        -       checkpoint -      -
Hashline锚点编辑        ❌       ✅       ❌       ❌       ❌       ❌       ❌       ❌       ❌
                              68.3%
LSP深度集成             △       ✅       △        ❌       △       ❌       ❌       ❌       ❌
                       基础     14ops    -        -        LSP     -        -        -       -
DAP调试集成             ❌       ✅       ❌       ❌       ❌       ❌       ❌       ❌       ❌
                             28ops
模型路由                ❌       ✅       ❌       ❌       ❌       ✅       ❌       ✅       ❌
                       -       6角色    -        -        -       MOA路由   -       多模型   -
MCP生态                ✅       ✅       ✅       ✅       ✅       ✅       ✅       ✅       ✅
MCP自动发现             ❌       ❌       ❌       ❌       ❌       ❌       ❌       ❌       ❌
                       全手动   全手动    全手动    MCP     全手动    全手动    全手动    全手动    全手动
                                                      工具搜索
新手引导                ❌       ❌       ❌       ❌       ❌       ❌       ❌       ❌       ❌
可视化Diff              ✅       ✅       ✅       ✅       ✅       ✅       ✅       ✅       ✅
MOA                    ❌       ❌       ❌       ❌       ❌       ✅       ❌       ❌       ❌
                                                     (80x成本)
TTSR流规则              ❌       ✅       ❌       ❌       ❌       ❌       ❌       ❌       ❌
                             0token
Advisor第二模型          ❌       ✅       ❌       ❌       ❌       ❌       ❌       ❌       ❌
Background auto-PR         ❌       ❌       ✅       ❌       ❌       ❌       ❌       ❌       ❌
插件市场                ❌       ❌       ❌       ✅       ❌       ❌       ❌       ❌       △
                                              Plugin                ZCode
时间机器版本管理          ❌       ❌       ❌       ❌       ❌       ❌       ❌       ❌       ❌
                                                                   ZCode有
```

✅=有  △=弱/基础  ❌=无

### OpenCode 的独特优势

1. **MiMo Code 是 OpenCode 的 Fork** — 意味着 OpenCode 的底层改进会直接惠及 MiMo，反之 OpenCode 可借鉴 MiMo 的记忆方案（已用 SQLite FTS5 验证）
2. **模型覆盖最广**（75+）— 没有任何竞品接近这个数字
3. **MCP 生态**（500+）— 行业事实标准，所有竞品都在跟随
4. **MIT 完全开源** — 比 Crush（FSL 限制）、Claude Code（闭源）更自由

### OpenCode 的最大差距（按紧迫性排序）

1. **持久记忆** — omp(Hindsight)/Hermes(3层)/MiMo(SQLite FTS5) 均已实现，OpenCode 为 0。MiMo 验证了 SQLite FTS5 方案可行（SWE-bench 82%）。
2. **编辑准确率** — omp Hashline 6.7%→68.3%，差距数量级
3. **`/goal` 自主完成任务** — Codex CLI 原版 / Claude Code / Hermes Agent 均已实现。核心机制：设置条件→Agent工作→轻量模型评估→循环直到完成。OpenCode 无。
4. **模型路由降本** — omp 6角色路由+fallback，Trae 多模型调度，OpenCode 只有手动切换
5. **长程任务持久化** — 所有竞品至少比 OpenCode 好，MiMo checkpoint 方案可参考
6. **编辑准确率** — omp Hashline 6.7%→68.3%，差距数量级
7. **LSP/DAP 深度** — omp 独家能力

## Goals / Non-Goals

**Goals:**
```

Full source: openspec/changes/opencode-product-roadmap/design.md

## openspec/changes/opencode-product-roadmap/tasks.md

- Source: openspec/changes/opencode-product-roadmap/tasks.md
- Lines: 1-70
- SHA256: f4ea98b39d4bda79043fd0f222c2c84badb8aad4f1698158dfcca26fa247fc47

```md
## 1. 竞品深度分析（已完成基准调研）

- [x] 1.1 调研 Oh My Pi v16.3.4 — Hindsight 记忆/Hashline/LSP/DAP/TTSR/Advisor/角色路由/AST
- [x] 1.2 调研 Claude Code v2.1.198 — 后台 Agent auto-PR/Notification hook/Sonnet 5/Goal/Chrome Agent
- [x] 1.3 调研 Crush v0.80.0 — 本地模型 auto-detection/Agent Skills/工具调用校验
- [x] 1.4 调研 Hermes Agent v0.18.0 — MOA 一等公民/80x 成本/三层记忆/Goal+Subgoal/自进化
- [x] 1.5 调研 OpenAI Codex CLI v0.142.2 — Goal 原版/Plugin marketplace/MCP tool search
- [x] 1.6 调研 Trae CLI v3.6.65 — Hooks/规则嵌套/子Agent/模型切换
- [x] 1.7 调研 Qoder CN CLI v1.4.2 — Quest 2.0/专家团/多模型切换/Cloud Agents
- [x] 1.8 调研 ZCode v3.2.3 — Time Machine/插件管理/会话分支/GLM-5.2
- [x] 1.9 调研 Kimi Work Beta — 300 子Agent/WebBridge/本地优先
- [x] 1.10 调研 MiMo Code V0.1.0 — SQLite FTS5 记忆/Checkpoint subagent/Compose/Max Mode
- [x] 1.11 调研 WorkBuddy GA — 企业级 AI 工作台/微信远程控制/MCP 生态
- [ ] 1.12 产出竞品能力矩阵和差异化定位图（含版本号标注）

## 2. Phase 1：补齐差距（短期 1-2月）

- [ ] 2.1 **持久记忆 MVP**：基于 SQLite FTS5 的跨会话检索，无需向量库
  - 对标：MiMo Code SQLite FTS5（SWE-bench 82%）、omp Hindsight mental-models
  - 交付：retain 工具 + recall 工具 + session_end auto-retain
  - 验收：新会话可检索之前会话的关键决策和上下文
- [ ] 2.2 **/goal 自主完成任务**：设置可验证条件后自动跨轮次工作
  - 对标：Codex CLI 原版 / Claude Code v2.1.139 / Hermes Agent v0.13.0
  - 交付：/goal 命令 + 轻量评估模型 + turn budget + pause/resume/clear
  - 验收：/goal "使所有测试通过" 后 Agent 自动迭代直到测试绿色
- [ ] 2.3 长程任务持久化：BackgroundJob 从内存移到 SQLite
  - 对标：MiMo checkpoint 方案
  - 交付：进程重启后待办任务可查询/恢复
- [ ] 2.4 MCP 自动发现：启动时扫描常见路径 + 端口
  - 对标：行业空白
- [ ] 2.5 Phase 1 优先级排序和资源估算

## 3. Phase 2：建立深度（中期 3-4月）

- [ ] 3.1 **模型路由降本系统**：按任务类型自动路由（简单→低成本模型，复杂→强模型）
  - 对标：omp 6 角色路由 + fallback chains、Trae 多模型调度
  - 关键设计：成本预算控制 + 透明切换通知
- [ ] 3.2 **Hashline 锚点编辑**：基于内容哈希定位编辑位置
  - 对标：omp Hashline（6.7% → 68.3%）
  - 范围：替换/增强当前 edit 工具
- [ ] 3.3 LSP 深度集成：从查询扩展到 rename 引用追踪
  - 对标：omp 14 LSP ops（workspace/willRenameFiles）
  - 当前：OpenCode 有基础 LSP
- [ ] 3.5 DAP 调试集成：支持断点/执行控制/变量检查
  - 对标：omp 28 DAP ops + 14 适配器
  - 范围：lldb-dap/dlv/debugpy 三大适配器
- [ ] 3.6 Agent Advisor：引入第二个模型监控主 Agent 输出
  - 对标：omp Advisor 角色（aside/concern/blocker）
- [ ] 3.7 Phase 2 优先级排序和资源估算

## 4. Phase 3：生态壁垒（长期 5-6月）

- [ ] 4.1 **MOA 多模型协同**：参考 Hermes Agent v0.18.0 模式
  - 关键：严格的成本控制（默认关闭 + 预算上限 + 用户确认）
  - 默认预设设计：低成本开源模型参考 + 强模型聚合
- [ ] 4.2 插件市场 / MCP 商店：可浏览的一键安装
  - 对标：Codex Plugin marketplace、VS Code 插件市场模式
- [ ] 4.3 TTSR 时间旅行流规则：正则触发 + 注入 + 重试
  - 对标：omp TTSR（0 token 成本）
- [ ] 4.4 持久记忆升级：引入本地向量嵌入 + 语义检索
  - 对标：omp Hindsight mental-models / Hermes 3 层
- [ ] 4.5 后台 Agent auto-PR：完成工作后自动创建 PR
  - 对标：Claude Code v2.1.198
- [ ] 4.6 Phase 3 优先级排序和资源估算

## 5. 路线图评审与定稿

- [ ] 5.1 整理完整的竞品能力矩阵表（含版本号和验证日期）
- [ ] 5.2 内审路线图草案，收集核心团队反馈
- [ ] 5.3 根据反馈修订并定稿
- [ ] 5.4 产出最终产品路线图文档（含时间轴和里程碑甘特图）```

## openspec/changes/opencode-product-roadmap/specs/agent-capabilities/spec.md

- Source: openspec/changes/opencode-product-roadmap/specs/agent-capabilities/spec.md
- Lines: 1-39
- SHA256: e9c99afdecce5eecf03bd156998c4d917ae1aadf9887f3899e34b7844ee4ee22

```md
## ADDED Requirements

### Requirement: /goal 自主完成任务
OpenCode SHALL 提供 `/goal` 命令，用户设置一个可验证的完成条件后，Agent 自动跨轮次工作直到条件满足或预算耗尽。每轮结束后由轻量模型评估条件是否达成。

#### Scenario: 设置目标并自动完成
- **WHEN** 用户设置 `/goal 使 test/auth 目录下所有测试通过`
- **THEN** Agent 自动迭代工作（修改代码→运行测试→修复问题），直到所有测试通过或达到轮次上限

#### Scenario: 目标提前终止
- **WHEN** 用户在 `/goal` 执行中手动干预
- **THEN** `goal pause` 暂停循环、`goal clear` 清除目标、新用户消息自动抢占

### Requirement: 子Agent 编排框架
OpenCode SHALL 支持 Orchestrator + Workers 的多 Agent 协作模式，并行处理跨文件/跨模块任务。

#### Scenario: 并行子Agent 执行
- **WHEN** 用户要求同时修改多个文件
- **THEN** Orchestrator 分配子Agent 并行工作，各子Agent 之间上下文隔离

### Requirement: LSP 深度集成
OpenCode SHALL 深度集成 LSP 协议，支持 rename 引用追踪、代码导航、诊断等操作。

#### Scenario: 符号重命名
- **WHEN** Agent 执行符号重命名
- **THEN** 通过 LSP workspace/willRenameFiles 确保所有下游引用完整更新

### Requirement: DAP 调试集成
OpenCode SHALL 集成调试适配器协议（DAP），支持断点管理、执行控制、变量检查。

#### Scenario: 设置断点并调试
- **WHEN** 用户要求 Agent 调试某函数
- **THEN** Agent 设置断点、启动调试会话、在断点处检查变量值

### Requirement: 长程任务持久化
OpenCode SHALL 支持长时间运行的任务持久化，在中断后可从断点恢复。

#### Scenario: 任务中断恢复
- **WHEN** 长时间运行的任务因网络/进程中断
- **THEN** 重新启动后可恢复任务进度，避免从头开始```

## openspec/changes/opencode-product-roadmap/specs/ecosystem-extensibility/spec.md

- Source: openspec/changes/opencode-product-roadmap/specs/ecosystem-extensibility/spec.md
- Lines: 1-21
- SHA256: 8365df5252d78f22df7bfb26ce7e86f618bd1e3582291958b386935eb5eaebf2

```md
## ADDED Requirements

### Requirement: 模型路由与降本
OpenCode SHALL 支持按任务类型自动路由到不同模型，实现成本与质量的平衡。

#### Scenario: 任务级模型路由
- **WHEN** Agent 处理简单任务（如代码补全）时
- **THEN** 自动路由到低成本模型（如本地模型或快速模型）

### Requirement: MCP 协议深化
OpenCode SHALL 增强 MCP 协议支持，包括 MCP 服务器发现、健康检查和自动重连。

#### Scenario: MCP 服务器自动发现
- **WHEN** 用户启动 OpenCode
- **THEN** 自动检测并加载已配置的 MCP 服务器

### Requirement: 插件市场
OpenCode SHALL 提供可浏览的插件/MCP 服务器市场，支持一键安装。

#### Scenario: 安装 MCP 服务器
- **WHEN** 用户从市场选择 MCP 服务器
- **THEN** 自动配置并激活该服务器```

## openspec/changes/opencode-product-roadmap/specs/enterprise-features/spec.md

- Source: openspec/changes/opencode-product-roadmap/specs/enterprise-features/spec.md
- Lines: 1-21
- SHA256: 6f3fdc154c0432812b1fdd02f575fb9a27d0e1b045dfca6daa16744a05539ed9

```md
## ADDED Requirements

### Requirement: 团队协作模式
OpenCode SHALL 支持多人协作的会话共享和任务分配，团队成员可加入同一工作会话。

#### Scenario: 会话共享
- **WHEN** 团队成员发起协作邀请
- **THEN** 其他成员可加入同一会话，看到实时代理输出

### Requirement: 审计日志
OpenCode SHALL 记录所有 Agent 操作的操作日志，包括文件修改、命令执行、API 调用。

#### Scenario: 操作审计
- **WHEN** 管理员查看审计日志
- **THEN** 显示每次操作的时间戳、操作者、操作类型、影响范围

### Requirement: SSO/企业认证
OpenCode SHALL 支持基于 SAML/OIDC 的企业单点登录。

#### Scenario: 企业 SSO 登录
- **WHEN** 企业用户使用 SSO 登录
- **THEN** 通过 SAML/OIDC 协议完成身份认证，并映射到对应角色权限```

## openspec/changes/opencode-product-roadmap/specs/moa-orchestration/spec.md

- Source: openspec/changes/opencode-product-roadmap/specs/moa-orchestration/spec.md
- Lines: 1-32
- SHA256: 0a755f07c0e3f640b1e2b576cc0da81eb580606c6689b1ac165b25f7ae85276e

```md
## ADDED Requirements

### Requirement: MOA 多模型协同
OpenCode SHALL 支持 Mixture of Agents（MOA）模式，多个模型协同处理同一任务，由聚合模型整合各模型的输出。MOA SHALL 默认关闭，需要用户显式启用。

#### Scenario: 高价值场景启用 MOA
- **WHEN** 用户面对复杂编码问题，显式启用 MOA 模式
- **THEN** 多模型并行生成候选方案，聚合模型整合最佳结果

### Requirement: MOA 默认预设
OpenCode SHALL 提供合理的 MOA 默认预设，参考成本与质量的平衡。

#### Scenario: 默认预设加载
- **WHEN** 用户首次启用 MOA
- **THEN** 使用默认预设：低成本开源模型作为参考、强模型作为聚合器

### Requirement: 严格成本控制
OpenCode SHALL 在 MOA 模式下提供多项成本控制机制，参考 Hermes Agent 实际使用中约 80x 成本倍率的教训。

#### Scenario: 成本预算上限
- **WHEN** MOA 模式单次调用将超过用户设定的成本预算上限
- **THEN** 触发预警提示，用户可选择降级到单模型模式或调整预算

#### Scenario: 透明成本展示
- **WHEN** 用户使用 MOA 模式
- **THEN** 实时显示本次 MOA 调用的预估成本和实际模型使用量

### Requirement: 参考模型容错
OpenCode SHALL 支持 MOA 模式下参考模型失败时不影响整体执行，继续使用已返回的参考输出。

#### Scenario: 部分参考模型失败
- **WHEN** 某参考模型因凭证问题或超时未返回结果
- **THEN** 聚合器使用已成功返回的参考输出继续工作，不阻断执行```

## openspec/changes/opencode-product-roadmap/specs/user-experience/spec.md

- Source: openspec/changes/opencode-product-roadmap/specs/user-experience/spec.md
- Lines: 1-18
- SHA256: a0baaaceb08b787dd5d9fd09c785a4bf8292808355e811e4ce57966095f93b32

```md
## ADDED Requirements

### Requirement: 持久记忆 MVP
OpenCode SHALL 提供基于 SQLite FTS5 的跨会话持久记忆能力，Agent 可在新会话中检索历史会话的关键决策和项目上下文。无需向量库。

#### Scenario: 跨会话检索
- **WHEN** 用户在新会话中询问之前讨论过的技术决策
- **THEN** Agent 自动通过 recall 检索历史会话中的相关内容

#### Scenario: 会话自动保留
- **WHEN** 会话结束时
- **THEN** 自动提取关键决策和上下文，存入记忆数据库

### Requirement: 长程任务持久化
OpenCode SHALL 支持长时间运行的任务持久化，进程重启后可查询和恢复待办任务状态。

#### Scenario: 进程重启后任务恢复
- **WHEN** 长时间运行的任务因进程重启中断
- **THEN** 启动后可查询中断前的任务列表，选择恢复或放弃```

