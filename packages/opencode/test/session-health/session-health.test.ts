import { describe, expect } from "bun:test"
import { DateTime, Effect } from "effect"
import { LayerNode } from "@opencode-ai/core/effect/layer-node"
import { Service as SessionHealthService, node as SessionHealthNode } from "@/session-health"
import { EventV2Bridge } from "@/event-v2-bridge"
import { SessionEvent } from "@opencode-ai/schema/session-event"
import { testEffect } from "../lib/effect"

const it = testEffect(LayerNode.compile(LayerNode.group([SessionHealthNode, EventV2Bridge.node])))

const sid = () => "ses_health_" + Math.random().toString(36).slice(2)

const publish = (def: { type: string; data: unknown }, data: unknown) =>
  Effect.gen(function* () {
    const events = yield* EventV2Bridge.Service
    yield* events.publish(def as any, data)
  })

describe("SessionHealth", () => {
  it.live("returns no advisories for an unknown session", () =>
    Effect.gen(function* () {
      const health = yield* SessionHealthService
      expect(yield* health.advisories(sid())).toEqual([])
    }),
  )

  it.live("records an advisory on the first tool failure", () =>
    Effect.gen(function* () {
      const health = yield* SessionHealthService
      const id = sid()
      yield* publish(SessionEvent.Tool.Failed, {
        sessionID: id,
        timestamp: DateTime.makeUnsafe(Date.now()),
        assistantMessageID: "msg_1",
        callID: "call_1",
        error: { type: "unknown", message: "boom" },
        provider: { executed: false },
      })
      const list = yield* health.advisories(id)
      expect(list.some((a) => a.category === "tool-error")).toBe(true)
      expect(list.some((a) => a.message.includes("boom"))).toBe(true)
    }),
  )

  it.live("escalates to a tool-failures advisory after three failures", () =>
    Effect.gen(function* () {
      const health = yield* SessionHealthService
      const id = sid()
      const err = { sessionID: id, timestamp: DateTime.makeUnsafe(Date.now()), assistantMessageID: "msg_1", callID: "call_1", error: { type: "unknown", message: "boom" }, provider: { executed: false } }
      yield* publish(SessionEvent.Tool.Failed, err)
      yield* publish(SessionEvent.Tool.Failed, err)
      yield* publish(SessionEvent.Tool.Failed, err)
      const list = yield* health.advisories(id)
      expect(list.some((a) => a.category === "tool-failures")).toBe(true)
    }),
  )

  it.live("advises after ten steps", () =>
    Effect.gen(function* () {
      const health = yield* SessionHealthService
      const id = sid()
      const step = { sessionID: id, timestamp: DateTime.makeUnsafe(Date.now()), assistantMessageID: "msg_1", finish: "stop", cost: 0, tokens: { input: 0, output: 0, reasoning: 0, cache: { read: 0, write: 0 } } }
      for (let i = 0; i < 10; i++) yield* publish(SessionEvent.Step.Ended, step)
      const list = yield* health.advisories(id)
      expect(list.some((a) => a.category === "step-count")).toBe(true)
    }),
  )

  it.live("resets consecutive errors on tool success", () =>
    Effect.gen(function* () {
      const health = yield* SessionHealthService
      const id = sid()
      const err = { sessionID: id, timestamp: DateTime.makeUnsafe(Date.now()), assistantMessageID: "msg_1", callID: "call_1", error: { type: "unknown", message: "boom" }, provider: { executed: false } }
      const ok = { sessionID: id, timestamp: DateTime.makeUnsafe(Date.now()), assistantMessageID: "msg_1", callID: "call_2", structured: {}, content: [], provider: { executed: false } }
      yield* publish(SessionEvent.Tool.Failed, err)
      yield* publish(SessionEvent.Tool.Success, ok)
      yield* publish(SessionEvent.Tool.Failed, err)
      yield* publish(SessionEvent.Tool.Failed, err)
      const list = yield* health.advisories(id)
      expect(list.some((a) => a.category === "tool-failures")).toBe(false)
    }),
  )

  it.live("keeps advisories isolated per session", () =>
    Effect.gen(function* () {
      const health = yield* SessionHealthService
      const a = sid()
      const b = sid()
      yield* publish(SessionEvent.Tool.Failed, { sessionID: a, timestamp: DateTime.makeUnsafe(Date.now()), assistantMessageID: "msg_1", callID: "call_1", error: { type: "unknown", message: "a-error" }, provider: { executed: false } })
      yield* publish(SessionEvent.Tool.Success, { sessionID: b, timestamp: DateTime.makeUnsafe(Date.now()), assistantMessageID: "msg_1", callID: "call_2", structured: {}, content: [], provider: { executed: false } })
      expect((yield* health.advisories(a)).length).toBeGreaterThan(0)
      expect(yield* health.advisories(b)).toEqual([])
    }),
  )

  it.live("does not advise before 10 steps, advises at exactly 10 steps", () =>
    Effect.gen(function* () {
      const health = yield* SessionHealthService
      const id = sid()
      const step = { sessionID: id, timestamp: DateTime.makeUnsafe(Date.now()), assistantMessageID: "msg_1", finish: "stop", cost: 0, tokens: { input: 0, output: 0, reasoning: 0, cache: { read: 0, write: 0 } } }
      for (let i = 0; i < 9; i++) yield* publish(SessionEvent.Step.Ended, step)
      expect(yield* health.advisories(id)).toEqual([])
      yield* publish(SessionEvent.Step.Ended, step)
      const list = yield* health.advisories(id)
      expect(list.some((a) => a.category === "step-count")).toBe(true)
    }),
  )

  it.live("deduplicates advisories of the same category", () =>
    Effect.gen(function* () {
      const health = yield* SessionHealthService
      const id = sid()
      const step = { sessionID: id, timestamp: DateTime.makeUnsafe(Date.now()), assistantMessageID: "msg_1", finish: "stop", cost: 0, tokens: { input: 0, output: 0, reasoning: 0, cache: { read: 0, write: 0 } } }
      for (let i = 0; i < 20; i++) yield* publish(SessionEvent.Step.Ended, step)
      const list = yield* health.advisories(id)
      expect(list.filter((a) => a.category === "step-count").length).toBe(1)
    }),
  )
})
