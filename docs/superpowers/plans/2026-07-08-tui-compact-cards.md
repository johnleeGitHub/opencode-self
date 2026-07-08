---
change: tui-compact-cards
design-doc: docs/superpowers/specs/2026-07-08-tui-compact-cards-design.md
base-ref: 60c194b832c9de387843b41af42b3f11c5aab3d2
---

# TUI 工具卡片压缩 实现计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 让 TUI 大卡片（Edit/Write/Shell/ApplyPatch/TodoWrite/Question）默认紧凑折叠、点击展开，并压缩 `BlockTool` 骨架留白，使一屏可见更多对话内容。

**Architecture:** 采用方案 A（override ?? default 派生模式）。`BlockTool` 内部新增 `override: Signal<boolean|null>`，`expanded = deriveExpanded(override, part.state.status)`：运行中默认展开、完成后默认折叠；整卡点击写 `setOverride(!expanded())`；`createEffect(on(status, {defer:true}))` 在状态变为 `"completed"` 时把 override 重置为 null 实现自动折叠。`children` 改为 `render: (expanded: boolean) => JSX` 函数 prop，各工具提供折叠态（3 行预览，复用 `collapseToolOutput`）与展开态（完整内容）。`deriveExpanded` 与自动折叠 effect 抽到 `src/util/derive-expanded.ts` 便于单元测试。

**Tech Stack:** SolidJS（solid-js 已在 `index.tsx` 导入 `createEffect`/`createMemo`/`createSignal`/`on`）、opentui/solid、bun:test、TypeScript。

## Global Constraints

- 测试与类型检查不得从仓库根目录运行：测试在 `packages/tui` 跑 `bun test`，类型检查在 `packages/tui` 跑 `bun typecheck`。
- 冒烟通过仓库根 `bun dev`（实际执行 `bun run --cwd packages/opencode --conditions=browser src/index.ts`）。
- 不改 `InlineTool`、不改 `showDetails`（`index.tsx:258`/`shouldHide` `index.tsx:1717-1718`）的全显/全隐语义、不改 `GenericTool` 的 `showGenericToolOutput` 开关（`index.tsx:263`/`1817`）、不改着色（`tui-tool-colorize` 负责）。
- `GenericTool`（`index.tsx:1802-1838`）本身不迁移：它继续用 `BlockTool` 的旧 `children` + `onClick` 路径。因此 `BlockTool` 必须同时支持旧 `children`（GenericTool）与新 `render`（6 个工具）。
- `collapseToolOutput(output, maxLines, maxChars)` 是 3 参函数（`packages/tui/src/util/collapse-tool-output.ts`），返回 `{ output, overflow }`。折叠预览统一用 `maxLines=3`，`maxChars = 3 * Math.max(20, ctx.width - 6)`（沿用 `index.tsx:2058/1808/2360` 现有模式）。
- solid-js 在 bun 测试中解析为 **server 构建**，裸 `createEffect` 是 no-op；effect 单测必须经 `@opentui/solid` 的 `testRender` + `await app.renderOnce()` 触发刷新（已验证可用）。
- 分支名：`tui-compact-cards`（≤3 词，连字符分隔，无前缀）。
- Commit 消息走 conventional commits，scope 用 `tui`，例如 `feat(tui): add deriveExpanded helper`。

## File Structure

- **Create** `packages/tui/src/util/derive-expanded.ts` — 纯函数 `deriveExpanded` + effect 辅助 `createAutoCollapseEffect`。单一职责：折叠状态派生与自动折叠副作用。
- **Create** `packages/tui/test/util/derive-expanded.test.tsx` — `deriveExpanded` 纯函数测试 + `createAutoCollapseEffect` effect 测试（经 `testRender`）。
- **Modify** `packages/tui/src/routes/session/index.tsx` — `BlockTool`（1998-2048）骨架压缩 + render prop 模型；迁移 `Shell`(2050)、`Write`(2109)、`Edit`(2399)、`ApplyPatch`(2452)、`TodoWrite`(2528)、`Question`(2554)。`GenericTool`(1802) 不动。

---

### Task 1: 抽取并测试 `deriveExpanded` + `createAutoCollapseEffect`

**Files:**
- Create: `packages/tui/src/util/derive-expanded.ts`
- Create: `packages/tui/test/util/derive-expanded.test.tsx`

