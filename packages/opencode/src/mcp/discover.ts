import { ConfigMCPV1 } from "@opencode-ai/core/v1/config/mcp"
import { Global } from "@opencode-ai/core/global"
import { Effect, Schema, Option } from "effect"
import path from "node:path"
import fs from "node:fs/promises"

const EntrySchema = ConfigMCPV1.Local

export const discover = (workspaceDir: string) =>
  Effect.tryPromise({
    try: async () => {
      const dirs = [
        path.join(workspaceDir, ".opencode", "mcp"),
        path.join(Global.Path.config, "mcp"),
      ]

      const results: Record<string, ConfigMCPV1.Local> = {}

      for (const dir of dirs) {
        try {
          const entries = await fs.readdir(dir, { withFileTypes: true })
          for (const entry of entries) {
            if (!entry.isFile() || !entry.name.endsWith(".json")) continue
            const name = entry.name.slice(0, -5)
            if (!name) continue

            const content = await fs.readFile(path.join(dir, entry.name), "utf-8")
            if (!content) continue

            const decoded = Schema.decodeUnknownOption(EntrySchema)(JSON.parse(content))
            if (Option.isSome(decoded)) results[name] = decoded.value
          }
        } catch {
          // directory doesn't exist or not readable - skip
        }
      }

      return results
    },
    catch: () => ({} as Record<string, ConfigMCPV1.Local>),
  })
