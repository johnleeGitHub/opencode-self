import { describe, expect } from "bun:test"
import { Effect } from "effect"
import path from "node:path"
import { discover } from "@/mcp/discover"
import { it } from "../lib/effect"
import { TestInstance } from "../fixture/fixture"

const unique = () => "discover-" + Math.random().toString(36).slice(2)

const writeMcp = (dir: string, name: string, content: string) =>
  Effect.promise(() => Bun.write(path.join(dir, ".opencode", "mcp", name + ".json"), content))

describe("mcp.discover", () => {
  it.instance("discovers local MCP configs from the workspace mcp dir", () =>
    Effect.gen(function* () {
      const dir = (yield* TestInstance).directory
      const name = unique()
      yield* writeMcp(dir, name, JSON.stringify({ type: "local", command: ["node", "server.js"] }))
      const results = yield* discover(dir)
      expect(results[name]).toMatchObject({ type: "local", command: ["node", "server.js"] })
    }),
  )

  it.instance("merges environment and cwd fields from discovered configs", () =>
    Effect.gen(function* () {
      const dir = (yield* TestInstance).directory
      const name = unique()
      yield* writeMcp(dir, name, JSON.stringify({ type: "local", command: ["npx", "mcp"], cwd: "/tmp", environment: { FOO: "bar" } }))
      const results = yield* discover(dir)
      expect(results[name]).toMatchObject({ type: "local", command: ["npx", "mcp"], cwd: "/tmp", environment: { FOO: "bar" } })
    }),
  )

  it.instance("skips non-json files", () =>
    Effect.gen(function* () {
      const dir = (yield* TestInstance).directory
      const name = unique()
      yield* writeMcp(dir, name, JSON.stringify({ type: "local", command: ["node"] }))
      yield* Effect.promise(() => Bun.write(path.join(dir, ".opencode", "mcp", "notes.txt"), "ignore me"))
      const results = yield* discover(dir)
      expect(Object.keys(results)).not.toContain("notes")
      expect(results[name]).toBeDefined()
    }),
  )

  it.instance("skips empty json files", () =>
    Effect.gen(function* () {
      const dir = (yield* TestInstance).directory
      const name = unique()
      yield* writeMcp(dir, name, JSON.stringify({ type: "local", command: ["node"] }))
      yield* Effect.promise(() => Bun.write(path.join(dir, ".opencode", "mcp", "empty.json"), ""))
      const results = yield* discover(dir)
      expect(Object.keys(results)).not.toContain("empty")
      expect(results[name]).toBeDefined()
    }),
  )

  it.instance("ignores entries that do not match the local MCP schema", () =>
    Effect.gen(function* () {
      const dir = (yield* TestInstance).directory
      const name = unique()
      yield* writeMcp(dir, name, JSON.stringify({ type: "remote", url: "http://example.com" }))
      const results = yield* discover(dir)
      expect(results[name]).toBeUndefined()
    }),
  )

  it.instance("returns a record without throwing when the workspace has no mcp dir", () =>
    Effect.gen(function* () {
      const dir = (yield* TestInstance).directory
      const results = yield* discover(dir)
      expect(typeof results).toBe("object")
      expect(results).not.toBeNull()
    }),
  )
})
