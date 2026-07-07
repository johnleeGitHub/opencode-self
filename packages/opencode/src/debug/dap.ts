import { Context, Effect, Layer, Queue, Schema, Option } from "effect"
import { spawn } from "node:child_process"
import { createMessageConnection, StreamMessageReader, StreamMessageWriter } from "vscode-jsonrpc/node"
import { makeGlobalNode } from "@opencode-ai/core/effect/app-node"

export class DebugError extends Schema.TaggedErrorClass<DebugError>()("DebugError", {
  message: Schema.String,
}) {}

export interface StackFrame {
  readonly id: number
  readonly name: string
  readonly line: number
  readonly column: number
  readonly source?: { path: string; name: string }
}

export interface Variable {
  readonly name: string
  readonly value: string
  readonly type: string
}

export interface Thread {
  readonly id: number
  readonly name: string
}

export interface Breakpoint {
  readonly id: number
  readonly line: number
  readonly verified: boolean
}

export type DebugEvent =
  | { _tag: "stopped"; reason: string; threadID: number }
  | { _tag: "exited"; exitCode: number }
  | { _tag: "output"; category: string; output: string }

export interface DebugSession {
  readonly start: (command: string, args: string[], cwd: string) => Effect.Effect<void, DebugError>
  readonly stop: () => Effect.Effect<void>
  readonly setBreakpoints: (file: string, lines: number[]) => Effect.Effect<Breakpoint[], DebugError>
  readonly continue: (threadID: number) => Effect.Effect<void, DebugError>
  readonly next: (threadID: number) => Effect.Effect<void, DebugError>
  readonly stepIn: (threadID: number) => Effect.Effect<void, DebugError>
  readonly stepOut: (threadID: number) => Effect.Effect<void, DebugError>
  readonly stackTrace: (threadID: number) => Effect.Effect<StackFrame[], DebugError>
  readonly scopes: (frameID: number) => Effect.Effect<{ name: string; variablesReference: number }[], DebugError>
  readonly variables: (variablesReference: number) => Effect.Effect<Variable[], DebugError>
  readonly threads: () => Effect.Effect<Thread[], DebugError>
  readonly takeEvent: () => Effect.Effect<Option.Option<DebugEvent>>
}

export class Service extends Context.Service<Service, DebugSession>()("@opencode/DebugSession") {}

export const layer = Layer.effect(
  Service,
  Effect.gen(function* () {
    let conn: ReturnType<typeof createMessageConnection> | undefined
    let proc: ReturnType<typeof spawn> | undefined
    let seq = 1

    const eventQueue = yield* Queue.unbounded<DebugEvent>()

    const request = (method: string, params?: unknown) =>
      Effect.tryPromise({
        try: async () => {
          if (!conn) throw new DebugError({ message: "Debug session not started" })
          return conn.sendRequest(method, params, seq++, 30_000)
        },
        catch: (e) => new DebugError({ message: String(e) }),
      })

    return Service.of({
      start: (command, args, cwd) =>
        Effect.try({
          try: () => {
            proc = spawn(command, args, { cwd, stdio: ["pipe", "pipe", "pipe"] })
            conn = createMessageConnection(
              new StreamMessageReader(proc.stdout!),
              new StreamMessageWriter(proc.stdin!),
            )
            conn.listen()
            conn.onNotification("event", (body: any) => {
              const e =
                body.event === "stopped"
                  ? { _tag: "stopped" as const, reason: body.body?.reason ?? "unknown", threadID: body.body?.threadId ?? 0 }
                  : body.event === "exited"
                    ? { _tag: "exited" as const, exitCode: body.body?.exitCode ?? 0 }
                    : body.event === "output"
                      ? { _tag: "output" as const, category: body.body?.category ?? "console", output: body.body?.output ?? "" }
                      : undefined
              if (e) Effect.runFork(Queue.offer(eventQueue, e))
            })
          },
          catch: (e) => new DebugError({ message: String(e) }),
        }).pipe(
          Effect.andThen(request("initialize", { clientID: "opencode", adapterID: "dap", supportsVariableType: true })),
          Effect.andThen(request("launch", { program: args[args.length - 1], cwd, noDebug: false })),
          Effect.andThen(request("configurationDone")),
          Effect.asVoid,
        ),

      stop: () =>
        Effect.sync(() => {
          if (conn) conn.dispose()
          if (proc) { proc.kill(); proc = undefined; conn = undefined }
        }),

      setBreakpoints: (file, lines) =>
        request("setBreakpoints", {
          source: { path: file }, breakpoints: lines.map((l) => ({ line: l })),
        }).pipe(
          Effect.map((r: any) => (r.breakpoints ?? []).map((bp: any) => ({ id: bp.id, line: bp.line, verified: bp.verified }))),
          Effect.mapError((e) => new DebugError({ message: String(e) })),
        ),

      continue: (threadID) => request("continue", { threadId: threadID }).pipe(Effect.asVoid, Effect.mapError((e) => new DebugError({ message: String(e) }))),

      next: (threadID) => request("next", { threadId: threadID }).pipe(Effect.asVoid, Effect.mapError((e) => new DebugError({ message: String(e) }))),

      stepIn: (threadID) => request("stepIn", { threadId: threadID }).pipe(Effect.asVoid, Effect.mapError((e) => new DebugError({ message: String(e) }))),

      stepOut: (threadID) => request("stepOut", { threadId: threadID }).pipe(Effect.asVoid, Effect.mapError((e) => new DebugError({ message: String(e) }))),

      stackTrace: (threadID) =>
        request("stackTrace", { threadId: threadID }).pipe(
          Effect.map((r: any) => (r.stackFrames ?? []).map((f: any) => ({
            id: f.id, name: f.name, line: f.line, column: f.column,
            source: f.source ? { path: f.source.path ?? "", name: f.source.name ?? "" } : undefined,
          }))),
          Effect.mapError((e) => new DebugError({ message: String(e) })),
        ),

      scopes: (frameID) =>
        request("scopes", { frameId: frameID }).pipe(
          Effect.map((r: any) => (r.scopes ?? []).map((s: any) => ({ name: s.name, variablesReference: s.variablesReference }))),
          Effect.mapError((e) => new DebugError({ message: String(e) })),
        ),

      variables: (ref) =>
        request("variables", { variablesReference: ref }).pipe(
          Effect.map((r: any) => (r.variables ?? []).map((v: any) => ({ name: v.name, value: v.value, type: v.type ?? "" }))),
          Effect.mapError((e) => new DebugError({ message: String(e) })),
        ),

      threads: () =>
        request("threads").pipe(
          Effect.map((r: any) => (r.threads ?? []).map((t: any) => ({ id: t.id, name: t.name }))),
          Effect.mapError((e) => new DebugError({ message: String(e) })),
        ),

      takeEvent: () => Queue.poll(eventQueue),
    })
  }),
)
export const node = makeGlobalNode({ service: Service, layer, deps: [] })