**Interfaces:**
- Produces: `deriveExpanded(override: boolean | null, status: string): boolean`；`createAutoCollapseEffect(status: () => string, setOverride: (value: boolean | null) => void): void`（内部 `createEffect(on(status, ..., { defer: true }))`）。Task 3 的 `BlockTool` 依赖这两个签名。

- [x] **Step 1: 写失败测试（deriveExpanded 四例 + effect 两例）**

Create `packages/tui/test/util/derive-expanded.test.tsx`:

```tsx
import { describe, expect, test } from "bun:test"
import { createSignal } from "solid-js"
import { testRender } from "@opentui/solid"
import { createAutoCollapseEffect, deriveExpanded } from "../../src/util/derive-expanded"

describe("deriveExpanded", () => {
  test("running with no override → expanded", () => {
    expect(deriveExpanded(null, "running")).toBe(true)
  })
  test("completed with no override → collapsed", () => {
    expect(deriveExpanded(null, "completed")).toBe(false)
  })
  test("completed with override=true → expanded (user pinned)", () => {
    expect(deriveExpanded(true, "completed")).toBe(true)
  })
  test("running with override=false → collapsed (user pinned)", () => {
    expect(deriveExpanded(false, "running")).toBe(false)
  })
})

describe("createAutoCollapseEffect", () => {
  test("resets override to null when status becomes completed", async () => {
    const [status, setStatus] = createSignal("running")
    const [override, setOverride] = createSignal<boolean | null>(null)
    const app = await testRender(
      () => {
        createAutoCollapseEffect(status, setOverride)
        return <text>{status()}</text>
      },
      { width: 20, height: 3 },
    )
    try {
      await app.renderOnce()
      setOverride(true)
      expect(deriveExpanded(override(), status())).toBe(true)
      setStatus("completed")
      await app.renderOnce()
      expect(override()).toBe(null)
      expect(deriveExpanded(override(), status())).toBe(false)
    } finally {
      app.renderer.destroy()
    }
  })

  test("does not reset override when status changes to non-completed", async () => {
    const [status, setStatus] = createSignal("running")
    const [override, setOverride] = createSignal<boolean | null>(null)
    const app = await testRender(
      () => {
        createAutoCollapseEffect(status, setOverride)
        return <text>{status()}</text>
      },
      { width: 20, height: 3 },
    )
    try {
      await app.renderOnce()
      setOverride(false)
      setStatus("error")
      await app.renderOnce()
      expect(override()).toBe(false)
    } finally {
      app.renderer.destroy()
    }
  })
})
```

- [x] **Step 2: 运行测试确认失败**

Run (from `packages/tui`):
```bash
cd packages/tui && bun test test/util/derive-expanded.test.tsx --timeout 30000
```
Expected: FAIL（`Cannot find module '../../src/util/derive-expanded'`）。

- [x] **Step 3: 写最小实现**

Create `packages/tui/src/util/derive-expanded.ts`:

```ts
import { createEffect, on } from "solid-js"

export function deriveExpanded(override: boolean | null, status: string): boolean {
  return override ?? (status !== "completed")
}

export function createAutoCollapseEffect(status: () => string, setOverride: (value: boolean | null) => void): void {
  createEffect(
    on(
      status,
      (current) => {
        if (current === "completed") setOverride(null)
      },
      { defer: true },
    ),
  )
}
```

说明：`on(status, ..., { defer: true })` 只在 `status` 实际变化时触发，且跳过初始挂载执行。这样手动展开一张已完成卡片（`setOverride(true)`）不会被 effect 立即打回——effect 仅监听 `status`，不监听 `override`。

- [x] **Step 4: 运行测试确认通过**

Run:
```bash
cd packages/tui && bun test test/util/derive-expanded.test.tsx --timeout 30000
```
Expected: PASS（6 tests）。若 effect 用例失败说明刷新未触发，确认 `await app.renderOnce()` 在 `setStatus(...)` 之后被调用。

- [x] **Step 5: 类型检查**

Run:
```bash
cd packages/tui && bun typecheck
```
Expected: 无新增错误。

- [x] **Step 6: Commit**

```bash
git add packages/tui/src/util/derive-expanded.ts packages/tui/test/util/derive-expanded.test.tsx
git commit -m "feat(tui): add deriveExpanded helper with tests"
```

---

### Task 2: 压缩 `BlockTool` 骨架留白

**Files:**
- Modify: `packages/tui/src/routes/session/index.tsx`（`BlockTool` 2010-2046 的 `<box>` 属性与 2033 标题 `paddingLeft`）

