# ecosystem-extensibility Specification

## Purpose
TBD - created by archiving change opencode-product-roadmap. Update Purpose after archive.
## Requirements
### Requirement: 模型路由与降本
OpenCode SHALL 支持按任务类型自动路由到不同模型，实现成本与质量的平衡。

#### Scenario: 任务级模型路由
- **WHEN** Agent 处理简单任务（如代码补全）时
- **THEN** 自动路由到低成本模型（如本地模型或快速模型）

### Requirement: MCP 协议深化
OpenCode SHALL 增强 MCP 协议支持，包括 MCP 服务器发现、健康检查和自动重连。

#### Scenario: MCP 服务器自动发现
- **WHEN** 用户启动 OpenCode
- **THEN** 自动检测并加载已配置的 MCP 服务器

### Requirement: 插件市场
OpenCode SHALL 提供可浏览的插件/MCP 服务器市场，支持一键安装。

#### Scenario: 安装 MCP 服务器
- **WHEN** 用户从市场选择 MCP 服务器
- **THEN** 自动配置并激活该服务器

