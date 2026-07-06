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

1. **持久记忆** — 采用 **MemOS**（Apache 2.0, 10k stars, LoCoMo 92.34）直接集成，而非自建。参考 memos-local-plugin OpenClaw adapter 模式。
2. **编辑准确率** — omp Hashline 6.7%→68.3%，差距数量级
3. **`/goal` 自主完成任务** — Codex CLI 原版 / Claude Code / Hermes Agent 均已实现。核心机制：设置条件→Agent工作→轻量模型评估→循环直到完成。OpenCode 无。
4. **模型路由降本** — omp 6角色路由+fallback，Trae 多模型调度，OpenCode 只有手动切换
5. **长程任务持久化** — 所有竞品至少比 OpenCode 好，MiMo checkpoint 方案可参考
6. **LSP/DAP 深度** — omp 独家能力

## Goals / Non-Goals

**Goals:**
- 输出可执行的三阶段产品路线图
- 每项能力标注竞品对标（版本号+功能名）
- 路线图考虑技术可行性和资源估算

**Non-Goals:**
- 不包含具体代码实现
- 不涉及许可证变更
- 不涉及 GUI IDE 设计

## Decisions

1. **阶段划分**：
   - Phase 1（1-2月）：补齐记忆 + `/goal` 自主完成任务 + 长程任务持久化 + MCP 自动发现
   - Phase 2（3-4月）：模型路由降本 + Hashline 锚点编辑 + LSP/DAP 集成 + Advisor
   - Phase 3（5-6月）：MOA + TTSR + 记忆升级(向量) + 插件市场 + auto-PR

2. **记忆 MVP 方案**：采用 **MemOS**（Apache 2.0, 10k stars, arXiv 论文）作为记忆基础设施。参考 memos-local-plugin 的 OpenClaw adapter 模式，为 OpenCode 写 plugin adapter。核心能力（FTS5+向量+自进化+四层记忆）由 MemOS 提供，OpenCode 只需处理生命周期 hook（session.created → recall, session.compacted → retain）。不重复造轮子。

3. **MOA 定位调整**：成本 80x 现实 + Hermes 独占 → 优先级降为 Phase 3，作为可选增强模式。

4. **Hashline 定位**：omp 独家能力，编辑准确率提升 10x。Phase 2 核心差异化。无需引入 AST（LSP 深度集成已覆盖结构感知需求）。

5. **约分差路线**：不做所有竞品都有的（Diff/子Agent），专攻竞品没有或弱的（记忆/路由/Hashline/LSP-DAP/MCP自动发现）。

6. **MiMo Code 关系管理**：MiMo 是 OpenCode fork，OpenCode 的核心改进（模型路由、Hashline、MOA）是 MiMo 无法自动继承的，这是差异化关键。

## Risks / Trade-offs

- [记忆 MVP 复杂度] 采用 MemOS 后复杂度大幅降低，但需关注 MemOS 上游版本兼容性 → 固定依赖版本，写集成测试
- [Hashline 接入成本] 需要侵入修改 Edit 工具链 → Phase 2 投入
- [MOA 成本失控] 80x 是真实风险 → 默认关闭+预算上限+用户确认
- [MiMo 同源竞争] OpenCode 的改进可能在 1-2 月后被 MiMo 继承 → 优先做 MiMo 架构无法直接继承的能力（路由/路由/Hashline/Advisor）
- [Oh My Pi 迭代速度] 502 releases vs OpenCode 节奏 → Prioritize 而非 copy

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

## 竞品 Standout Features — 值得 OpenCode 学习的地方

### Oh My Pi (omp) v16.3.4
| 能力 | 为什么优秀 | 采用优先级 | 采用方式 |
|------|-----------|:---------:|---------|
| **Hashline 锚点编辑** | 6.7%→68.3% 编辑准确率，解决模型编辑代码的核心痛点 | 🔴高 | 现有 edit 工具增加 hashline 模式 |
| **Hindsight 持久记忆** | retain/recall/reflect 三工具 + mental-models 分类 | 🔴高 | 已确定集成 MemOS |
| **LSP 14ops + DAP 28ops** | 行业最深度的 IDE 集成，rename 连带更新所有引用 | 🔴高 | 从 diagnostics/rename 开始逐步接入 |
| **TTSR 流规则** | 0 token 成本的正则触发质量控制 | 🟡中 | 在现有 rule 基础上增加 condition 字段 |
| **Advisor 第二模型** | 独立 reviewer 监控每轮输出 | 🟡中 | 新增轻量模型调用监控主 agent |
| **角色路由 + Fallback** | 6 角色 + fallback chains 降本 | 🟡中 | 先实现 cheap/default/reasoning 三级 |

