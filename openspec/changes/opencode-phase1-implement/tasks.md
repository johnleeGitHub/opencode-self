## 1. MemOS 持久记忆集成

- [x] 1.1 阅读 memos-local-plugin OpenClaw adapter 源码，了解 adapter 模式
- [x] 1.2 创建 @memtensor/memos-opencode-plugin 项目结构
- [x] 1.3 实现 MemOSAdapter：封装 MemosClient 的 retain/recall API
- [x] 1.4 实现 session.created auto-recall hook
- [x] 1.5 实现 session.compacted auto-retain hook
- [x] 1.6 注册 memory_search / memory_store 工具
- [x] 1.7 添加 MemOS Viewer 集成（记忆管理 UI 入口）
- [x] 1.8 写集成测试：跨会话 recall 验证
- [x] 1.9 在 opencode.json 中添加 MemOS 配置项

## 2. /goal 自主完成任务

- [x] 2.1 实现 /goal set 命令：设置完成条件并启动循环
- [x] 2.2 实现 Judge 评估器：轻量模型每轮评估完成度
- [x] 2.3 实现 turn budget 控制（默认 20 轮）
- [x] 2.4 实现 /goal pause / resume / clear 生命周期
- [x] 2.5 实现 fail-open 设计（judge 失败时继续）
- [x] 2.6 写测试：/goal 循环正确性和 budget 边界

## 3. 长程任务持久化

- [x] 3.1 BackgroundJob 从 SynchronizedRef 迁移到 SQLite
- [x] 3.2 实现进程重启后任务恢复逻辑
- [x] 3.3 旧任务自动迁移脚本

## 4. MCP 自动发现

- [x] 4.1 在 MCP 配置加载器中添加自动扫描路径支持
- [x] 4.2 添加常见端口扫描（3100-3105）
- [x] 4.3 写测试：自动发现正确性

## 5. 工具调用卡片 + 编辑预览

- [x] 5.1 新增 ToolCard 组件（结构化卡片渲染）
- [x] 5.2 新增编辑前 staged diff 预览组件
- [x] 5.3 替换现有纯文本工具结果渲染
- [x] 5.4 写测试：卡片渲染正确性