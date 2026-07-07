import { describe, expect } from "bun:test"
import { Effect, Schema } from "effect"
import { Event, type Definition, type Data } from "@opencode-ai/schema/event"
import { LayerNode } from "@opencode-ai/core/effect/layer-node"
import { Service as AdvisorService, node as AdvisorNode } from "@/advisor"
import { EventV2Bridge } from "@/event-v2-bridge"
import { testEffect } from "../lib/effect"

const it = testEffect(LayerNode.compile(LayerNode.group([AdvisorNode, EventV2Bridge.node])))

const ToolFailed = Event.define({
  type: "session.tool.failed",
  schema: { sessionID: Schema.String, error: Schema.String },
})

const StepEnded = Event.define({
  type: "session.step.ended",
  schema: { sessionID: Schema.String },
})

const ToolSuccess = Event.define({
  type: "session.tool.success",
  schema: { sessionID: Schema.String },
})

const Prompted = Event.define({
  type: "session.prompted",
  schema: { sessionID: Schema.String },
})

const sid = () => "ses_advisor_" + Math.random().toString(36).slice(2)

const publish = <D extends Definition>(def: D, data: Data<D>) =>
  Effect.gen(function* () {
    const events = yield* EventV2Bridge.Service
    yield* events.publish(def, data)
  })

describe("Advisor", () => {
  it.live("returns no advisories for an unknown session", () =>
    Effect.gen(function* () {
      const advisor = yield* AdvisorService
      expect(yield* advisor.advisories(sid())).toEqual([])
    }),
  )

  it.live("records an advisory on the first tool failure", () =>
    Effect.gen(function* () {
      const advisor = yield* AdvisorService
      const id = sid()
      yield* publish(ToolFailed, { sessionID: id, error: "boom" })
      const list = yield* advisor.advisories(id)
      expect(list.some((a) => a.category === "tool-error")).toBe(true)
      expect(list.some((a) => a.message.includes("boom"))).toBe(true)
    }),
  )

  it.live("escalates to a tool-failures advisory after three failures", () =>
    Effect.gen(function* () {
      const advisor = yield* AdvisorService
      const id = sid()
      yield* publish(ToolFailed, { sessionID: id, error: "boom" })
      yield* publish(ToolFailed, { sessionID: id, error: "boom" })
      yield* publish(ToolFailed, { sessionID: id, error: "boom" })
      const list = yield* advisor.advisories(id)
      expect(list.some((a) => a.category === "tool-failures")).toBe(true)
    }),
  )

  it.live("advises after ten steps", () =>
    Effect.gen(function* () {
      const advisor = yield* AdvisorService
      const id = sid()
      for (let i = 0; i < 10; i++) yield* publish(StepEnded, { sessionID: id })
      const list = yield* advisor.advisories(id)
      expect(list.some((a) => a.category === "step-count")).toBe(true)
    }),
  )

  it.live("resets failure counters when a new prompt starts", () =>
    Effect.gen(function* () {
      const advisor = yield* AdvisorService
      const id = sid()
      yield* publish(ToolFailed, { sessionID: id, error: "boom" })
      yield* publish(ToolFailed, { sessionID: id, error: "boom" })
      yield* publish(Prompted, { sessionID: id })
      yield* publish(ToolFailed, { sessionID: id, error: "boom" })
      yield* publish(ToolFailed, { sessionID: id, error: "boom" })
      const list = yield* advisor.advisories(id)
      expect(list.some((a) => a.category === "tool-failures")).toBe(false)
    }),
  )

  it.live("keeps advisories isolated per session", () =>
    Effect.gen(function* () {
      const advisor = yield* AdvisorService
      const a = sid()
      const b = sid()
      yield* publish(ToolFailed, { sessionID: a, error: "a-error" })
      yield* publish(ToolSuccess, { sessionID: b })
      expect((yield* advisor.advisories(a)).length).toBeGreaterThan(0)
      expect(yield* advisor.advisories(b)).toEqual([])
    }),
  )
})
