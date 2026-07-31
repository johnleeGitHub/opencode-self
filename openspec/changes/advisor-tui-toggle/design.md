## Design: Advisor TUI 开关

### 需求
在 `opencode --mini` 模式的 TUI 底部状态栏中，在上下文进度条（usage bar）前增加一个 Advisor 开关按钮，让用户能实时启用/禁用 Advisor 功能。切换状态持久化到全局配置 `agent.advisor.disable`。

### 设计

#### 位置
- 状态文本区 → Advisor 按钮 → 分隔 → 进度条 → 模型信息 → 快捷键

#### 样式
- 圆点指示灯 + `Advisor` 文字
- ON 状态：绿色指示灯 (#9ece6a or theme.success) + 绿色文字
- OFF 状态：灰色指示灯 (theme.muted) + 灰色文字
- 右侧 1px 分隔线与进度条区隔（`sectionSeparator` 或 border-right）
- hover 时背景微亮

#### 交互
- `onMouseUp` 点击切换 ON/OFF（复用现有 TUI 鼠标事件模式）
- 点击即时切换 UI 状态 + 写全局配置

#### 配置
- 读取：`agent.advisor.disable`（启动时 FooterState 初始化）
- 写入：点击后写 `agent.advisor.disable = true/false` 到全局配置
- 运行时检查：`advisor/agent.ts:analyze` 每次运行时读取 `agent.advisor.disable`，true 则跳过

#### 影响文件
- `packages/opencode/src/cli/cmd/run/types.ts` — FooterState 增加 advisorEnabled
- `packages/opencode/src/cli/cmd/run/footer.view.tsx` — 插入 advisor 开关按钮
- `packages/opencode/src/cli/cmd/run/footer.ts` — 状态管理 + 切换逻辑
- `packages/opencode/src/advisor/agent.ts` — 运行时检查 disable 配置

#### 非目标
- 不修改 Web 版 TUI（`packages/tui/src/`）
- 不改动 advisor 的核心分析逻辑
- 不添加新的命令或快捷键
- 不涉及 permission 系统