### Claude Code v2.1.198
| 能力 | 为什么优秀 | 采用优先级 | 采用方式 |
|------|-----------|:---------:|---------|
| **后台 Auto-PR 流水线** | 子Agent 完成后 auto-commit/push/open draft PR | 🔴高 | task 工具完成后增加 git hook |
| **Notification Hook** | agent_needs_input / agent_completed 可编程通知 | 🔴高 | 增加 hook 机制对接外部工具 |
| **/goal Maker-Verifier 分离** | 执行 Agent 和评估 Agent 分离，消除自评偏差 | 🔴高 | 已确认 Phase 1 P0 |
| **子Agent 部分输出保留** | 错误时保留已完成工作 | 🟡中 | 确保 task 工具返回 partial output |

### OpenAI Codex CLI v0.142.2
| 能力 | 为什么优秀 | 采用优先级 | 采用方式 |
|------|-----------|:---------:|---------|
| **Plugin Marketplace** | 有评分/推荐/即时安装的插件生态 | 🟡中 | 增加 marketplace 源配置 + 运行时推荐 |
| **Path-Based 子Agent 寻址** | /root/agent_a 式路径，Agent 间可通信 | 🟡中 | 高级功能，不改变默认用法 |
| **Docker Sandbox 隔离** | 子Agent 独立沙箱，不污染主环境 | 🟡中 | 可选 sandbox 模式，默认 disabled |

### Crush v0.80.0
| 能力 | 为什么优秀 | 采用优先级 | 采用方式 |
|------|-----------|:---------:|---------|
| **SKILL.md 开放标准** | 跨 agent 兼容的 skill 格式 | 🟡中 | 对齐 agentskills.io 标准 |
| **本地模型 context 自动检测** | 解决本地模型最大配置痛点 | 🔴高 | 对各引擎实现 enricher 自动获取元数据 |
| **工具调用 JSON 自愈** | 校验失败报告给模型自行修复 | 🟡中 | 格式化错误为 tool result 返回给模型 |

### Hermes Agent v0.18.0
| 能力 | 为什么优秀 | 采用优先级 | 采用方式 |
|------|-----------|:---------:|---------|
| **MOA 一等公民** | 唯一深度集成到 agent 工作流的 MOA 方案 | 🟡中 | Phase 3，作为可选 quality boost 模式 |
| **/goal + completion contracts** | Judge 模型独立评估 + 可中途追加子目标 | 🔴高 | 已确认 Phase 1 P0 |
| **三层持久记忆** | 程序性/情景性/语义性分离，互不重叠 | 🔴高 | 借助 MemOS 实现 |
| **/learn 自进化** | 使用中不断变好，演化过程可见可操控 | 🟡中 | 依赖记忆系统完成后实现 |

### MiMo Code V0.1.0（OpenCode Fork）
| 能力 | 为什么优秀 | 采用优先级 | 采用方式 |
|------|-----------|:---------:|---------|
| **独立 checkpoint-writer 子Agent** | 不占用主 Agent token 的专职记忆管理 | 🔴高 | 新增背景 checkpoint 子 Agent |
| **4 层记忆 SQLite FTS5** | 验证了纯 SQLite 方案可行（SWE-bench 82%） | 🔴高 | 已确定集成 MemOS |
| **Compose 模式** | design→plan→code→test→review 全链路 | 🟡中 | 利用现有 task 工具编排 |
| **Max Mode 5 路并行** | 并行候选+judge 选择，复杂任务更优 | 🟢低 | 实验性 feature，默认关闭 |

### Trae CLI v3.6.65
| 能力 | 为什么优秀 | 采用优先级 | 采用方式 |
|------|-----------|:---------:|---------|
| **斜杠命令 + Shell 插值** | 可复用提示词模板，减少重复输入 | 🔴高 | .opencode/commands/ 目录支持 |
| **AGENTS.md 层级记忆** | 跨会话项目记忆，层级加载 | 🔴高 | 已确定集成 MemOS |
| **Skill 自动触发** | 按 query 语义匹配自动加载 | 🟡中 | 技能加载加 description 语义匹配 |
| **多模型调度 Auto 模式** | 根据任务复杂度自动选模型 | 🟡中 | 实现 Model Router 层 |