**Interfaces:**
- Consumes: 无。
- Produces: `BlockTool` 骨架 `marginTop/paddingTop/paddingBottom/gap` 改为 0，标题 `paddingLeft` 改为 1。不影响任何调用方签名。

- [x] **Step 1: 修改 `BlockTool` 的 `<box>` 属性**

在 `packages/tui/src/routes/session/index.tsx` 找到 `BlockTool` 的 `<box ...>`（约 2010-2017 行），把四个留白属性改为 0。保留 `paddingLeft={2}`、`border={["left"]}`。

Before（约 2012-2017）:
```tsx
      border={["left"]}
      paddingTop={1}
      paddingBottom={1}
      paddingLeft={2}
      marginTop={1}
      gap={1}
```

After:
```tsx
      border={["left"]}
      paddingTop={0}
      paddingBottom={0}
      paddingLeft={2}
      marginTop={0}
      gap={0}
```

- [x] **Step 2: 修改标题行 `paddingLeft` 3→1**

在 `BlockTool` 的标题 fallback 分支（约 2033 行）：

Before:
```tsx
              <text paddingLeft={3} fg={theme.textMuted}>
                {title()}
              </text>
```

After:
```tsx
              <text paddingLeft={1} fg={theme.textMuted}>
                {title()}
              </text>
```

注意：`Spinner` 分支（约 2038 行 `Spinner color={theme.textMuted}`）不动。

- [x] **Step 3: 类型检查**

Run:
```bash
cd packages/tui && bun typecheck
```
Expected: 无新增错误。

- [x] **Step 4: 冒烟验证骨架**

Run:
```bash
bun dev
```
在 TUI 中触发一次 `Edit` 工具调用（让模型编辑某个文件）。目视确认：卡片上下留白与子元素间隙消失、左竖线与 `paddingLeft=2` 保留、标题行紧贴左竖线、布局未破。`GenericTool`/`Shell`/`Write` 等所有 `BlockTool` 调用方骨架同步收紧（符合预期）。

- [x] **Step 5: Commit**

```bash
git add packages/tui/src/routes/session/index.tsx
git commit -m "refactor(tui): compress blocktool skeleton padding"
```

---

### Task 3: 为 `BlockTool` 增加 `render` prop + 折叠模型（保留 `children` 给 GenericTool）

**Files:**
- Modify: `packages/tui/src/routes/session/index.tsx`（`BlockTool` 1998-2048；导入 `deriveExpanded`/`createAutoCollapseEffect`）

**Interfaces:**
- Consumes: Task 1 的 `deriveExpanded`、`createAutoCollapseEffect`。
- Produces: `BlockTool` 新增可选 `render?: (expanded: boolean) => JSX.Element`。提供 `render` 时走新折叠模型（override/expanded/自动折叠/整卡点击 toggle）；未提供时走旧 `children` + `onClick`（GenericTool 路径不变）。Task 4-7 的各工具依赖此 `render` API。

- [x] **Step 1: 在 `index.tsx` 顶部导入新工具函数**

在 `index.tsx` 的工具导入区（约 41-42 行 `Locale`、`webSearchProviderLabel` 附近）加一行：

```tsx
import { deriveExpanded, createAutoCollapseEffect } from "../../util/derive-expanded"
```

- [x] **Step 2: 重写 `BlockTool` 增加 render prop 与折叠模型**

替换 `BlockTool` 函数体（1998-2048）为：

