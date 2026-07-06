import { tool } from "@opencode-ai/plugin/tool"
import type { MemOSAdapter } from "./adapter.js"

export function createTools(adapter: MemOSAdapter) {
  const memory_search = tool({
    description: "Search across past conversations, decisions, and preferences using semantic memory",
    args: {
      query: tool.schema.string().describe("Natural language search query for relevant memories"),
      maxResults: tool.schema.number().optional().describe("Maximum results (default 10, max 25)"),
    },
    async execute(args) {
      const memories = await adapter.search(args.query)
      const results = memories.slice(0, args.maxResults ?? 10)
      return {
        output: results.length > 0
          ? results.map((m, i) => `${i + 1}. [${m.type}] ${m.content}`).join("\n")
          : "No relevant memories found.",
      }
    },
  })

  const memory_store = tool({
    description: "Store a notable piece of information into long-term memory for future recall",
    args: {
      content: tool.schema.string().describe("Content to memorize"),
      type: tool.schema.enum(["trace", "policy", "world_model", "skill"]).describe("Type of memory to store"),
      tags: tool.schema.array(tool.schema.string()).optional().describe("Optional tags for categorization"),
    },
    async execute(args) {
      await adapter.store({
        content: args.content,
        type: args.type,
        metadata: args.tags ? { tags: args.tags.join(",") } : undefined,
      })
      return { output: "Memory stored successfully." }
    },
  })

  return { memory_search, memory_store }
}