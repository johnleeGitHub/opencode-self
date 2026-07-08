## MODIFIED Requirements

### Requirement: 工具调用卡片
OpenCode SHALL 以结构化卡片渲染工具调用结果，编辑前显示 staged diff。大卡片（Edit/Write/Shell/ApplyPatch/TodoWrite/Question）默认以紧凑折叠态渲染，显示标题 + 2-3 行内容预览；用户点击可展开查看完整内容，再次点击折叠。卡片骨架留白 SHALL 最小化，不得因 padding/margin/gap 占用超过必要的纵向空间。

#### Scenario: 工具调用结果展示
- **WHEN** 工具执行完成
- **THEN** 结果以结构化卡片展示，区分于普通文本消息

#### Scenario: 大卡片默认折叠
- **WHEN** Edit/Write/Shell/ApplyPatch/TodoWrite/Question 工具调用渲染
- **THEN** 卡片默认折叠态显示标题行 + 2-3 行内容预览，总高度不超过 ~4 行

#### Scenario: 点击展开完整内容
- **WHEN** 用户点击折叠态卡片
- **THEN** 卡片展开显示完整 diff/输出/文件内容
- **AND** 再次点击回到折叠态

#### Scenario: 骨架留白压缩
- **WHEN** 任一卡片渲染
- **THEN** BlockTool 的 marginTop/paddingTop/paddingBottom/gap 不超过 0，保留左侧竖线和内容 paddingLeft