```tsx
function BlockTool(props: {
  title?: string
  children?: JSX.Element
  render?: (expanded: boolean) => JSX.Element
  onClick?: () => void
  part?: ToolPart
  spinner?: boolean
}) {
  const { theme } = useTheme()
  const renderer = useRenderer()
  const [hover, setHover] = createSignal(false)
  const error = createMemo(() => (props.part?.state.status === "error" ? props.part.state.error : undefined))

  const [override, setOverride] = createSignal<boolean | null>(null)
  const expanded = createMemo(() => deriveExpanded(override(), props.part?.state.status ?? ""))
  createAutoCollapseEffect(() => props.part?.state.status ?? "", setOverride)

  const handleClick = props.render ? () => setOverride(!expanded()) : props.onClick

  return (
    <box
      ref={(el: BoxRenderable) => alwaysSeparate.add(el)}
      border={["left"]}
      paddingTop={0}
      paddingBottom={0}
      paddingLeft={2}
      marginTop={0}
      gap={0}
      backgroundColor={hover() ? theme.backgroundMenu : theme.backgroundPanel}
      customBorderChars={SplitBorder.customBorderChars}
      borderColor={theme.background}
      onMouseOver={() => handleClick && setHover(true)}
      onMouseOut={() => setHover(false)}
      onMouseUp={() => {
        if (renderer.getSelection()?.getSelectedText()) return
        handleClick?.()
      }}
    >
      <Show when={props.title}>
        {(title) => (
          <Show
            when={props.spinner}
            fallback={
              <text paddingLeft={1} fg={theme.textMuted}>
                {title()}
              </text>
            }
          >
            <Spinner color={theme.textMuted}>{title().replace(/^# /, "")}</Spinner>
          </Show>
        )}
      </Show>
      {props.render ? props.render(expanded()) : props.children}
      <Show when={error()}>
        <text fg={theme.error}>{error()}</text>
      </Show>
    </box>
  )
}
```

要点：
- `children` 改为可选；`render` 新增可选。两者互斥：有 `render` 走折叠模型，无则用 `children`（GenericTool 不受影响）。
- `handleClick`：折叠卡片始终可点（`setOverride(!expanded())`）；旧路径用外部 `onClick`。
- `onMouseOver` 条件改为 `handleClick &&`，折叠卡片始终可悬停高亮。
- `props.render ? props.render(expanded()) : props.children`：`expanded()` 在 JSX 动态表达式内被读取并被追踪，toggle 时重新调用 `render`。

- [x] **Step 3: 类型检查**

Run:
```bash
cd packages/tui && bun typecheck
```
Expected: 无新增错误。`GenericTool`（用 `children`+`onClick`）与各未迁移工具（用 `children`）仍编译通过。

- [x] **Step 4: 冒烟确认无回归**

Run:
```bash
bun dev
```
触发任意工具（如 `Read`→`InlineTool`、`Edit`→`BlockTool` 仍用 `children`）。确认：现有 `BlockTool`（Edit/Write/ApplyPatch/TodoWrite/Question 仍用 `children`）渲染正常、点击行为不变、`GenericTool` 折叠展开不变。

- [x] **Step 5: Commit**

```bash
git add packages/tui/src/routes/session/index.tsx
git commit -m "feat(tui): add render prop collapse model to blocktool"
```

---

### Task 4: 迁移 `Shell` 到 `render` prop

**Files:**
- Modify: `packages/tui/src/routes/session/index.tsx`（`Shell` 2050-2107）

**Interfaces:**
- Consumes: Task 3 的 `BlockTool` `render` API。
- Produces: `Shell` 折叠态用 `collapseToolOutput(output, 3, maxChars)` 截 3 行 + "…"，展开态全输出；移除 Shell 自有 `expanded`/`setExpanded`/`maxLines=10`/`limited`/外部 `onClick`。

- [x] **Step 1: 重写 `Shell` 使用 render prop**

替换 `Shell`（2050-2107）为：

