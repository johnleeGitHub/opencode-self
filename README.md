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

This fork adds ~50 commits on top of upstream `dev`. Below is a summary of all customizations, grouped by area.

### ✅ 1. TUI Tool Colorize — 工具调用着色

Regex-based token coloring for tool input summaries and output, reusing theme colors. **全部接通，可正常使用。**

- `packages/tui/src/util/colorize.tsx` — tokenize input (URL/cmd/flag/path/quote) and output (URL/path), render as JSX with theme colors
- Shell/WebFetch/Glob/Grep/Read/Edit/Write/GenericTool/Execute — 全部接入着色
- Permission dialog — 同步着色
- Tests: `colorize.test.ts`, `colorize-shell.test.ts`

### ✅ 2. TUI Compact Cards — 紧凑卡片模式

Auto-collapse large tool outputs, reducing vertical space. **全部接通，可正常使用。**

- `derive-expanded.ts` — auto-collapse completed blocks, user pin to expand
- Shell/Edit/Write/ApplyPatch/TodoWrite/Question — 默认折叠，点击展开
- Reduced padding/margin on BlockTool

### ✅ 3. TUI Plugin Sidebar — 插件侧边栏

Replaces Agent sidebar panel with a live Plugin list supporting toggle. **全部接通，可正常使用。**

- `sidebar/plugins.tsx` — list all plugins with enable/disable toggle
- `sidebar/agent.tsx` — show current agent name
- Error feedback via toast on toggle failure

### ✅ 4. Linux Desktop Notifications

Desktop popup via `notify-send` on task completion. **已接通，可正常使用。**

- Root session only (not subagents)
- "Task complete" or "任务完成" based on `$LANG`
- Silent skip if `notify-send` unavailable

### ✅ 5. Context Usage Bar

Progress bar showing model token consumption in TUI prompt. **已接通，可正常使用。**

### ⚠️ 6. Phase 1 — Core Feature Enhancements (部分可用)

| 功能 | 状态 | 详情 |
|------|------|------|
| **MCP auto-discovery** | ✅ 可用 | `mcp/discover.ts` 已集成到 `mcp/index.ts` |
| **MemOS Plugin** | ❌ 不可用 | `@memtensor/memos` npm 包不存在（仅类型声明），未在 opencode.json 中注册，`package.json` 未声明依赖。`adapter.ts` 的 `import { MemosClient } from "@memtensor/memos"` 运行时必定报 `MODULE_NOT_FOUND`。插件是个骨架，从未上线过。 |
| **`/goal` command** | ❌ 不可用 | 命令已注册为 prompt 模板，但 GoalManager 状态机在 `prompt.ts` 中被注释掉（`// GoalManager removed - feature deferred`），`llm.ts` 的 deps 缺少 `GoalManager.node`。无法跟踪 turn budget、goal status 或完成检测。本质上只有提示模板，没有后端状态管理。 |
| **Background job persistence** | ❌ 孤立代码 | `background-job-store.ts` 文件存在且实现完整，但未被任何业务代码引用，`job.ts` 未与之集成。 |
| **Vector store** | ❌ 孤立代码 | `vector-store.ts` 文件存在但未被任何模块 import 或使用。 |

### ✅ 7. Phase 2 — Tool & Integration Enhancements (大部分可用)

| 功能 | 状态 | 详情 |
|------|------|------|
| **Hashline edit** | ✅ 默认可用 | 已注册到 tool registry，无条件启用 |
| **LSP rename** | ✅ 默认可用 | 已注册到 tool registry，无条件启用 |
| **DAP debug** | ✅ 默认可用 | 已注册到 tool registry，无条件启用 |
| **LSP integration** | ✅ 完整可用 | 被 16 处引用，深度集成到编辑/读取/重命名等工具中 |
| **Advisor** | ✅ 已集成 | 每轮对话注入 system prompt 后台分析，可通过 `/advisor` 命令查询 |
| **Collab** | ⚠️ 已注册但未激活 | 注册到 AppLayer 但无任何业务代码调用它。无命令、无 UI、无自动触发逻辑。 |

### ⚠️ 8. Phase 3 — Advanced Features (部分可用)

| 功能 | 状态 | 详情 |
|------|------|------|
| **Session Fork** | ✅ 完整可用 | 有核心实现、HTTP API、CLI 支持 |
| **`pr <number>` 命令** | ✅ 可用 | fetch PR 分支、import 关联会话、启动 opencode |
| **MOA (`/moa`)** | ⚠️ 仅 prompt 模板 | 引导 LLM 分解任务并调用 `task` 工具并行执行。无底层多模型路由机制。 |
| **TTSR (`/ttsr`)** | ⚠️ 仅 prompt 模板 | 引导 LLM 按 Test→Teach→Self→Review 四步执行。无强制执行机制。 |
| **`/learn`** | ⚠️ 仅 prompt 模板 | 嵌入 sqlite3 查询和分析指令。未使用 vector-store 后端。 |
| **Auto PR** | ⚠️ 仅 GitHub Actions 集成 | 无独立 `/auto-pr` 命令，依赖 GitHub 工作流 `/oc` 注释触发。 |

### 9. Custom Skills & Commands

- `.opencode/skills/`: custom skills — `architect`, `openspec-*`, `cron`, `officecli`, `skill-creator`
- `.opencode/command/`: slash command registrations for 20+ skills (`/comet`, `/effect`, `/anysearch`, `/last30days`, `/stop-slop`, etc.)
- `.opencode/opencode.jsonc`: added `skills.paths` pointing to `~/.agents/skills`

### 10. OpenSpec Change Management

- `openspec/`: full OpenSpec spec-driven workflow directory
- Active changes: `tui-tool-colorize`, `tui-compact-cards`, `tui-plugin-sidebar`, `opencode-product-roadmap`
- Archived changes: `linux-task-notify`, `opencode-phase1/2/3-implement`
- Specs: `agent-capabilities`, `agent-goal`, `desktop-notify`, `ecosystem-extensibility`, `mcp-discovery`, `mem-persistent`, `moa-orchestration`, `task-persistence`, `tool-cards`, `user-experience`

### 11. Build & Environment

- `packages/stats` CSS fix (`button[data-slot]` → `[data-slot]`)
- `bun.lock` updated with `memos-opencode-plugin` workspace reference
- Build configs for internal network (proxy, `MODELS_DEV_API_JSON` for offline models.dev)
