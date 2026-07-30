Feature: 记忆系统 — 生命周期管理
  AI 助手能在会话间保存和回忆关键信息

  Scenario: 会话结束时自动保存关键内容
    Given 用户完成了一次对话会话
    When 会话结束
    Then 系统将该会话的关键内容保存为记忆
    And 下次会话中可通过回忆获取这些内容

  Scenario: 空会话不产生记忆
    Given 会话中没有有意义的对话内容
    When 会话结束
    Then 系统不保存任何记忆条目

  Scenario: 新会话开始时自动回忆相关记忆
    Given 系统中存在历史记忆
    When 用户开始一个新的会话
    Then 系统将相关的历史记忆注入到会话上下文中

  Scenario: 无相关记忆时正常启动
    Given 系统中没有任何历史记忆
    When 用户开始一个新的会话
    Then 会话正常启动，不包含记忆上下文

  Scenario: 重复内容不被重复存储
    Given 连续两次会话保存了相同的内容
    Then 系统中只保留一条记忆条目

  Scenario: 每条记忆包含会话来源信息
    Given 会话结束时保存了记忆
    Then 该记忆记录了所属的会话来源和时间信息

Feature: 记忆系统 — LLM 工具
  AI 助手可通过工具主动管理记忆

  Scenario: AI 存储一条偏好记忆
    Given AI 助手发现用户偏好（如"用户偏好深色模式"）
    When AI 调用存储记忆工具
    Then 该偏好被保存
    And 工具返回一个唯一标识

  Scenario: 存储带标签的记忆
    Given AI 助手需要存储带分类标签的记忆
    When AI 调用存储工具时附带标签"偏好,界面"
    Then 该记忆可通过标签筛选检索

  Scenario: AI 搜索历史记忆
    Given 系统中存在多条历史记忆
    When AI 调用搜索工具查询"用户偏好"
    Then 工具返回按相关性排序的记忆列表

  Scenario: AI 删除一条记忆
    Given 系统中存在一条标识为"xxx"的记忆
    When AI 调用删除工具删除该记忆
    Then 该记忆不再出现在搜索结果中

  Scenario: 删除不存在的记忆
    Given 系统中不存在标识为"invalid"的记忆
    When AI 调用删除工具删除该记忆
    Then 操作顺利完成，无错误

Feature: 记忆系统 — 可配置行为
  用户可通过配置控制记忆系统的行为

  Scenario: 禁用记忆系统
    Given 用户将记忆系统配置为禁用
    When 会话结束和开始
    Then 不执行任何记忆存储
    And AI 无法使用记忆工具

  Scenario: 重新启用记忆系统
    Given 用户将记忆系统从禁用改为启用
    When 会话结束
    Then 记忆存储恢复正常
    And AI 可使用记忆工具

  Scenario: 关闭自动保存
    Given 用户关闭自动保存选项
    When 会话结束
    Then 系统不自动保存会话内容
    But AI 仍可手动存储记忆

  Scenario: 设置回忆数量上限
    Given 用户将回忆数量上限设为 3
    When 会话开始时
    Then 系统注入的回忆记忆不超过 3 条

  Scenario: 默认回忆数量
    Given 用户没有设置回忆数量上限
    When 会话开始时
    Then 使用默认的回忆数量（5 条）
