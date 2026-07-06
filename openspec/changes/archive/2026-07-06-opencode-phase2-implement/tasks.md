## 1. 模型路由降本

- [x] 1.1 在 packages/llm/src/route/ 扩展 Router 层，新增 TaskRouter（按 code-gen / code-review / debug / search / chat 路由）
- [x] 1.2 实现 fallback chains：主模型 429/超时自动降级到备用模型
- [x] 1.3 在 opencode.json 中添加 modelRouting 配置项
- [x] 1.4 写测试：路由正确性和 fallback 行为

## 2. Hashline 锚点编辑

- [x] 2.1 研究 omp Hashline 实现方案
- [x] 2.2 在 edit 工具中增加 content hash 校验逻辑
- [x] 2.3 实现 stale-hash 自动恢复机制
- [x] 2.4 写测试：编辑准确率验证

## 3. LSP 深度集成

- [x] 3.1 扩展 LSP 操作：从 diagnostics 到 workspace/willRenameFiles
- [x] 3.2 实现 agent 可调用的 rename 工具（连带更新引用文件）

## 4. DAP 调试集成

- [x] 4.1 集成 debugpy（Python）
- [x] 4.2 集成 lldb-dap（C/C++/Rust）
- [x] 4.3 集成 dlv（Go）
- [x] 4.4 实现 agent 可调用的 debug 工具

## 5. Advisor 第二模型

- [x] 5.1 新增 advisor agent 角色，独立 context + model
- [x] 5.2 实现 aside/concern/blocker 三级注入

## 6. Agent 看板 + 后台面板

- [x] 6.1 在 TUI 新增后台任务管理面板
- [x] 6.2 显示任务状态/进度/成本

## 7. 记忆管理面板

- [x] 7.1 与 MemOS Viewer 集成，提供 TUI 入口
- [x] 7.2 记忆查看/编辑/删除功能

## 8. Collab 增强

- [x] 8.1 QR 码生成（share 命令扩展）
- [x] 8.2 浏览器查看模式

## 9. TUI 打磨

- [x] 9.1 紧凑模式（<120 列自动切换）
- [x] 9.2 桌面通知（工具完成/需要权限时）
- [x] 9.3 鼠标交互（点击选择/滚动）