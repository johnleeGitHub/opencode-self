<p align="center">
  <a href="https://opencode.ai">
    <picture>
      <source srcset="packages/console/app/src/asset/logo-ornate-dark.svg" media="(prefers-color-scheme: dark)">
      <source srcset="packages/console/app/src/asset/logo-ornate-light.svg" media="(prefers-color-scheme: light)">
      <img src="packages/console/app/src/asset/logo-ornate-light.svg" alt="OpenCode logo">
    </picture>
  </a>
</p>
<p align="center">The open source AI coding agent.</p>
<p align="center">
  <a href="https://opencode.ai/discord"><img alt="Discord" src="https://img.shields.io/discord/1391832426048651334?style=flat-square&label=discord" /></a>
  <a href="https://www.npmjs.com/package/opencode-ai"><img alt="npm" src="https://img.shields.io/npm/v/opencode-ai?style=flat-square" /></a>
  <a href="https://github.com/anomalyco/opencode/actions/workflows/publish.yml"><img alt="Build status" src="https://img.shields.io/github/actions/workflow/status/anomalyco/opencode/publish.yml?style=flat-square&branch=dev" /></a>
</p>

<p align="center">
  <a href="README.md">English</a> |
  <a href="README.zh.md">简体中文</a> |
  <a href="README.zht.md">繁體中文</a> |
  <a href="README.ko.md">한국어</a> |
  <a href="README.de.md">Deutsch</a> |
  <a href="README.es.md">Español</a> |
  <a href="README.fr.md">Français</a> |
  <a href="README.it.md">Italiano</a> |
  <a href="README.da.md">Dansk</a> |
  <a href="README.ja.md">日本語</a> |
  <a href="README.pl.md">Polski</a> |
  <a href="README.ru.md">Русский</a> |
  <a href="README.bs.md">Bosanski</a> |
  <a href="README.ar.md">العربية</a> |
  <a href="README.no.md">Norsk</a> |
  <a href="README.br.md">Português (Brasil)</a> |
  <a href="README.th.md">ไทย</a> |
  <a href="README.tr.md">Türkçe</a> |
  <a href="README.uk.md">Українська</a> |
  <a href="README.bn.md">বাংলা</a> |
  <a href="README.gr.md">Ελληνικά</a> |
  <a href="README.vi.md">Tiếng Việt</a>
</p>

