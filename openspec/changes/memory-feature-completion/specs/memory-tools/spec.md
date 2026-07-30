## ADDED Requirements

### Requirement: Store memory tool
The system SHALL provide the LLM with a `memory_store` tool that accepts content, optional type, tags, and session_id, then calls VectorStore.store() and returns the new memory ID.

#### Scenario: LLM stores a memory
- **WHEN** the LLM calls the `memory_store` tool with content "remember that user prefers dark mode"
- **THEN** the entry is stored in VectorStore and the tool returns a unique memory ID

#### Scenario: Store with tags
- **WHEN** the LLM calls `memory_store` with content and tags "preferences,ui"
- **THEN** the entry is stored with the specified tags for filtered retrieval

### Requirement: Search memory tool
The system SHALL provide the LLM with a `memory_search` tool that accepts a query string and optional limit, calls VectorStore.search(), and returns matching memory entries ranked by relevance.

#### Scenario: LLM searches memories
- **WHEN** the LLM calls `memory_search` with query "user preferences"
- **THEN** the tool returns ranked memory entries matching the query

#### Scenario: Search with custom limit
- **WHEN** the LLM calls `memory_search` with query "project context" and limit 3
- **THEN** the tool returns at most 3 matching entries

### Requirement: Remove memory tool
The system SHALL provide the LLM with a `memory_remove` tool that accepts a memory ID and calls VectorStore.remove().

#### Scenario: LLM removes a memory
- **WHEN** the LLM calls `memory_remove` with a valid memory ID
- **THEN** the entry is removed from VectorStore
- **THEN** subsequent searches no longer return that entry

#### Scenario: Remove non-existent memory
- **WHEN** the LLM calls `memory_remove` with an invalid memory ID
- **THEN** the tool completes without error (no-op)

### Requirement: Tool registration
The three memory tools SHALL be registered in the tool registry alongside existing tools.

#### Scenario: Tools appear in tool list
- **WHEN** the system enumerates available tools
- **THEN** `memory_store`, `memory_search`, and `memory_remove` are included
