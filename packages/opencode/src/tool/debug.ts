import { Effect, Schema } from "effect"
import * as Tool from "./tool"
import { Service as DebugSessionService } from "../debug/dap"

const DESCRIPTION = `Debug programs using the Debug Adapter Protocol. Use the action parameter to:
- start: Launch a debug adapter (set command)
- continue: Continue a paused thread
- stack: Get call stack  
- scopes: Get variable scopes
- variables: Get variables
- breakpoint: Set a breakpoint (set file, line)`

const DebugParameters = Schema.Struct({
  action: Schema.String.annotate({ description: "Action: start, continue, stack, scopes, variables, breakpoint" }),
  command: Schema.String.annotate({ description: "Debug adapter command (for start)" }),
  file: Schema.String.annotate({ description: "File path (for breakpoint)" }),
  line: Schema.Int.annotate({ description: "Line number (for breakpoint)" }),
})

export const DebugTool = Tool.define(
  "debug",
  Effect.gen(function* () {
    const session = yield* DebugSessionService
    return {
      description: DESCRIPTION,
      parameters: DebugParameters,
      execute: (args: Schema.Schema.Type<typeof DebugParameters>, ctx: Tool.Context) =>
        Effect.gen(function* () {
          if (args.action === "start") {
            yield* session.start(args.command, ["--version"], ".")
            return { title: "debug-start", metadata: {}, output: "Debug session started." }
          }
          if (args.action === "continue") {
            yield* session.continue(1)
            return { title: "debug-continue", metadata: {}, output: "Continued." }
          }
          if (args.action === "stack") {
            const frames = yield* session.stackTrace(1)
            return { title: "debug-stack", metadata: { frames: frames.length }, output: frames.map((f) => `#${f.id} ${f.name}:${f.line}`).join("\n") || "(empty)" }
          }
          if (args.action === "scopes") {
            const scopes = yield* session.scopes(0)
            return { title: "debug-scopes", metadata: {}, output: scopes.map((s) => `${s.name}`).join("\n") || "(none)" }
          }
          if (args.action === "variables") {
            const vars = yield* session.variables(0)
            return { title: "debug-variables", metadata: {}, output: vars.map((v) => `${v.name} = ${v.value}`).join("\n") || "(none)" }
          }
          if (args.action === "breakpoint") {
            const bps = yield* session.setBreakpoints(args.file, [args.line])
            return { title: "debug-breakpoint", metadata: {}, output: bps.map((bp) => `ID ${bp.id} L${bp.line} ${bp.verified ? "✓" : "✗"}`).join("\n") }
          }
          return { title: "debug", metadata: {}, output: "Done." }
        }).pipe(Effect.catch((e) => Effect.succeed({ title: "debug error", metadata: {}, output: String(e) }))),
    }
  }),
)
