import { describe, expect } from "bun:test"
import { Cause, Effect, Exit } from "effect"
import { createHash } from "node:crypto"
import path from "node:path"
import { LayerNode } from "@opencode-ai/core/effect/layer-node"
import { FSUtil } from "@opencode-ai/core/fs-util"
import * as Truncate from "@/tool/truncate"
import { Agent } from "@/agent/agent"
import { Tool, type Context } from "@/tool/tool"
import { HashlineEditTool } from "@/tool/hashline-edit"
import { MessageID, SessionID } from "@/session/schema"
import { testEffect } from "../lib/effect"
import { TestInstance } from "../fixture/fixture"

const it = testEffect(LayerNode.compile(LayerNode.group([FSUtil.node, Truncate.node, Agent.node])))

const lineHash = (line: string) => createHash("sha256").update(line).digest("hex").slice(0, 8)

const ctx: Context = {
  sessionID: SessionID.make("ses_hashline"),
  messageID: MessageID.make("msg_hashline"),
  callID: "call_hashline",
  agent: "build",
  abort: AbortSignal.any([]),
  messages: [],
  metadata: () => Effect.void,
  ask: () => Effect.void,
}

const exec = (args: { filePath: string; hash: string; newContent: string }) =>
  HashlineEditTool.pipe(Effect.flatMap(Tool.init), Effect.flatMap((tool) => tool.execute(args, ctx)))

describe("tool.hashline-edit", () => {
  it.instance("replaces a line matched by its content hash", () =>
    Effect.gen(function* () {
      const dir = (yield* TestInstance).directory
      const file = path.join(dir, "lines.txt")
      yield* Effect.promise(() => Bun.write(file, "alpha\nbeta\ngamma"))

      const result = yield* exec({ filePath: file, hash: lineHash("beta"), newContent: "BETA" })

      const updated = yield* Effect.promise(() => Bun.file(file).text())
      expect(updated).toBe("alpha\nBETA\ngamma")
      expect(result.metadata).toMatchObject({ filePath: file, line: 2 })
      expect(result.output).toContain("line 2")
    }),
  )

  it.instance("fails when no line matches the hash", () =>
    Effect.gen(function* () {
      const dir = (yield* TestInstance).directory
      const file = path.join(dir, "no-match.txt")
      yield* Effect.promise(() => Bun.write(file, "one\ntwo"))

      const exit = yield* exec({ filePath: file, hash: "deadbeef", newContent: "x" }).pipe(Effect.exit)

      expect(Exit.isFailure(exit)).toBe(true)
      if (Exit.isFailure(exit)) {
        const error = Cause.squash(exit.cause)
        expect(String(error)).toContain("deadbeef")
      }

      const unchanged = yield* Effect.promise(() => Bun.file(file).text())
      expect(unchanged).toBe("one\ntwo")
    }),
  )

  it.instance("resolves a relative path against the instance directory", () =>
    Effect.gen(function* () {
      const dir = (yield* TestInstance).directory
      yield* Effect.promise(() => Bun.write(path.join(dir, "rel.txt"), "first\nsecond"))

      yield* exec({ filePath: "rel.txt", hash: lineHash("second"), newContent: "SECOND" })

      const updated = yield* Effect.promise(() => Bun.file(path.join(dir, "rel.txt")).text())
      expect(updated).toBe("first\nSECOND")
    }),
  )

  it.instance("preserves other lines when editing a single line", () =>
    Effect.gen(function* () {
      const dir = (yield* TestInstance).directory
      const file = path.join(dir, "multi.txt")
      const original = "line0\nline1\nline2\nline3\nline4"
      yield* Effect.promise(() => Bun.write(file, original))

      yield* exec({ filePath: file, hash: lineHash("line2"), newContent: "CHANGED" })

      const updated = yield* Effect.promise(() => Bun.file(file).text())
      expect(updated).toBe("line0\nline1\nCHANGED\nline3\nline4")
    }),
  )
})
