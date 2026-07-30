## ADDED Requirements

### Requirement: Event-driven memory capture
The system SHALL listen to EventV2 events (`session.next.tool.success`, `session.next.compaction.ended`, `session.next.step.ended`) and store meaningful content to VectorStore via the lifecycle listener.

#### Scenario: Tool success triggers memory storage
- **WHEN** a `session.next.tool.success` event is published
- **THEN** the system extracts the tool result (title + output, truncated to 500 chars) and stores it as a memory entry with type "action"
- **THEN** the stored memory is retrievable via VectorStore search

#### Scenario: Compaction ended triggers memory storage
- **WHEN** a `session.next.compaction.ended` event is published
- **THEN** the system stores the compaction summary text as a memory entry with type "summary"

#### Scenario: Empty or meaningless content produces no memory
- **WHEN** an event carries no meaningful content (e.g. empty tool output)
- **THEN** the system does not store a memory entry

### Requirement: Step.Ended throttling
The system SHALL throttle `session.next.step.ended` events by `storeInterval` (default: 3) to prevent noise — only every Nth step event produces a memory entry.

#### Scenario: Step events throttled by storeInterval
- **GIVEN** storeInterval is set to 3
- **WHEN** 3 consecutive `session.next.step.ended` events occur
- **THEN** only the 3rd event produces a memory entry (type "reasoning")

### Requirement: Fail-open storage
Memory storage failures SHALL NOT break the event flow or session operation.

#### Scenario: Storage failure does not block events
- **WHEN** VectorStore.store() fails
- **THEN** the error is swallowed and the event flow continues uninterrupted

### Requirement: Per-prompt memory recall
The system SHALL search VectorStore for relevant memories on every prompt and inject matching entries into SystemPrompt.environment() as a `<memory_context>` block.

#### Scenario: Relevant memories injected into system prompt
- **WHEN** a prompt is sent to the model
- **THEN** the system searches VectorStore for memories relevant to the session context
- **THEN** matching memories (score >= recallMinScore, up to recallLimit) are included in the system prompt as context

#### Scenario: No relevant memories found
- **WHEN** a prompt is sent and VectorStore returns no relevant matches
- **THEN** the system proceeds without memory context

### Requirement: Memory deduplication
The system SHALL avoid storing duplicate or near-identical memory entries for the same conversation context.

#### Scenario: Duplicate content not stored
- **WHEN** the same content is about to be stored and a near-identical entry already exists (score > 0.95)
- **THEN** the system skips the storage

### Requirement: Per-session memory tagging
Stored memory entries SHALL include the session ID and type metadata for filtered retrieval.

#### Scenario: Memory tagged with session metadata
- **WHEN** an event triggers memory storage
- **THEN** the memory entry contains the session ID and a type tag reflecting the source event type
