import { describe, expect, test } from "bun:test"
import { Effect, Layer } from "effect"
import * as Truncate from "@/tool/truncate"
import { Agent } from "@/agent/agent"
import { Tool, type Context } from "@/tool/tool"
import { DebugTool } from "@/tool/debug"
import { Service as DebugSessionService } from "@/debug/dap"
import { MessageID, SessionID } from "@/session/schema"

const ctx: Context = {
  sessionID: SessionID.make("ses_debug_tool"),
  messageID: MessageID.make("msg_debug_tool"),
  callID: "call_debug",
  agent: "build",
  abort: AbortSignal.any([]),
  messages: [],
  metadata: () => Effect.void,
  ask: () => Effect.void,
}

type SessionStub = Partial<{
  start: (command: string, args: string[], cwd: string) => Effect.Effect<any, any>
  continue: (threadID: number) => Effect.Effect<any, any>
  next: (threadID: number) => Effect.Effect<any, any>
  stepIn: (threadID: number) => Effect.Effect<any, any>
  stepOut: (threadID: number) => Effect.Effect<any, any>
  stackTrace: (threadID: number) => Effect.Effect<any[], any>
  scopes: (frameID: number) => Effect.Effect<any[], any>
  variables: (ref: number) => Effect.Effect<any[], any>
  threads: () => Effect.Effect<any[], any>
  setBreakpoints: (file: string, lines: number[]) => Effect.Effect<any[], any>
  stop: () => Effect.Effect<any, any>
  takeEvent: () => Effect.Effect<any, any>
}>

function harness(session: SessionStub) {
  return Layer.mergeAll(
    Layer.mock(Truncate.Service, {
      output: (text: string) => Effect.succeed({ content: text, truncated: false as const }),
    }),
    Layer.mock(Agent.Service, {
      get: () => Effect.succeed({ name: "build", permission: [] } as any),
    }),
    Layer.mock(DebugSessionService, session as any),
  )
}

function run(args: { action: string; command: string; file: string; line: number }, session: SessionStub) {
  return Effect.runPromise(
    DebugTool.pipe(
      Effect.flatMap(Tool.init),
      Effect.flatMap((tool) => tool.execute(args as any, ctx)),
      Effect.provide(harness(session)),
    ),
  )
}

const FULL_ARGS = { command: "", file: "", line: 0 }

describe("tool.debug", () => {
  test("start launches the debug session with the given command", async () => {
    let captured: { command: string; args: string[]; cwd: string } | null = null
    const result = await run(
      { action: "start", command: "node debug.js", file: "", line: 0 },
      {
        start: (command, args, cwd) => Effect.sync(() => { captured = { command, args, cwd } }),
      },
    )
    expect(result.title).toBe("debug-start")
    expect(result.output).toBe("Debug session started.")
    expect(captured).toMatchObject({ command: "node debug.js", args: ["--version"], cwd: "." })
  })

  test("continue resumes thread 1", async () => {
    const seen: { threadID: number } = { threadID: 0 }
    const result = await run(
      { action: "continue", ...FULL_ARGS },
      { continue: (threadID) => Effect.sync(() => { seen.threadID = threadID }) },
    )
    expect(result.title).toBe("debug-continue")
    expect(seen.threadID).toBe(1)
  })

  test("stack reports the frame count and summary", async () => {
    const result = await run(
      { action: "stack", ...FULL_ARGS },
      { stackTrace: () => Effect.succeed([{ id: 1, name: "main", line: 5, column: 1 }]) },
    )
    expect(result.title).toBe("debug-stack")
    expect(result.metadata).toMatchObject({ frames: 1 })
    expect(result.output).toContain("main:5")
  })

  test("stack shows (empty) when there are no frames", async () => {
    const result = await run(
      { action: "stack", ...FULL_ARGS },
      { stackTrace: () => Effect.succeed([]) },
    )
    expect(result.output).toBe("(empty)")
  })

  test("scopes lists scope names", async () => {
    const result = await run(
      { action: "scopes", ...FULL_ARGS },
      { scopes: () => Effect.succeed([{ name: "Locals", variablesReference: 1 }]) },
    )
    expect(result.title).toBe("debug-scopes")
    expect(result.output).toContain("Locals")
  })

  test("variables lists name and value pairs", async () => {
    const result = await run(
      { action: "variables", ...FULL_ARGS },
      { variables: () => Effect.succeed([{ name: "x", value: "42", type: "int" }]) },
    )
    expect(result.title).toBe("debug-variables")
    expect(result.output).toContain("x = 42")
  })

  test("breakpoint sets and reports verification status", async () => {
    const result = await run(
      { action: "breakpoint", command: "", file: "/tmp/a.ts", line: 12 },
      { setBreakpoints: () => Effect.succeed([{ id: 9, line: 12, verified: true }]) },
    )
    expect(result.title).toBe("debug-breakpoint")
    expect(result.output).toContain("L12")
    expect(result.output).toContain("✓")
  })

  test("returns a debug error result when the underlying session fails", async () => {
    const result = await run(
      { action: "continue", ...FULL_ARGS },
      { continue: () => Effect.fail(new Error("not started")) },
    )
    expect(result.title).toBe("debug error")
    expect(result.output).toContain("not started")
  })
})