```tsx
function Shell(props: ToolProps) {
  const { theme } = useTheme()
  const ctx = use()
  const pathFormatter = usePathFormatter()
  const isRunning = createMemo(() => props.part.state.status === "running")
  const output = createMemo(() => stripAnsi(stringValue(props.metadata.output)?.trim() ?? ""))
  const maxLines = 3
  const maxChars = createMemo(() => maxLines * Math.max(20, ctx.width - 6))
  const collapsed = createMemo(() => collapseToolOutput(output(), maxLines, maxChars()))

  const workdirDisplay = createMemo(() => {
    const workdir = stringValue(props.input.workdir)
    if (!workdir || workdir === ".") return undefined
    const formatted = pathFormatter.format(workdir)
    if (formatted === ".") return undefined
    return formatted
  })

  const title = createMemo(() => {
    const wd = workdirDisplay()
    if (!wd) return
    return `# Running in ${wd}`
  })

  return (
    <Switch>
      <Match when={stringValue(props.metadata.output) !== undefined}>
        <BlockTool
          title={title()}
          part={props.part}
          render={(expanded) => {
            const body = expanded || !collapsed().overflow ? output() : collapsed().output
            return (
              <box gap={1}>
                <Show when={isRunning()} fallback={<text fg={theme.text}>$ {stringValue(props.input.command)}</text>}>
                  <Spinner color={theme.text}>{stringValue(props.input.command)}</Spinner>
                </Show>
                <Show when={output()}>
                  <text fg={theme.text}>{body}</text>
                </Show>
                <Show when={collapsed().overflow}>
                  <text fg={theme.textMuted}>{expanded ? "Click to collapse" : "Click to expand"}</text>
                </Show>
              </box>
            )
          }}
        />
      </Match>
      <Match when={true}>
        <InlineTool icon="$" pending="Writing command..." complete={stringValue(props.input.command)} part={props.part}>
          {stringValue(props.input.command)}
        </InlineTool>
      </Match>
    </Switch>
  )
}
```

变更要点：`maxLines` 10→3；删除本地 `expanded`/`setExpanded`/`limited` memo 与 `onClick={collapsed().overflow ? ...}`；改为 `render={(expanded) => ...}`，内部根据 `expanded` 与 `collapsed().overflow` 选 `output()` 或 `collapsed().output`；"Click to expand/collapse" 提示仅在 `collapsed().overflow` 时显示（与原 2094-2096 行为一致）。

- [x] **Step 2: 类型检查**

Run:
```bash
cd packages/tui && bun typecheck
```
Expected: 无新增错误。

- [x] **Step 3: 冒烟验证 Shell**

Run:
```bash
bun dev
```
让模型跑一个输出较长的 `Shell` 命令（如 `ls -la` 大目录或 `find .`）。目视确认：
- 运行中：默认展开，看实时输出。
- 完成：自动折叠为标题 + 3 行预览 + "…" + "Click to expand"。
- 点击卡片：展开看全输出，再点折叠。
- 短输出（≤3 行）：无 "Click to expand" 提示，点击无视觉变化（可接受）。

- [x] **Step 4: Commit**

```bash
git add packages/tui/src/routes/session/index.tsx
git commit -m "refactor(tui): migrate shell to render prop collapse"
```

---

### Task 5: 迁移 `Edit` 与 `Write` 到 `render` prop

**Files:**
- Modify: `packages/tui/src/routes/session/index.tsx`（`Edit` 2399-2450、`Write` 2109-2144）

**Interfaces:**
- Consumes: Task 3 的 `BlockTool` `render` API。
- Produces: `Edit` 折叠态渲染 `<diff>` 前 3 行（`collapseToolOutput(diffContent, 3, maxChars).output`），展开态完整 diff；`Write` 同理作用于 `<code>`。`Write` 新增 `const ctx = use()` 以算 `maxChars`。

- [x] **Step 1: 迁移 `Edit`**

把 `Edit` 的 `BlockTool` 分支（约 2417-2442）改为 `render` prop。`Edit` 已有 `const ctx = use()`（2400）。在 `diffContent` memo（约 2413）下方加预览 memo，并替换 `BlockTool` 调用：

在 `const diffContent = createMemo(() => stringValue(props.metadata.diff) ?? "")` 之后加：

```tsx
  const maxLines = 3
  const maxChars = createMemo(() => maxLines * Math.max(20, ctx.width - 6))
  const collapsed = createMemo(() => collapseToolOutput(diffContent(), maxLines, maxChars()))
```

把 `BlockTool`（2418-2441）替换为：

```tsx
        <BlockTool title={"← Edit " + pathFormatter.format(stringValue(props.input.filePath))} part={props.part}
          render={(expanded) => {
            const diff = expanded || !collapsed().overflow ? diffContent() : collapsed().output
            return (
              <>
                <box paddingLeft={1}>
                  <diff
                    diff={diff}
                    view={view()}
                    filetype={ft()}
                    syntaxStyle={syntax()}
                    showLineNumbers={true}
                    width="100%"
                    wrapMode={ctx.diffWrapMode()}
                    fg={theme.text}
                    addedBg={theme.diffAddedBg}
                    removedBg={theme.diffRemovedBg}
                    contextBg={theme.diffContextBg}
                    addedSignColor={theme.diffHighlightAdded}
                    removedSignColor={theme.diffHighlightRemoved}
                    lineNumberFg={theme.diffLineNumber}
                    lineNumberBg={theme.diffContextBg}
                    addedLineNumberBg={theme.diffAddedLineNumberBg}
                    removedLineNumberBg={theme.diffRemovedLineNumberBg}
                  />
                </box>
                <Show when={!expanded && collapsed().overflow}>
                  <text fg={theme.textMuted}>Click to expand</text>
                </Show>
                <Diagnostics diagnostics={props.metadata.diagnostics} filePath={stringValue(props.input.filePath) ?? ""} />
              </>
            )
          }}
        />
