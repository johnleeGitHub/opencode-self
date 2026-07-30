## ADDED Requirements

### Requirement: Memory enable/disable toggle
The system SHALL provide an `enabled` configuration option (default: true) to enable or disable the entire memory module.

#### Scenario: Memory disabled
- **WHEN** the user sets `memory.enabled` to false
- **THEN** no memory entries are stored during sessions
- **THEN** memory tools are not available to the LLM
- **THEN** no `<memory_context>` block is injected into the system prompt

#### Scenario: Memory re-enabled
- **WHEN** the user sets `memory.enabled` back to true after having it disabled
- **THEN** lifecycle capture and memory tools resume normal operation

### Requirement: Configurable auto-store
The system SHALL provide an `autoStore` option (default: true) to enable or disable event-driven automatic memory capture.

#### Scenario: Auto-store disabled
- **WHEN** the user disables `autoStore` in the memory configuration
- **THEN** session content is not automatically stored on events
- **THEN** the LLM can still manually store memories via the `memory_store` tool

### Requirement: Configurable auto-recall
The system SHALL provide an `autoRecall` option (default: true) to enable or disable automatic memory injection into the system prompt.

#### Scenario: Auto-recall disabled
- **WHEN** the user disables `autoRecall`
- **THEN** no `<memory_context>` block is injected into the system prompt
- **THEN** the LLM can still manually search memories via the `memory_search` tool

### Requirement: Configurable recall limit
The system SHALL provide a `recallLimit` option (default: 5) to set the maximum number of memories recalled per prompt.

#### Scenario: Recall limit applied
- **WHEN** the user sets `recallLimit` to 3
- **THEN** at most 3 memory entries are injected into the system prompt per prompt

#### Scenario: Default recall limit
- **WHEN** the user does not set `recallLimit`
- **THEN** the default limit of 5 entries is used

### Requirement: Configurable recall filtering
The system SHALL provide `recallMinScore` (default: 0.3) and `recallMaxChars` (default: 1200) options to filter and bound recalled memory content.

#### Scenario: Low-score memories filtered out
- **WHEN** a memory entry's relevance score is below `recallMinScore`
- **THEN** that entry is excluded from the `<memory_context>` block

#### Scenario: Recalled content truncated
- **WHEN** the total recalled content exceeds `recallMaxChars`
- **THEN** the content is truncated to fit within the limit

### Requirement: Configurable step throttle
The system SHALL provide a `storeInterval` option (default: 3) to throttle `session.next.step.ended` event storage.

#### Scenario: Step throttle applied
- **GIVEN** `storeInterval` is set to 3
- **WHEN** 3 consecutive `session.next.step.ended` events occur
- **THEN** only the 3rd event produces a memory entry