[![OpenCode Terminal UI](packages/web/src/assets/lander/screenshot.png)](https://opencode.ai)

---

### Installation

```bash
# YOLO
curl -fsSL https://opencode.ai/install | bash

# Package managers
npm i -g opencode-ai@latest        # or bun/pnpm/yarn
scoop install opencode             # Windows
choco install opencode             # Windows
brew install anomalyco/tap/opencode # macOS and Linux (recommended, always up to date)
brew install opencode              # macOS and Linux (official brew formula, updated less)
sudo pacman -S opencode            # Arch Linux (Stable)
paru -S opencode-bin               # Arch Linux (Latest from AUR)
mise use -g opencode               # Any OS
nix run nixpkgs#opencode           # or github:anomalyco/opencode for latest dev branch
```

> [!TIP]
> Remove versions older than 0.1.x before installing.

### Desktop App (BETA)

OpenCode is also available as a desktop application. Download directly from the [releases page](https://github.com/anomalyco/opencode/releases) or [opencode.ai/download](https://opencode.ai/download).

| Platform              | Download                           |
| --------------------- | ---------------------------------- |
| macOS (Apple Silicon) | `opencode-desktop-mac-arm64.dmg`   |
| macOS (Intel)         | `opencode-desktop-mac-x64.dmg`     |
| Windows               | `opencode-desktop-windows-x64.exe` |
| Linux                 | `.deb`, `.rpm`, or `.AppImage`     |

```bash
# macOS (Homebrew)
brew install --cask opencode-desktop
# Windows (Scoop)
scoop bucket add extras; scoop install extras/opencode-desktop
```

#### Installation Directory

The install script respects the following priority order for the installation path:

1. `$OPENCODE_INSTALL_DIR` - Custom installation directory
2. `$XDG_BIN_DIR` - XDG Base Directory Specification compliant path
3. `$HOME/bin` - Standard user binary directory (if it exists or can be created)
4. `$HOME/.opencode/bin` - Default fallback

```bash
# Examples
OPENCODE_INSTALL_DIR=/usr/local/bin curl -fsSL https://opencode.ai/install | bash
XDG_BIN_DIR=$HOME/.local/bin curl -fsSL https://opencode.ai/install | bash
```

### Agents

OpenCode includes two built-in agents you can switch between with the `Tab` key.

- **build** - Default, full-access agent for development work
- **plan** - Read-only agent for analysis and code exploration
  - Denies file edits by default
  - Asks permission before running bash commands
  - Ideal for exploring unfamiliar codebases or planning changes

Also included is a **general** subagent for complex searches and multistep tasks.
This is used internally and can be invoked using `@general` in messages.

Learn more about [agents](https://opencode.ai/docs/agents).

### Documentation

For more info on how to configure OpenCode, [**head over to our docs**](https://opencode.ai/docs).

### Contributing

If you're interested in contributing to OpenCode, please read our [contributing docs](./CONTRIBUTING.md) before submitting a pull request.

### Building on OpenCode

If you are working on a project that's related to OpenCode and is using "opencode" as part of its name, for example "opencode-dashboard" or "opencode-mobile", please add a note to your README to clarify that it is not built by the OpenCode team and is not affiliated with us in any way.

---

**Join our community** [Discord](https://discord.gg/opencode) | [X.com](https://x.com/opencode)

---

## Customizations (vs upstream `dev`)

This fork adds ~100 commits on top of upstream `dev`. Features are organized by functional category.

### 🎨 TUI 增强

| 功能 | 状态 | 说明 |
|------|------|------|
| **工具调用着色** | ✅ 完整可用 | Regex 分词着色，覆盖 Shell/WebFetch/Glob/Grep/Read/Edit/Write/GenericTool/Execute 及权限对话框，复用主题色 |
| **紧凑卡片模式** | ✅ 完整可用 | 大工具输出自动折叠，点击展开。覆盖 Shell/Edit/Write/ApplyPatch/TodoWrite/Question |
| **插件侧边栏** | ✅ 完整可用 | 替代 Agent 侧边栏面板，实时列出插件并支持启用/禁用开关，失败时 toast 反馈 |
| **上下文用量条** | ✅ 完整可用 | TUI 提示行显示模型 token 消耗进度条 |

### 🛠 工具 & 代码智能

| 功能 | 状态 | 说明 |
|------|------|------|
| **Hashline 编辑** | ✅ 默认启用 | 基于内容哈希的精确行编辑，防止编辑冲突 |
| **LSP 重命名** | ✅ 默认启用 | 跨文件符号重命名，自动更新所有引用 |
| **DAP 调试** | ✅ 默认启用 | 调试适配器协议支持，可设置断点/单步/变量查看 |
| **LSP 深度集成** | ✅ 完整可用 | 16 处引用，嵌入到编辑/读取/重命名等工具中 |
| **MOA 工具 (`/moa`)** | ✅ 完整可用 | 多模型并行提案 + 聚合输出。含配置 Schema、工具注册、命令模板。通过 `moa` 配置启用 |
| **GitHub 工具** | ✅ 默认启用 | `github-triage` 和 `github-pr-search` 自定义工具（默认关闭） |

### 🧠 Agent 能力增强

| 功能 | 状态 | 说明 |
|------|------|------|
| **GoalManager (`/goal`)** | ✅ 完整可用 | 目标状态机，支持 pause/resume/clear，集成到 Session 中 |
| **Advisor 系统 (`/advisor`)** | ✅ 完整可用 | 每轮会话注入 system prompt 后台分析，支持去重，含独立 SessionHealth 追踪 |
| **Session Fork** | ✅ 完整可用 | 会话分叉，有核心实现、HTTP API、CLI 支持 |
| **`pr <number>` 命令** | ✅ 完整可用 | 获取 PR 分支、导入关联会话、启动 opencode |
| **Collab** | ⚠️ 已注册未激活 | 注册到 AppLayer 但无业务调用 |
| **TTSR (`/ttsr`)** | ✅ 完整可用 | Test→Teach→Self→Review 四步工作流 |

### 💾 记忆系统

| 功能 | 状态 | 说明 |
|------|------|------|
| **Memory 生命周期** | ✅ 完整可用 | 含生命周期管理、工具绑定、配置层 |
| **Memory 搜索 API** | ✅ 完整可用 | 语义搜索、跨会话 recall |
| **Memory 工具** | ✅ 完整可用 | `memory_store`、`memory_search`、`memory_remove` 等工具 |
| **VectorStore** | ✅ 完整可用 | 向量存储集成，已注册到工具注册表 |
| **`/learn` 命令** | ✅ 完整可用 | 从会话中提取学习到 AGENTS.md |



### 🔧 构建 & 环境适配

| 功能 | 状态 | 说明 |
|------|------|------|
| **CSS 兼容性修复** | ✅ 已合并 | `packages/stats` 的 `button[data-slot]` → `[data-slot]` |
| **内部网络适配** | ✅ 已配置 | 代理配置、`MODELS_DEV_API_JSON` 离线模型配置 |
| **Linux 桌面通知** | ✅ 完整可用 | 任务完成时通过 `notify-send` 弹出桌面通知，支持中英文 |
| **中文推理提示注入** | ✅ 完整可用 | 系统级注入 `reasoning-language` 指令，确保中文思考输出 |
| **Session Health 追踪** | ✅ 完整可用 | 步数计数、工具失败检测、会话健康预警 |

### 📦 包结构

```
packages/
├── app/           # 主应用
├── cli/           # CLI 入口
├── client/        # HTTP API 客户端（含生成代码）
├── codemode/      # Code mode
├── core/          # 核心逻辑
├── desktop/       # 桌面应用
├── llm/           # LLM 适配层
├── opencode/      # 主包
├── plugin/        # 插件系统
├── protocol/      # 协议定义
├── schema/        # 数据 Schema
├── server/        # HTTP 服务器
├── tui/           # 终端 UI
├── ui/            # UI 组件库
├── web/           # Web 控制台
├── slack/         # Slack 集成
├── session-ui/    # 会话 UI
├── sdk-next/      # 下一代 SDK
├── function/      # Function calling
├── enterprise/    # 企业版功能
├── http-recorder/ # HTTP 录制
├── script/        # 构建脚本
├── storybook/     # Storybook
└── effect-*/      # Effect 生态集成
```

### 工具链

| 命令 | 用途 |
|------|------|
| `bun typecheck` | 类型检查（从各包目录运行） |
| `bun run generate` | 从 `packages/client` 重新生成协议代码 |
| `./packages/sdk/js/script/build.ts` | 重新生成 JS SDK |