### ZCode v3.2.3
| 能力 | 为什么优秀 | 采用优先级 | 采用方式 |
|------|-----------|:---------:|---------|
| **时光机 Time Machine** | AI 原生语义版本控制，唯一竞品 | 🔴高 | 会话级别自动快照 + AI 摘要 |
| **会话分支** | 从任意点 fork 探索多条路径 | 🟡中 | 在 Timeline 增加分支操作 |
| **Zread 知识库** | 自动生成结构化项目文档 | 🟡中 | opencode project docs 命令 |

### Kimi Work Beta
| 能力 | 为什么优秀 | 采用优先级 | 采用方式 |
|------|-----------|:---------:|---------|
| **WebBridge 浏览器操控** | 复用用户真实浏览器，含登录态 | 🔴高 | 浏览器扩展 + CDP 协议 |
| **300 子Agent 并行** | 大规模并行编排能力上限 | 🟡中 | 持久化任务队列 + 并行度控制 |

### Qoder CN CLI v1.4.2
| 能力 | 为什么优秀 | 采用优先级 | 采用方式 |
|------|-----------|:---------:|---------|
| **Quest 2.0 任务规划拆解** | 复杂任务自动分解→执行→验证 | 🔴高 | 核心 loop 增加 Plan→Execute→Verify |
| **专家团路由** | 领域专家 Agent 自动路由 | 🟡中 | 定义专家 Agent 模板 + 自动路由 |

### WorkBuddy GA
| 能力 | 为什么优秀 | 采用优先级 | 采用方式 |
|------|-----------|:---------:|---------|
| **Sandbox Skill + 审计日志** | 企业级安全准入前提 | 🟡中 | 可选 sandbox 模式 + JSONL 审计 |
| **100+ 领域专家模板** | 开箱即用的垂直场景能力 | 🟢低 | 内置 10-20 高质量的专家模板 |

## 综合优先级排序

按 Phase 分配：

**Phase 1（1-2月）**：
- 🔴 持久记忆 → 集成 MemOS（决定采用）
- 🔴 /goal 自主完成任务 → 对标 Codex/CC/Hermes（决定采用）
- 🔴 **工具调用卡片 + 编辑预览** → 借鉴 Crush/omp
- 🔴 斜杠命令 + Shell 插值 → 借鉴 Trae
- 🔴 WebBridge 浏览器操控 → 借鉴 Kimi Work
- 🟡 长程任务持久化
- 🟡 MCP 自动发现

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

**Phase 2（3-4月）**：
- 🔴 Hashline 锚点编辑 → 借鉴 omp
- 🔴 **Agent 看板 + 后台任务面板** → 借鉴 Claude Code / Hermes
- 🔴 时光机 Time Machine → 借鉴 ZCode
- 🔴 Quest 2.0 任务规划拆解 → 借鉴 Qoder
- 🔴 模型路由降本 → 借鉴 omp/Trae
- 🔴 LSP/DAP 深度 → 借鉴 omp
- 🔴 **记忆管理面板** → 与 MemOS 集成
- 🟡 Plugin Marketplace → 借鉴 Codex
- 🟡 Advisor 第二模型 → 借鉴 omp
- 🟡 TTSR 流规则 → 借鉴 omp
- 🟡 SKILL.md 开放标准 → 借鉴 Crush
- 🟡 本地模型 context 自动检测 → 借鉴 Crush
- 🟡 **Collab 会话共享增强** → 借鉴 omp
- 🟡 **紧凑模式 + 桌面通知 + 鼠标交互** → 借鉴 Crush

**Phase 2 成功指标：**

