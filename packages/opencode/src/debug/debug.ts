import { Context, Effect, Ref } from "effect"
import { ChildProcess } from "effect/unstable/process"
import { ChildProcessSpawner, type ChildProcessHandle } from "effect/unstable/process/ChildProcessSpawner"

export interface DebugAdapter {
  name: string
  language: string
  launchCommand: string
  launchArgs: string[]
  initialArgs: Record<string, unknown>
  launchArgsForProgram: (program: string, args: string[], cwd: string) => Record<string, unknown>
}

interface DAPResponse {
  seq: number
  type: "response"
  request_seq: number
  success: boolean
  command: string
  body?: Record<string, unknown>
  message?: string
}

interface DAPEvent {
  seq: number
  type: "event"
  event: string
  body?: Record<string, unknown>
}

const encoder = new TextEncoder()
const decoder = new TextDecoder()

function encodeMessage(msg: object): Uint8Array {
  const body = JSON.stringify(msg)
  return encoder.encode(`Content-Length: ${Buffer.byteLength(body, "utf-8")}\r\n\r\n${body}`)
}

interface SessionState {
  process: ChildProcessHandle
  nextSeq: number
  pending: Map<number, (resp: DAPResponse) => void>
  eventHandlers: Set<(event: DAPEvent) => void>
}

function sendRequest(state: Ref.Ref<SessionState>, command: string, args?: Record<string, unknown>) {
  return Effect.gen(function* () {
    const s = yield* Ref.get(state)
    const seq = s.nextSeq
    yield* Ref.update(state, (s) => ({ ...s, nextSeq: s.nextSeq + 1 }))
    const msg = { seq, type: "request", command, arguments: args }
    yield* Effect.promise(() => {
      const writer = s.process.stdin.getWriter()
      return writer.write(encodeMessage(msg)).then(() => writer.releaseLock())
    })
    return yield* Effect.async<DAPResponse>((resume) => {
      Ref.update(state, (s) => {
        s.pending.set(seq, resume)
        return s
      }).pipe(Effect.runFork)
    })
  })
}

function readLoop(state: Ref.Ref<SessionState>) {
  return Effect.gen(function* () {
    const s = yield* Ref.get(state)
    const reader = s.process.stdout.getReader()
    let buffer = ""
    let contentLength = 0
    let inHeaders = true

    while (true) {
      const { done, value } = yield* Effect.promise(() => reader.read())
      if (done) break
      buffer += decoder.decode(value, { stream: true })

      while (buffer.length > 0) {
        if (inHeaders) {
          const idx = buffer.indexOf("\r\n\r\n")
          if (idx === -1) break
          const m = buffer.slice(0, idx).match(/Content-Length:\s*(\d+)/i)
          if (!m) { buffer = buffer.slice(idx + 4); continue }
          contentLength = parseInt(m[1], 10)
          buffer = buffer.slice(idx + 4)
          inHeaders = false
        }
        if (Buffer.byteLength(buffer, "utf-8") < contentLength) break
        const raw = buffer.slice(0, contentLength)
        buffer = buffer.slice(contentLength)
        inHeaders = true
        contentLength = 0

        let msg: any
        try { msg = JSON.parse(raw) } catch { continue }
        if (msg.type === "response") {
          const s2 = yield* Ref.get(state)
          const cb = s2.pending.get(msg.request_seq)
          if (cb) { s2.pending.delete(msg.request_seq); cb(msg) }
        } else if (msg.type === "event") {
          const s2 = yield* Ref.get(state)
          for (const handler of s2.eventHandlers) handler(msg)
        }
      }
    }
    reader.releaseLock()
  })
}

export function startSession(adapter: DebugAdapter, program: string, args: string[], cwd: string) {
  return Effect.gen(function* () {
    const spawner = yield* ChildProcessSpawner
    const handle = yield* spawner.spawn(
      ChildProcess.make(adapter.launchCommand, adapter.launchArgs, {
        cwd,
        stdio: ["pipe", "pipe", "pipe"],
      }),
    )
    const state = yield* Ref.make<SessionState>({
      process: handle,
      nextSeq: 1,
      pending: new Map(),
      eventHandlers: new Set(),
    })
    yield* Effect.forkScoped(readLoop(state))
    const initResp = yield* sendRequest(state, "initialize", adapter.initialArgs)
    if (!initResp.success) return yield* Effect.fail(new Error(`initialize failed: ${initResp.message}`))
    yield* sendRequest(state, "launch", adapter.launchArgsForProgram(program, args, cwd))
    yield* sendRequest(state, "configurationDone")
    return state
  })
}

export function setBreakpoints(state: Ref.Ref<SessionState>, file: string, lines: number[]) {
  return sendRequest(state, "setBreakpoints", {
    source: { path: file },
    breakpoints: lines.map((l) => ({ line: l })),
  })
}

export function continue_(state: Ref.Ref<SessionState>, threadId: number) {
  return sendRequest(state, "continue", { threadId })
}

export function next_(state: Ref.Ref<SessionState>, threadId: number) {
  return sendRequest(state, "next", { threadId })
}

export function stepIn(state: Ref.Ref<SessionState>, threadId: number) {
  return sendRequest(state, "stepIn", { threadId })
}

export function stepOut(state: Ref.Ref<SessionState>, threadId: number) {
  return sendRequest(state, "stepOut", { threadId })
}

export function stackTrace(state: Ref.Ref<SessionState>, threadId: number) {
  return sendRequest(state, "stackTrace", { threadId, startFrame: 0, levels: 20 })
}

export function scopes(state: Ref.Ref<SessionState>, frameId: number) {
  return sendRequest(state, "scopes", { frameId })
}

export function variables(state: Ref.Ref<SessionState>, variablesReference: number) {
  return sendRequest(state, "variables", { variablesReference })
}

export function disconnect_(state: Ref.Ref<SessionState>) {
  return Effect.gen(function* () {
    yield* sendRequest(state, "disconnect").pipe(Effect.catch(() => Effect.void))
    const s = yield* Ref.get(state)
    yield* s.process.kill().pipe(Effect.catch(() => Effect.void))
  })
}

export function stoppedEvent(state: Ref.Ref<SessionState>): Effect.Effect<DAPEvent> {
  return Effect.async<DAPEvent>((resume) => {
    const handler = (event: DAPEvent) => {
      if (event.event === "stopped") {
        Ref.update(state, (s) => {
          s.eventHandlers.delete(handler)
          return s
        }).pipe(Effect.runFork)
        resume(Effect.succeed(event))
      }
    }
    Ref.update(state, (s) => {
      s.eventHandlers.add(handler)
      return s
    }).pipe(Effect.runFork)
  })
}

export interface Interface {
  readonly debug: (params: {
    action: string
    program?: string
    language?: string
    cwd?: string
    args?: string[]
    file?: string
    line?: number
    threadId?: number
    frameId?: number
    variablesReference?: number
  }) => Effect.Effect<unknown>
}

export class Service extends Context.Service<Service, Interface>()("@opencode/Debug") {}

export * as Debug from "./debug"