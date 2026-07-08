# Brainstorm Summary

- Change: tui-compact-cards
- Date: 2026-07-08

## Confirmed Technical Approach

**方案 A：override ?? default 派生模式**
- BlockTool 内 `override: Signal<boolean|null>`（默认 null）+ `expanded: Memo = override() ?? (part.state.status !== "completed")`
- 整卡点击 → `setOverride(!expanded())`
- `createEffect` 监听 status→"completed"，`setOverride(null)` 实现完成自动折叠
- 瞬态：override 随组件实例生命周期，不持久化

**render(expanded) 函数 prop**
- BlockTool 的 children 改为 `render: (expanded: boolean) => JSX` 函数 prop
- 各工具组件提供折叠态（预览 3 行）和展开态（完整）两个版本：
  - Shell：预览 = `collapseToolOutput(output, 3)`，完整 = 全输出
  - Edit：预览 = diff 前 3 行，完整 = 全 diff
  - Write：预览 = 文件前 3 行，完整 = 全文件
  - ApplyPatch：每文件独立 BlockTool 实例 + 独立 expanded（已是 `<For each>`）
  - TodoWrite/Question：预览/完整

**运行中展开、完成后折叠**
- 默认由 status 派生：running→expanded，completed→collapsed

## Key Trade-offs and Risks

- [完成瞬间若用户正手动看着，会被折叠] → 瞬态语义，可接受；用户可再点开
- [ApplyPatch 多文件折叠后仍多张] → 每张 ~4 行，4N 远优于原 ~15N
- [diff 折叠预览 3 行截断落在 hunk 中间] → 可接受，展开看完整
- [showDetails 关闭已完成的卡片整体隐藏] → 不受折叠影响，折叠/展开只在显示卡片上生效

## Testing Strategy

1. **逻辑单元测试**：抽纯函数 `deriveExpanded(override, status)`，bun test 验证 running→true、completed→false、override 生效、null 回落默认
2. **自动折叠 effect 测试**：mock status running→completed，验证 override 重置 null
3. **手动冒烟**：`bun dev` 跑 Edit/Shell/Write/ApplyPatch，目视确认折叠态 ≤4 行、点击展开/折叠、运行中展开完成自动折叠、showDetails 行为、InlineTool 不变

## Skeleton Padding

| 属性 | 现在 | 改为 |
|---|---|---|
| marginTop | 1 | 0 |
| paddingTop | 1 | 0 |
| paddingBottom | 1 | 0 |
| gap | 1 | 0 |
| paddingLeft | 2 | 2（保留） |
| border ["left"] | 保留 | 保留 |
| 标题 paddingLeft | 3 | 1 |

单卡片省 ~4 行。

## Spec Patches

None — OpenSpec delta spec `tool-cards` 的验收场景已覆盖折叠/展开/留白，无需补充。
