# @memtensor/memos-opencode-plugin

MemOS persistent memory plugin for OpenCode — auto-capture, semantic recall, cross-session memory.

## Installation

```json
// opencode.json
{
  "plugin": ["@memtensor/memos-opencode-plugin"]
}
```

## Configuration

Set environment variables or configure via plugin options:

- `MEMOS_API_KEY` — your MemOS API key
- `MEMOS_BASE_URL` — MemOS API base URL (default: `https://memos.memtensor.cn/api/openmem/v1`)

## Hooks

| Hook | Trigger | Action |
|------|---------|--------|
| `session.created` | New session starts | Auto-recall relevant memories, inject into system prompt |
| `session.compacted` | Session is compacted | Auto-retain session content into long-term memory |
| `experimental.chat.system.transform` | Before model invocation | Inject recalled memories into system context |

## Tools

| Tool | Description |
|------|-------------|
| `memory_search` | Semantic search across past conversations and preferences |
| `memory_store` | Store a notable piece of information into long-term memory |