| 功能 | 关键指标 | 目标值 | 测量方式 |
|------|---------|:-----:|---------|
| 模型路由降本 | 每会话 token 成本降幅 | ≥30% | 内部统计 |
| Hashline 锚点编辑 | 首次编辑准确率 | ≥50%（从 6.7%） | A/B 测试 |
| LSP 深度集成 | Rename 引用更新成功率 | 100% | 集成测试 |
| DAP 调试集成 | 调试会话启动成功率 | ≥95% | 集成测试 |
| Agent 看板 | 用户查看面板率/天 | ≥1 | 埋点 |
| 记忆管理面板 | 用户操作记忆条目数/周 | ≥3 | 内部统计 |
| Advisor 第二模型 | 建议采纳率 | ≥40% | 内部统计 |
| Collab 会话共享 | 共享会话创建数/周 | ≥2 | 内部统计 |

**Phase 3（5-6月）**：
- 🟡 MOA 多模型协同 → 借鉴 Hermes
- 🟡 插件市场 → 借鉴 Codex
- 🟡 后台 Auto-PR → 借鉴 Claude Code
- 🟡 Notification Hook → 借鉴 Claude Code
- 🟡 会话分支可视化 → 借鉴 ZCode
- 🟡 自进化 /learn → 借鉴 Hermes
- 🟢 Sandbox Skill + 审计 → 借鉴 WorkBuddy
- 🟢 多客户端共享 → 借鉴 Crush

**Phase 3 成功指标：**

| 功能 | 关键指标 | 目标值 | 测量方式 |
|------|---------|:-----:|---------|
| MOA 多模型协同 | 代码正确率对比单模型提升 | ≥15% | A/B 测试 |
| TTSR 流规则 | 规则触发误报率 | ≤5% | 内部统计 |
| 插件市场 | 上架 MCP 服务器数 | ≥20 | 手动静检 |
| 背景 auto-PR | PR 接受率 | ≥70% | 内部统计 |
| 记忆升级（向量） | 语义检索准确率 | ≥90% | 集成测试 |
| 会话分支 | 分支创建率/会话 | ≥0.5 | 内部统计 |

## TUI 界面对比分析

### OpenCode 当前 TUI（packages/tui/）
OpenCode 的 TUI 基于 React-like 组件架构，拥有完整的界面体系。当前包含：

**已有组件**：
- 会话视图（session/index.tsx, 85K）— 核心会话展示
- 命令面板（command-palette.tsx）
- 对话框体系：20+ dialog（代理/模型/提供商/主题/技能/工作区/文件变更/调试/MCP 等）
- 侧边栏（sidebar.tsx）
- 底部状态栏（footer.tsx, subagent-footer.tsx）
- 权限提示（permission.tsx）、问题确认（question.tsx）
- 主题系统（theme/）、提示系统（toast.tsx）
- 时间线（dialog-timeline.tsx）、分支（dialog-fork-from-timeline.tsx）
- 快捷键系统（keymap.tsx），`ctrl+x` 为前导键
- 文件引用（@ + 模糊搜索）、Bash 命令（! 前缀）
- 斜杠命令：/help /compact /details /editor /exit /export /models /new /sessions /themes /thinking /undo /redo /connect /init /share /unshare

### 竞品 TUI 对比

| 对比维度 | OpenCode（当前） | Crush（Bubble Tea） | Oh My Pi (omp) | 差异分析 |
|---------|:--------------:|:-----------------:|:------------:|---------|
| **TUI 框架** | React-like（Ink/React） | Bubble Tea v2（Go） | 自研（Bun+TS） | 各有所长 |
| **对话框系统** | ✅ 20+ 对话框，功能健全 | ✅ 多级 dialog Overlay 栈 | ✅ 工具卡片+选项选择器 | 三方都不错 |
| **命令面板** | ✅ command-palette | ✅ Commands dialog | ✅ slash commands | 基本持平 |
| **会话管理** | ✅ sessions 列表+切换 | ✅ Sessions dialog（重命名/删除） | ✅ /resume | 基本持平 |
| **主题切换** | ✅ /themes 命令 | ✅ Lip Gloss 风格系统 | 有限 | OpenCode 更好 |
| **模型选择器** | ✅ dialog-model | ✅ Model picker dialog | ✅ --model 参数 | 基本持平 |
| **Diff 视图** | ✅ split/unified Diff | ✅ Diff view | ✅ Diff 展示 | 基本持平 |
| **子Agent 状态栏** | ✅ subagent-footer | 通过对话显示 | ✅ 子Agent 面板 | 基本持平 |
| **思考过程展示** | ✅ /thinking 切换 | ✅ "thinking" 块渲染 | ✅ Thinking 流 | 基本持平 |
| **权限提示** | ✅ permission.tsx | ✅ [a]llow [d]eny [v]iew | 有限 | Crush 更细粒度 |
| **文件引用** | ✅ @ 模糊搜索 | ✅ @ 自动补全 | ✅ @ 引用 | 基本持平 |
| **Bash 命令** | ✅ ! 前缀 | 工具调用 | 内置 eval | OpenCode 更方便 |
| **快捷键** | ✅ ctrl+x 前导键 | ✅ 完整键盘绑定 | ✅ 快捷键 | 基本持平 |

