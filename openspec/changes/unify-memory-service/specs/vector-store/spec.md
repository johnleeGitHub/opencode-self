## ADDED Requirements

### Requirement: VectorStore stores memory entries
The system SHALL persist memory entries with content, type, tags, session_id, and timestamp to a local SQLite database.

#### Scenario: Store a new memory entry
- **WHEN** a caller invokes `store` with valid content
- **THEN** the entry is persisted to `vectors.db` and a unique UUID is returned

#### Scenario: Store with optional metadata
- **WHEN** a caller invokes `store` with content, type, tags, and session_id
- **THEN** all metadata fields are persisted alongside the content

### Requirement: VectorStore searches memory entries
The system SHALL search stored memory entries using a three-tier fallback strategy: Ollama embedding similarity, FTS5 full-text search, then TF-IDF cosine similarity.

#### Scenario: Search with Ollama embeddings available
- **WHEN** Ollama server is running and `search` is called with a query
- **THEN** entries are ranked by cosine similarity to the query embedding and returned sorted by score descending

#### Scenario: Search falls back to FTS5
- **WHEN** Ollama is unavailable but FTS5 index exists
- **THEN** results are returned from FTS5 full-text search ranked by relevance

#### Scenario: Search falls back to TF-IDF
- **WHEN** neither Ollama nor FTS5 return results
- **THEN** results are returned using TF-IDF vector cosine similarity

### Requirement: VectorStore removes memory entries
The system SHALL delete a memory entry by its unique ID.

#### Scenario: Remove existing entry
- **WHEN** `remove` is called with a valid entry ID
- **THEN** the entry is deleted from the database and subsequent searches do not return it

### Requirement: VectorStore is registered in AppRuntime
The system SHALL register the VectorStore Service and Layer in the AppLayer so it is available to all Effect consumers.

#### Scenario: VectorStore node is in AppLayer
- **WHEN** the application runtime initializes
- **THEN** VectorStore is available as a depended-upon service in the AppLayer dependency graph

### Requirement: /learn uses VectorStore instead of inline SQLite
The `/learn` command SHALL retrieve memory entries via VectorStore.search() instead of embedding raw SQLite queries in the LLM prompt. The handler SHALL pre-retrieve recent session summaries server-side (via Session/Database services) and prior memory entries via VectorStore, injecting both into the prompt template. The LLM SHALL NOT generate inline SQL. `/learn` SHALL NOT store into VectorStore in this change (store-side is out of scope).

#### Scenario: /learn retrieves from VectorStore
- **WHEN** a user runs `/learn`
- **THEN** the prompt template receives pre-retrieved VectorStore entries rather than a database path for inline SQL queries

#### Scenario: /learn pre-retrieves session history server-side
- **WHEN** a user runs `/learn`
- **THEN** the handler fetches recent session summaries via Session.list() server-side and injects them into the prompt template
- **AND** the LLM does not generate or execute inline SQLite queries

#### Scenario: /learn does not store into VectorStore
- **WHEN** a user runs `/learn`
- **THEN** VectorStore.store() is not called by the /learn handler (store-side is a future enhancement, out of scope)

### Requirement: MemOS plugin is removed
The `packages/memos-opencode-plugin/` directory and its dependencies SHALL be deleted.

#### Scenario: MemOS plugin directory removed
- **WHEN** the change is applied
- **THEN** `packages/memos-opencode-plugin/` no longer exists in the repository