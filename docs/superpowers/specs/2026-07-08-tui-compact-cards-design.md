---
comet_change: tui-compact-cards
role: technical-design
canonical_spec: openspec
---

# Design Doc — TUI 工具卡片压缩

## 问题

TUI 工具调用卡片（`BlockTool`，`packages/tui/src/routes/session/index.tsx:1998-2048`）纵向占地过大：每个大卡片固定 `marginTop(1)+paddingTop(1)+paddingBottom(1)` 三行空白 + 标题行 + 子元素间 `gap=1`。Edit/Write 无折叠上限、ApplyPatch 每文件一张卡片叠加。一屏对话内容被工具卡片挤占。现有 `showDetails` 是"全显/全隐"二选一，没有"默认紧凑、按需展开"的中间档。

## 目标 / 非目标

**目标**
- 大卡片（Edit/Write/Shell/ApplyPatch/TodoWrite/Question）默认折叠态 ~4 行：标题 + 2-3 行预览
- 点击展开看完整内容，再点击折叠
- 运行中工具默认展开（看实时输出），完成后自动折叠
- 压缩 BlockTool 骨架留白

**非目标**
- 不改 InlineTool（已紧凑）
- 不改着色（`tui-tool-colorize` 负责）
- 不改 `showDetails` 全显/全隐语义
- 不改 GenericTool 的 `showGenericToolOutput` 开关

## 架构：BlockTool 状态模型（方案 A）

```
BlockTool(props: { title, part, render })
├─ override: Signal<boolean|null> = createSignal(null)
├─ expanded: Memo = override() ?? (part.state.status !== "completed")
├─ effect: 当 status → "completed" 时 setOverride(null)  ← 自动折叠
└─ onClick(box) → setOverride(!expanded())
```

- **默认派生**：`expanded = override() ?? (part.state.status !== "completed")`。运行中→展开，完成→折叠，由 status 派生，无需手动初始化。
- **手动覆盖**：整卡点击 → `setOverride(!expanded())`。瞬态，随组件实例生命周期，不持久化。
- **完成自动折叠**：`createEffect` 监听 `part.state.status`，当变为 `"completed"` 时 `setOverride(null)`，回到默认（折叠）。若用户当时正手动看着，会被折叠——瞬态语义下可接受，再点开即可。

派生逻辑抽成纯函数 `deriveExpanded(override, status): boolean` 便于单元测试：
```ts
export function deriveExpanded(override: boolean | null, status: string): boolean {
  return override ?? (status !== "completed")
}
```

## render(expanded) 函数 prop

BlockTool 的 children 从 `children` 改为 `render: (expanded: boolean) => JSX` 函数 prop。各工具组件提供折叠态（预览）和展开态（完整）两个版本：

| 工具 | 折叠预览 | 展开完整 |
|---|---|---|
| Shell | `collapseToolOutput(output, 3)` | 全输出（maxLines 解除） |
| Edit | diff 前 3 行 | 全 diff（`<diff>` 完整） |
| Write | 文件前 3 行 | 全文件（`<code>` 完整） |
| ApplyPatch | 每文件 diff 前 3 行 | 每文件全 diff |
| TodoWrite | todos 前 3 项 | 全部 todos |
| Question | 答案前 3 行 | 完整答案 |

ApplyPatch 的 `<For each={files()}>` 已为每文件创建独立 BlockTool 实例，expanded 状态天然独立，符合"逐文件审查"。

折叠预览沿用 `collapseToolOutput`（`packages/tui/src/util/collapse-tool-output.ts`），超长显示 "…" + "Click to expand" 提示（复用现有 index.tsx:1832/2095 的提示行）。

## 骨架留白压缩

| 属性 | 现在 | 改为 |
|---|---|---|
| `marginTop` | 1 | 0 |
| `paddingTop` | 1 | 0 |
| `paddingBottom` | 1 | 0 |
| `gap`（子元素间） | 1 | 0 |
| `paddingLeft` | 2 | 2（保留，左竖线后留呼吸） |
| `border` `["left"]` | 保留 | 保留 |
| 标题行 `paddingLeft` | 3 | 1 |

单卡片省 ~4 行纵向空间。ApplyPatch N 文件从 ~15N 行降到 ~4N 行。

## 边界与错误处理

- **折叠↔展开 toggle**：override 写入 true/false，瞬态保留
- **用户手动展开完成态卡片 → 又触发新工具**：新工具是新的 part/组件实例，override 独立，互不干扰
- **ApplyPatch 多文件**：每文件独立 BlockTool 实例 + 独立 expanded
- **`showDetails` 关闭**：index.tsx:1717 的 `shouldHide` 不变，已完成卡片整体隐藏；折叠/展开只在显示的卡片上生效
- **diff 折叠预览 3 行截断落在 hunk 中间**：可接受，展开看完整
- **长输出折叠预览**：`collapseToolOutput(content, 3)` + "Click to expand" 提示

## 测试策略

1. **逻辑单元测试**：`deriveExpanded(override, status)` 纯函数，`bun test` 验证：
   - `deriveExpanded(null, "running")` → true
   - `deriveExpanded(null, "completed")` → false
   - `deriveExpanded(true, "completed")` → true（override 生效）
   - `deriveExpanded(false, "running")` → false
2. **自动折叠 effect 测试**：mock `part.state.status` 从 `"running"` → `"completed"`，验证 override 被 `setOverride(null)` 重置，expanded 回落 false
3. **手动冒烟**（`bun dev`）：触发 Edit/Shell/Write/ApplyPatch/TodoWrite/Question，目视确认：
   - 折叠态 ≤ 4 行
   - 整卡点击展开/折叠
   - 运行中展开、完成自动折叠
   - `showDetails` 关闭后已完成卡片隐藏
   - InlineTool 行为不变
   - ApplyPatch 多文件各自独立展开

## 风险与权衡

- [完成瞬间折叠打断用户查看] → 瞬态语义，可接受；再点开即可
- [ApplyPatch 多文件折叠后仍多张] → 4N 远优于 15N
- [diff 预览截断落在 hunk 中间] → 可接受，展开看完整
- [render 函数 prop 改动所有工具组件] → 一次性改造，每个组件改动小（加预览分支）
