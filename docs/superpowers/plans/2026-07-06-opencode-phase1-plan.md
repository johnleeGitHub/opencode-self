---
change: opencode-phase1-implement
design-doc: docs/superpowers/specs/2026-07-06-opencode-phase1-implement-design.md
base-ref: 8331a9a
archived-with: 2026-07-06-opencode-phase1-implement
---

# Phase 1 实现实施计划

## 1. MemOS 持久记忆集成（9 tasks）

### 1.1 阅读 memos-local-plugin OpenClaw adapter 源码
- 位置：`apps/memos-local-plugin/adapters/openclaw/`
- 理解 adapter 模式、Client 封装、hook 注册方式

### 1.2 创建 @memtensor/memos-opencode-plugin 项目结构
- 独立 npm 包，位于 `packages/memos-opencode-plugin/`
- package.json、tsconfig、基础入口文件

### 1.3 实现 MemOSAdapter
```
MemOSAdapter
  ├── retain(session): Effect<void>
  ├── recall(query): Effect<Memory[]>
  ├── search(query): Effect<Memory[]>
  └── store(memory): Effect<void>
```
- 封装 MemosClient，调用 retain/recall API

### 1.4 实现 session.created auto-recall hook
- 监听 session.created 事件
- 提取当前会话上下文作为 query
- 调用 adapter.recall 将相关记忆注入系统提示

### 1.5 实现 session.compacted auto-retain hook
- 监听 session.compacted 事件（会话压缩/关闭时）
- 提取对话摘要和关键信息
- 调用 adapter.retain 持久化

### 1.6 注册 memory_search / memory_store 工具
- 注册为 Agent 可调用的工具
- memory_search(query): 搜索历史记忆
- memory_store(content): 主动存储记忆

### 1.7 添加 MemOS Viewer 集成
- 记忆管理 UI 入口（侧边栏或面板）
- 查看、搜索、删除记忆

### 1.8 写集成测试
- 跨会话 recall 验证
- 模拟 session.created → recall → session.compacted → retain 流程

### 1.9 在 opencode.json 中添加 MemOS 配置项
```json
{
  "memos": {
    "enabled": true,
    "local": { "path": "~/.opencode/memos.db" },
    "cloud": { "url": "", "token": "" }
  }
}
```

## 2. /goal 自主完成任务（6 tasks）

### 2.1 实现 /goal set 命令
- 解析用户定义的完成条件
- 启动 Judge 循环，进入自主执行模式
```
/goal set "使所有测试通过"
```

### 2.2 实现 Judge 评估器
- 每轮结束后调用轻量模型（如 GPT-4o-mini）
- 评估完成度（百分比或 boolean）
- 评估结果注入下一轮系统提示

### 2.3 实现 turn budget 控制
- 默认 20 轮上限
- 每轮递减 budget，到达 0 时自动停止
- `/goal set --budget 40 "..."` 可自定义

### 2.4 实现 /goal pause / resume / clear
- pause: 暂停当前循环（保留状态）
- resume: 继续执行
- clear: 终止并清除状态

### 2.5 实现 fail-open 设计
- judge 调用失败（模型不可用、超时等）时继续执行
- 记录失败日志但不中断流程

### 2.6 写测试
- 循环正确性：Agent 在 budget 内持续执行直至条件满足
- budget 边界：到达上限时自动停止
- fail-open：模拟 judge 失败确认不中断

## 3. 长程任务持久化（3 tasks）

### 3.1 BackgroundJob 从 SynchronizedRef 迁移到 SQLite
- 定义 BackgroundJob schema（id, status, type, payload, created_at, updated_at）
- 替换内存中的 SynchronizedRef 为 SQLite 查询
- CRUD 操作通过 drizzle-orm

### 3.2 实现进程重启后任务恢复逻辑
- 启动时扫描 SQLite 中未完成的任务
- 恢复状态机，重新激活 running/paused 任务

### 3.3 旧任务自动迁移脚本
- 读取当前 SynchronizedRef 中的任务数据
- 写入 SQLite
- 清理旧内存状态

## 4. MCP 自动发现（3 tasks）

### 4.1 在 MCP 配置加载器中添加自动扫描路径支持
- 扫描 `~/.config/opencode/mcp/` 和 `.opencode/mcp/`
- 支持 JSON/YAML 配置文件
- 合并到现有 MCP 配置

### 4.2 添加常见端口扫描（3100-3105）
- 启动时扫描本地端口 3100-3105
- 检测 MCP server 响应后自动注册

### 4.3 写测试
- 自动发现正确性：目录扫描返回预期配置列表
- 端口扫描正确性：mock server 验证检测逻辑

## 5. 工具调用卡片 + 编辑预览（4 tasks）

### 5.1 新增 ToolCard 组件
- 结构化卡片渲染（图标、标题、参数、状态）
- 支持展开/折叠细节
- 与现有 TUI 渲染系统集成

### 5.2 新增编辑前 staged diff 预览组件
- 在文件编辑前显示 diff 差异
- 支持确认/取消操作
- 对标 Crush staged diff

### 5.3 替换现有纯文本工具结果渲染
- 逐步替换 ToolCard 组件
- 保持向后兼容

### 5.4 写测试
- 卡片渲染正确性：验证结构化输出格式
- diff 预览正确性：验证 diff 生成和展示
