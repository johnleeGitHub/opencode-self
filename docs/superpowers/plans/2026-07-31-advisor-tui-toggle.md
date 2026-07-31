# Plan: Advisor TUI 开关

## 设计文档
`docs/superpowers/specs/2026-07-31-advisor-tui-toggle-design.md`

## 任务
1. `types.ts` — FooterState 增加 `advisorEnabled: boolean`  
2. `footer.view.tsx` — 进度条前插入 advisor 开关按钮  
3. `footer.ts` — 状态管理 + 切换逻辑 + 回调  
4. `advisor/agent.ts` — 运行时检查 disable 跳过  
5. 接线 — 回调写全局配置