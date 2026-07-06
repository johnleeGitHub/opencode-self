## ADDED Requirements

### Requirement: 团队协作模式
OpenCode SHALL 支持多人协作的会话共享和任务分配，团队成员可加入同一工作会话。

#### Scenario: 会话共享
- **WHEN** 团队成员发起协作邀请
- **THEN** 其他成员可加入同一会话，看到实时代理输出

### Requirement: 审计日志
OpenCode SHALL 记录所有 Agent 操作的操作日志，包括文件修改、命令执行、API 调用。

#### Scenario: 操作审计
- **WHEN** 管理员查看审计日志
- **THEN** 显示每次操作的时间戳、操作者、操作类型、影响范围

### Requirement: SSO/企业认证
OpenCode SHALL 支持基于 SAML/OIDC 的企业单点登录。

#### Scenario: 企业 SSO 登录
- **WHEN** 企业用户使用 SSO 登录
- **THEN** 通过 SAML/OIDC 协议完成身份认证，并映射到对应角色权限