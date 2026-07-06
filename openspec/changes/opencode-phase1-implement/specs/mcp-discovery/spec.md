## ADDED Requirements

### Requirement: MCP 自动发现
OpenCode SHALL 启动时自动扫描 MCP 服务器配置路径和常见端口。

#### Scenario: 启动时自动发现
- **WHEN** OpenCode 启动
- **THEN** 扫描 ~/.config/opencode/mcp/ 和 .opencode/mcp/ 加载 MCP 服务器