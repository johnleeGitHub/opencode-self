import { describe, expect } from "bun:test"
import { Cause, Effect, Exit, Option } from "effect"
import { LayerNode } from "@opencode-ai/core/effect/layer-node"
import { Service as DebugSessionService, node as DebugNode, DebugError } from "@/debug/dap"
import { testEffect } from "../lib/effect"

const it = testEffect(LayerNode.compile(DebugNode))

const failure = <A, E>(effect: Effect.Effect<A, E>) =>
  Effect.gen(function* () {
    const exit = yield* effect.pipe(Effect.exit)
    if (Exit.isSuccess(exit)) throw new Error("expected the effect to fail")
    return Cause.squash(exit.cause)
  })

describe("DebugSession (DAP)", () => {
  it.live("takeEvent returns none when no events have arrived", () =>
    Effect.gen(function* () {
      const session = yield* DebugSessionService
      const event = yield* session.takeEvent()
      expect(Option.isNone(event)).toBe(true)
    }),
  )

  it.live("rejects setBreakpoints before the session starts", () =>
    Effect.gen(function* () {
      const session = yield* DebugSessionService
      const error = yield* failure(session.setBreakpoints("/tmp/dap-target.ts", [1]))
      expect(error).toBeInstanceOf(DebugError)
    }),
  )

  it.live("rejects stackTrace before the session starts", () =>
    Effect.gen(function* () {
      const session = yield* DebugSessionService
      const error = yield* failure(session.stackTrace(1))
      expect(error).toBeInstanceOf(DebugError)
    }),
  )

  it.live("rejects threads before the session starts", () =>
    Effect.gen(function* () {
      const session = yield* DebugSessionService
      const error = yield* failure(session.threads())
      expect(error).toBeInstanceOf(DebugError)
    }),
  )

  it.live("stop is a no-op when nothing is running", () =>
    Effect.gen(function* () {
      const session = yield* DebugSessionService
      yield* session.stop()
    }),
  )

  it.live("continue before start surfaces a debug error", () =>
    Effect.gen(function* () {
      const session = yield* DebugSessionService
      const error = yield* failure(session.continue(1))
      expect(error).toBeInstanceOf(DebugError)
    }),
  )
})
