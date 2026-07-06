# moa-orchestration Specification

## Purpose
TBD - created by archiving change opencode-product-roadmap. Update Purpose after archive.
## Requirements
### Requirement: MOA 多模型协同
OpenCode SHALL 支持 Mixture of Agents（MOA）模式，多个模型协同处理同一任务，由聚合模型整合各模型的输出。MOA SHALL 默认关闭，需要用户显式启用。

#### Scenario: 高价值场景启用 MOA
- **WHEN** 用户面对复杂编码问题，显式启用 MOA 模式
- **THEN** 多模型并行生成候选方案，聚合模型整合最佳结果

### Requirement: MOA 默认预设
OpenCode SHALL 提供合理的 MOA 默认预设，参考成本与质量的平衡。

#### Scenario: 默认预设加载
- **WHEN** 用户首次启用 MOA
- **THEN** 使用默认预设：低成本开源模型作为参考、强模型作为聚合器

### Requirement: 严格成本控制
OpenCode SHALL 在 MOA 模式下提供多项成本控制机制，参考 Hermes Agent 实际使用中约 80x 成本倍率的教训。

#### Scenario: 成本预算上限
- **WHEN** MOA 模式单次调用将超过用户设定的成本预算上限
- **THEN** 触发预警提示，用户可选择降级到单模型模式或调整预算

#### Scenario: 透明成本展示
- **WHEN** 用户使用 MOA 模式
- **THEN** 实时显示本次 MOA 调用的预估成本和实际模型使用量

### Requirement: 参考模型容错
OpenCode SHALL 支持 MOA 模式下参考模型失败时不影响整体执行，继续使用已返回的参考输出。

#### Scenario: 部分参考模型失败
- **WHEN** 某参考模型因凭证问题或超时未返回结果
- **THEN** 聚合器使用已成功返回的参考输出继续工作，不阻断执行

