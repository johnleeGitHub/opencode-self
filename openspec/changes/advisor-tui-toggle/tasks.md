## 1. Advisor TUI 开关

- [ ] 1.1 `types.ts` — `FooterState` 增加 `advisorEnabled: boolean`，`FooterPatch` 增加 `advisorEnabled`
- [ ] 1.2 `footer.view.tsx` — 进度条前插入 advisor 开关按钮（圆点指示灯 + Advisor 文字），ON 绿 / OFF 灰，onMouseUp 切换
- [ ] 1.3 `footer.ts` — 增加 `advisorEnabled` 状态管理、`handleAdvisorToggle` 切换逻辑（更新 state + 回调持久化）
- [ ] 1.4 `advisor/agent.ts` — 运行时检查 `agent.advisor.disable`，关闭时跳过 analyze
- [ ] 1.5 接线 — `RunFooterOptions`/`LifecycleInput` 加 `onAdvisorToggle` 回调，`runtime.ts` 通过 `sdk.config.update` 写全局配置