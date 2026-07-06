import type { Plugin, Hooks } from "@opencode-ai/plugin"
import { MemOSAdapter } from "./adapter.js"
import { createTools } from "./tools.js"

const server: Plugin = async (input, options) => {
  const basePath = (options?.basePath as string) ?? "http://localhost:5230"
  const adapter = new MemOSAdapter({ basePath })

  const recalled = new Map<string, string[]>()

  const hooks: Hooks = {
    tool: createTools(adapter),

    event: async ({ event }) => {
      if (event.type === "session.created") {
        const sessionID = event.properties.info.id
        const memories = await adapter.recall(sessionID)
        if (memories.length > 0) {
          recalled.set(sessionID, memories.map((m) => m.content))
        }
      }

      if (event.type === "session.compacted") {
        const { sessionID } = event.properties
        await adapter.retain(sessionID, `session ${sessionID} compacted`, "trace")
      }
    },

    "experimental.chat.system.transform": async (input, output) => {
      const sessionID = input.sessionID
      if (!sessionID) return
      const memories = recalled.get(sessionID)
      if (memories && memories.length > 0) {
        output.system = [...output.system, `## Relevant Memories\n${memories.join("\n")}`]
      }
    },
  }

  return hooks
}

export { server, MemOSAdapter }