### 竞品 TUI 独有功能 — OpenCode 缺失

| 功能 | 竞品 | 描述 | 采用优先级 | 采用方式 |
|------|------|------|:---------:|---------|
| **工作区多客户端共享** | Crush | crush serve 允许多 TUI 客户端共享同一会话、权限队列、LSP/MCP 状态 | 🟢低 | 服务端模式，长线架构目标 |
| **模型切换保留上下文** | Crush | 切换 LLM 提供商时 session context 不丢失 | 🟡中 | 验证当前 OpenCode 是否支持 |
| **桌面通知** | Crush | 工具调用需要权限或 Agent 完成时发桌面通知 | 🟡中 | 增加桌面通知 hook |
| **紧凑模式** | Crush | 终端 <120 列时自动切换紧凑布局，<30 行时进一步压缩 | 🟡中 | 响应式布局，窄终端优化 |
| **鼠标交互** | Crush | 鼠标点击选择、滚动，非纯键盘 | 🟡中 | 增加鼠标事件处理 |
| **粘贴自动转附件** | Crush | >10 行或 >1000 列自动转为文件附件 | 🟡中 | 当前 OpenCode 有粘贴处理，可优化阈值 |
| **工具调用实时预览** | Crush | 执行前显示将要修改的代码预览 | 🔴高 | 在编辑前显示 staged diff |
| **工具调用卡片** | omp | 结构化工具卡片，区别于普通文本消息 | 🔴高 | 工具调用结果用卡片渲染 |
| **编辑 Hashline 预览** | omp | 编辑前基于 hash 的锚点预览 | 🔴高 | 与 Hashline 锚点编辑一并实现 |
| **Collab 会话共享** | omp | /collab 生成链接+QR，他人可 join 或浏览器查看 | 🟡中 | 会话共享增加 QR 码和浏览器查看模式 |
| **Advisor 面板** | omp | 第二模型的 aside/concern/blocker 独立显示 | 🟡中 | 与 Advisor 功能一并实现 |
| **Agent 看板视图** | Claude Code | `claude agents` 统一管理所有后台会话 | 🔴高 | 增加后台任务管理面板 |
| **背景任务监控** | Hermes / CC | 后台 Agent 的状态、进度、成本实时显示 | 🔴高 | 增加后台作业状态面板 |
| **时间线/分支可视化** | ZCode | 可视化会话分支和时间线图谱 | 🟡中 | 已有 dialog-timeline，可增强可视化 |
| **任务分组/项目管理** | ZCode | 拖拽式任务分组，跨区迁移 | 🟢低 | 任务管理增强，低优先级 |
| **记忆查看面板** | MemOS / omp | 查看存储的记忆、编辑、删除 | 🔴高 | 与 MemOS 集成，提供记忆管理 UI |

### 关键缺陷总结

OpenCode 的 TUI 功能覆盖面已相当完整（20+ 对话框、主题、快捷键、文件引用等），但在以下方面有明显差距：

**高优先级（直接影响用户体验）**：
1. **工具调用实时预览/卡片**（Crush 的 staged diff + omp 的工具卡片）— 当前工具调用结果以文本展示，缺乏结构化
2. **Agent 看板/后台任务面板**（Claude Code agents + Hermes 背景监控）— 后台 task 无统一管理视图
3. **记忆管理面板**（MemOS Viewer）— 记忆查看/编辑/删除的 UI 入口
4. **Collab 会话共享增强**（omp /collab + QR）— 当前 share 功能较基础

**中优先级**：
5. 紧凑模式/响应式布局
6. 桌面通知
7. 鼠标交互
8. 会话分支可视化

**低优先级**：
9. 多客户端共享
10. 任务分组管理