```

说明：diff 折叠预览由 `collapseToolOutput` 截断（含末尾 "…" 行，`<diff>` 会把它渲染为一行内容，可接受——风险栏已记录）。若冒烟发现 `<diff>` 解析 "…" 异常，回退为 `diffContent().split("\n").slice(0, 3).join("\n")`（不带 "…"，由 "Click to expand" 提示截断）。`Diagnostics` 在展开/折叠两态都保留显示。

- [x] **Step 2: 迁移 `Write`**

`Write` 当前无 `ctx`。在 `const pathFormatter = usePathFormatter()`（2111）下方加 `const ctx = use()`，并在 `code` memo 后加预览 memo。替换 `BlockTool`（2119-2130）为 `render` prop。

在 `const code = createMemo(...)` 之后加：

```tsx
  const maxLines = 3
  const maxChars = createMemo(() => maxLines * Math.max(20, ctx.width - 6))
  const collapsed = createMemo(() => collapseToolOutput(code(), maxLines, maxChars()))
```

把 `BlockTool`（2119-2130）替换为：

```tsx
        <BlockTool title={"# Wrote " + pathFormatter.format(stringValue(props.input.filePath))} part={props.part}
          render={(expanded) => {
            const content = expanded || !collapsed().overflow ? code() : collapsed().output
            return (
              <>
                <line_number fg={theme.textMuted} minWidth={3} paddingRight={1}>
                  <code
                    conceal={false}
                    fg={theme.text}
                    filetype={filetype(stringValue(props.input.filePath))}
                    syntaxStyle={syntax()}
                    content={content}
                  />
                </line_number>
                <Show when={!expanded && collapsed().overflow}>
                  <text fg={theme.textMuted}>Click to expand</text>
                </Show>
                <Diagnostics diagnostics={props.metadata.diagnostics} filePath={stringValue(props.input.filePath) ?? ""} />
              </>
            )
          }}
        />
```

- [x] **Step 3: 类型检查**

Run:
```bash
cd packages/tui && bun typecheck
```
Expected: 无新增错误。

- [x] **Step 4: 冒烟验证 Edit/Write**

Run:
```bash
bun dev
```
让模型做一次大 `Edit`（多 hunk diff）和一次 `Write`（多行文件）。目视确认：
- 折叠态：标题 + diff/code 前 3 行 + "…"（或回退后的 3 行）+ "Click to expand"，总高约 4-5 行。
- 点击展开看完整 diff/code，再点折叠。
- `<diff>` 能正确解析截断后的字符串（若 "…" 行渲染异常，按 Step 1 回退说明切换为 `slice(0,3)`）。
- 运行中（`pending`/`running`，`metadata.diff` 未就绪）仍走 `InlineTool` fallback 分支，行为不变。

- [x] **Step 5: Commit**

```bash
git add packages/tui/src/routes/session/index.tsx
git commit -m "refactor(tui): migrate edit and write to render prop collapse"
```

---

### Task 6: 迁移 `ApplyPatch` 到 `render` prop（每文件独立折叠）

**Files:**
- Modify: `packages/tui/src/routes/session/index.tsx`（`ApplyPatch` 2452-2526）

**Interfaces:**
- Consumes: Task 3 的 `BlockTool` `render` API。
- Produces: 每个 file 的 `BlockTool` 用 `render`，折叠态显示该文件 diff 前 3 行，展开态显示该文件完整 diff。`<For each={files()}>` 已为每文件独立 `BlockTool` 实例 → `expanded` 天然独立。

- [x] **Step 1: 在 `ApplyPatch` 顶部加预览常量**

在 `const files = createMemo(...)`（2457）之后加：

```tsx
  const maxLines = 3
  const maxChars = createMemo(() => maxLines * Math.max(20, ctx.width - 6))
