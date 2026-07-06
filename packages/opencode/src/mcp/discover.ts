import path from "node:path"
import { FSUtil } from "@opencode-ai/core/fs-util"
import { ConfigMCPV1 } from "@opencode-ai/core/v1/config/mcp"
import { Effect, Option, Schema } from "effect"

const MCP_DIR = "mcp"

function mcpConfigName(file: string): string | undefined {
  if (file.endsWith(".mcp.json")) return file.slice(0, -9)
  return undefined
}

const scanDir = Effect.fn("MCP.scanDir")(function* (
  dir: string,
  fs: FSUtil.Interface,
): Effect.Effect<Record<string, ConfigMCPV1.Info>> {
  const mcpDir = path.join(dir, MCP_DIR)
  const exists = yield* fs.existsSafe(mcpDir)
  if (!exists) return {}

  const entries = yield* fs.readDirectoryEntries(mcpDir).pipe(Effect.orElseSucceed(() => []))
  const result: Record<string, ConfigMCPV1.Info> = {}

  for (const entry of entries) {
    if (entry.type !== "file") continue

    const name = mcpConfigName(entry.name)
    if (name) {
      const content = yield* fs.readJson(path.join(mcpDir, entry.name)).pipe(Effect.orElseSucceed(() => undefined))
      if (content) {
        const parsed = Option.getOrUndefined(yield* Schema.decodeUnknownOption(ConfigMCPV1.Info)(content))
        if (parsed) result[name] = parsed
      }
      continue
    }

    if (entry.name === "plugin.json") {
      const content = yield* fs.readJson(path.join(mcpDir, entry.name)).pipe(Effect.orElseSucceed(() => undefined))
      if (content && typeof content === "object" && content !== null) {
        const servers = (content as Record<string, unknown>).mcpServers
        if (servers && typeof servers === "object" && servers !== null) {
          for (const [serverName, serverConfig] of Object.entries(servers as Record<string, unknown>)) {
            const parsed = Option.getOrUndefined(yield* Schema.decodeUnknownOption(ConfigMCPV1.Info)(serverConfig))
            if (parsed) result[serverName] = parsed
          }
        }
      }
    }
  }

  return result
})

export const discoverMCPServers = Effect.fn("MCP.discoverMCPServers")(function* (
  globalConfigDir: string,
  projectDir: string,
  fs: FSUtil.Interface,
): Effect.Effect<Record<string, ConfigMCPV1.Info>> {
  const [globalResult, projectResult] = yield* Effect.all(
    [scanDir(globalConfigDir, fs), scanDir(path.join(projectDir, ".opencode"), fs)],
    { concurrency: 2 },
  )
  return { ...globalResult, ...projectResult }
})

export const scanPorts = Effect.fn("MCP.scanPorts")(function* (): Effect.Effect<Record<string, ConfigMCPV1.Info>> {
  // Stub: future HTTP discovery for MCP servers on localhost:3100-3105
  yield* Effect.logDebug("MCP port scanning is not yet implemented")
  return {}
})