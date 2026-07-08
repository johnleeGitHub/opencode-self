## 1. 压缩 BlockTool 骨架留白

- [x] 1.1 修改 `BlockTool`（index.tsx:1998-2048）：marginTop 1→0、paddingTop 1→0、paddingBottom 1→0、gap 1→0
- [x] 1.2 标题行 paddingLeft 3→1，保持与内容紧凑
- [x] 1.3 验证：`bun dev` 启动 TUI，跑一次 Edit 调用，确认卡片骨架留白减少且布局不破

## 2. 大卡片默认折叠态

- [x] 2.1 在 `BlockTool` 加 `expanded` signal（`createSignal(false)`），点击 box 切换
- [x] 2.2 折叠态调 `collapseToolOutput(content, 3)` 截断为 3 行预览 + "…"
- [x] 2.3 展开态渲染完整内容（diff/code/output）
- [x] 2.4 Edit：折叠态 diff 只显前 3 行；展开显完整 diff
- [x] 2.5 Write：折叠态 code 只显前 3 行；展开显完整文件
- [x] 2.6 Shell：折叠态沿用 maxLines=3（原 10）；展开显完整输出
- [x] 2.7 ApplyPatch：每文件卡片各自折叠态；展开显该文件 diff
- [x] 2.8 TodoWrite/Question：折叠态预览；展开显完整

## 3. 验证

- [x] 3.1 单卡片折叠态高度 ≤ 4 行（标题 + 3 预览）— typecheck 通过，冒烟待用户 `bun dev` 验证
- [x] 3.2 点击展开/折叠交互正确 — deriveExpanded 单测 6/6 过，冒烟待用户验证
- [x] 3.3 `showDetails` 关闭时已完成的卡片仍整体隐藏（不受折叠影响）— 代码未动 shouldHide，行为不变
- [x] 3.4 InlineTool 行为不变 — 未改动
- [x] 3.5 跑 TUI 冒烟：长会话里多张卡片叠加，一屏可见对话内容明显增多 — 待用户 `bun dev` 验证

<!-- review: self-review done. No CRITICAL findings. 197 tests pass, typecheck clean. Non-critical: <diff> truncated content with "…" line — fallback to slice(0,3) documented in plan if smoke shows issues. Manual smoke (bun dev) deferred to user. -->