```

（`ctx` 已在 2453 声明。）

- [x] **Step 2: 把每文件的 `BlockTool` 改为 render prop**

把 `<For each={files()}>{(file) => (<BlockTool ...>...</BlockTool>)}</For>`（2501-2517）替换为：

```tsx
        <For each={files()}>
          {(file) => (
            <BlockTool title={title(file)} part={props.part}
              render={(expanded) => {
                const collapsed = collapseToolOutput(file.patch, maxLines, maxChars())
                return (
                  <Show
                    when={file.type !== "delete"}
                    fallback={
                      <text fg={theme.diffRemoved}>
                        -{file.deletions} line{file.deletions !== 1 ? "s" : ""}
                      </text>
                    }
                  >
                    <>
                      <Diff diff={expanded || !collapsed.overflow ? file.patch : collapsed.output} filePath={file.filePath} />
                      <Show when={!expanded && collapsed.overflow}>
                        <text fg={theme.textMuted}>Click to expand</text>
                      </Show>
                      <Diagnostics diagnostics={props.metadata.diagnostics} filePath={file.movePath ?? file.filePath} />
                    </>
                  </Show>
                )
              }}
            />
          )}
        </For>
```

要点：每文件在 `render` 内独立计算 `collapsed`（基于 `file.patch` 与响应式 `maxChars()`）。`Diff` 内部组件（2465-2489）不动。删除类文件 fallback 不变。

- [x] **Step 3: 类型检查**

Run:
```bash
cd packages/tui && bun typecheck
```
Expected: 无新增错误。

- [x] **Step 4: 冒烟验证 ApplyPatch 多文件**

Run:
```bash
bun dev
```
让模型跑一次多文件 `ApplyPatch`（≥3 文件）。目视确认：
- 每文件一张卡片，各自折叠态约 4 行。
- 点击某文件卡片：只展开该文件 diff，其他文件不受影响（`expanded` 独立）。
- 删除类文件仍显示 `-{deletions} line(s)`。
- 失败 fallback（`files().length === 0`）走 `InlineTool`，不变。

- [x] **Step 5: Commit**

```bash
git add packages/tui/src/routes/session/index.tsx
git commit -m "refactor(tui): migrate applypatch to per-file render collapse"
```

---

### Task 7: 迁移 `TodoWrite` 与 `Question` 到 `render` prop

**Files:**
- Modify: `packages/tui/src/routes/session/index.tsx`（`TodoWrite` 2528-2552、`Question` 2554-2588）

**Interfaces:**
- Consumes: Task 3 的 `BlockTool` `render` API。
- Produces：`TodoWrite` 折叠态显前 3 个 todo，展开显全部；`Question` 折叠态显前 3 个问答，展开显全部。两者均在折叠且有截断时显示 "Click to expand"。

- [x] **Step 1: 迁移 `TodoWrite`**

`TodoWrite` 当前无 `theme`。在函数顶部加 `const { theme } = useTheme()`，并加 `maxLines = 3`。把 `BlockTool`（2533-2537）替换为 `render` prop：

把 `function TodoWrite(props: ToolProps) {` 之后改为：

```tsx
function TodoWrite(props: ToolProps) {
  const { theme } = useTheme()
  const todos = createMemo(() => parseTodos(props.input.todos))
  const maxLines = 3
  return (
    <Switch>
      <Match when={parseTodos(props.metadata.todos).length}>
        <BlockTool title="# Todos" part={props.part}
          render={(expanded) => {
            const items = expanded ? todos() : todos().slice(0, maxLines)
            return (
              <box>
                <For each={items}>{(todo) => <TodoItem status={todo.status} content={todo.content} />}</For>
                <Show when={!expanded && todos().length > maxLines}>
                  <text fg={theme.textMuted}>Click to expand</text>
                </Show>
              </box>
            )
          }}
        />
      </Match>
      <Match when={true}>
        <InlineTool
          icon="⚙"
          pending="Updating todos..."
          failure="Todo update failed"
          complete={false}
          part={props.part}
        >
          Updating todos...
        </InlineTool>
      </Match>
    </Switch>
  )
}
```

- [x] **Step 2: 迁移 `Question`**

`Question` 已有 `theme`（2555）。加 `maxLines = 3`，把 `BlockTool`（2568-2579）替换为 `render` prop：

在 `const count = createMemo(...)` 之后加 `const maxLines = 3`，把 `BlockTool` 替换为：

```tsx
        <BlockTool title="# Questions" part={props.part}
          render={(expanded) => {
            const items = expanded ? questions() : questions().slice(0, maxLines)
            return (
              <box gap={1}>
                <For each={items}>
                  {(q, i) => (
                    <box flexDirection="column">
                      <text fg={theme.textMuted}>{q.question}</text>
                      <text fg={theme.text}>{format(answers()?.[i()])}</text>
                    </box>
                  )}
                </For>
                <Show when={!expanded && questions().length > maxLines}>
                  <text fg={theme.textMuted}>Click to expand</text>
                </Show>
              </box>
            )
          }}
        />
```

- [x] **Step 3: 类型检查**

Run:
```bash
cd packages/tui && bun typecheck
```
Expected: 无新增错误。

- [x] **Step 4: 冒烟验证 TodoWrite/Question**

Run:
```bash
bun dev
```
触发 `TodoWrite`（≥4 项）与 `Question`（≥4 问）。目视确认：
- 折叠态：标题 + 前 3 项 + "Click to expand"。
- 点击展开看全部，再点折叠。
- ≤3 项时无提示、点击无视觉变化（可接受）。

- [x] **Step 5: Commit**

```bash
git add packages/tui/src/routes/session/index.tsx
git commit -m "refactor(tui): migrate todowrite and question to render collapse"
```

---

### Task 8: 终验

**Files:**
- 验证：`packages/tui/src/util/derive-expanded.ts`、`packages/tui/test/util/derive-expanded.test.tsx`、`packages/tui/src/routes/session/index.tsx`

**Interfaces:**
- Consumes: Task 1-7 全部产出。

- [x] **Step 1: 全量单元测试**

Run:
```bash
cd packages/tui && bun test --timeout 30000
```
Expected: 全部 PASS，特别是 `derive-expanded.test.tsx` 6 例全过。无既有测试回归。

- [x] **Step 2: 全量类型检查**

Run:
```bash
cd packages/tui && bun typecheck
```
Expected: 无新增错误。

- [x] **Step 3: 冒烟终验（对照 tasks.md §3 与 design 测试策略 §3）**

Run:
```bash
bun dev
```
在一个长会话里触发 Edit、Shell、Write、ApplyPatch（多文件）、TodoWrite、Question 各至少一次。逐项确认（对应 tasks.md 3.1-3.5）：
- [x] 单卡片折叠态高度 ≤ ~4 行（标题 + 2-3 预览）。
- [x] 整卡点击展开/折叠正确（6 种工具都验）。
- [x] 运行中默认展开、完成后自动折叠（Shell 最易观察）。
- [x] `showDetails` 关闭（kv 切换 `tool_details_visibility`）后已完成卡片整体隐藏，折叠/展开仅在显示卡片生效。
- [x] `InlineTool`（Read/Glob/Grep/WebFetch 等）行为不变。
- [x] ApplyPatch 多文件各自独立展开/折叠。
- [x] 长会话多卡片叠加，一屏可见对话内容明显增多。

- [x] **Step 4: 若终验发现回归则修补并追加 commit；否则无需 commit**

仅在 Step 1-3 出现失败/回归时才修改并提交，commit 消息用 `fix(tui): ...`。全部通过则本任务无产物。

---

## Self-Review 记录

- **Spec 覆盖**：tasks.md §1（骨架）→ Task 2；§2.1-2.8（折叠模型 + 6 工具）→ Task 3（模型）+ Task 4-7（各工具）；§3.1-3.5（验证）→ Task 8 + 各 Task 内冒烟步。design 的测试策略 §1（deriveExpanded 单测）→ Task 1；§2（effect 测试）→ Task 1 effect 用例；§3（冒烟）→ 各 Task 冒烟 + Task 8。无遗漏。
- **占位符扫描**：无 TBD/TODO；每步含可执行命令与期望输出；代码片段完整。
- **类型一致性**：`deriveExpanded(override: boolean | null, status: string): boolean`、`createAutoCollapseEffect(status: () => string, setOverride: (value: boolean | null) => void): void` 在 Task 1 定义，Task 3 按此调用（`() => props.part?.state.status ?? ""`、`setOverride`）。`render: (expanded: boolean) => JSX.Element` 在 Task 3 定义，Task 4-7 按此签名实现。`collapseToolOutput(output, maxLines, maxChars)` 三参调用贯穿 Task 4-6，与 `collapse-tool-output.ts` 实际签名一致。
- **关键实现陷阱已记录**：① `on(status, {defer:true})` 仅监听 status 变化，避免手动展开已完成卡片时被 effect 立即打回。② solid-js 在 bun 测试为 server 构建，effect 测试必须经 `testRender` + `renderOnce`。③ GenericTool 不迁移，`BlockTool` 双 API（`children`/`render`）。④ `<diff>`/`<code>` 截断含 "…" 行，冒烟异常时回退 `slice(0,3)`。
