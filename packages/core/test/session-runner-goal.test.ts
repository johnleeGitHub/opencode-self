import { describe, expect } from "bun:test"
import { Effect } from "effect"
import { node } from "@opencode-ai/core/session/runner/goal"
import { it } from "./lib/effect"

const goalLayer = node.layer

const sid = () => "ses_goal_" + Math.random().toString(36).slice(2)

describe("GoalManager", () => {
  it.live("sets and gets an active goal", () =>
    Effect.gen(function* () {
      const goals = yield* node.service
      const id = sid()
      yield* goals.set(id, "fix the bug", 5)
      const goal = yield* goals.get(id)
      expect(goal).toMatchObject({
        sessionID: id,
        text: "fix the bug",
        status: "active",
        turnBudget: 5,
        turnsUsed: 0,
      })
    }).pipe(Effect.provide(goalLayer)),
  )

  it.live("increments turns used without mutating other goals", () =>
    Effect.gen(function* () {
      const goals = yield* node.service
      const id = sid()
      const other = sid()
      yield* goals.set(id, "primary", 3)
      yield* goals.set(other, "secondary", 3)
      yield* goals.useTurn(id)
      yield* goals.useTurn(id)
      expect((yield* goals.get(id))?.turnsUsed).toBe(2)
      expect((yield* goals.get(other))?.turnsUsed).toBe(0)
    }).pipe(Effect.provide(goalLayer)),
  )

  it.live("marks a goal completed", () =>
    Effect.gen(function* () {
      const goals = yield* node.service
      const id = sid()
      yield* goals.set(id, "finish it", 2)
      yield* goals.complete(id)
      expect((yield* goals.get(id))?.status).toBe("completed")
    }).pipe(Effect.provide(goalLayer)),
  )

  it.live("returns undefined for an unknown session", () =>
    Effect.gen(function* () {
      const goals = yield* node.service
      expect(yield* goals.get(sid())).toBeUndefined()
    }).pipe(Effect.provide(goalLayer)),
  )

  it.live("ignores turns and completion for unknown sessions", () =>
    Effect.gen(function* () {
      const goals = yield* node.service
      const id = sid()
      yield* goals.useTurn(id)
      yield* goals.complete(id)
      expect(yield* goals.get(id)).toBeUndefined()
    }).pipe(Effect.provide(goalLayer)),
  )

  it.live("pauses an active goal", () =>
    Effect.gen(function* () {
      const goals = yield* node.service
      const id = sid()
      yield* goals.set(id, "task", 5)
      yield* goals.pause(id)
      expect((yield* goals.get(id))?.status).toBe("paused")
    }).pipe(Effect.provide(goalLayer)),
  )

  it.live("resumes a paused goal", () =>
    Effect.gen(function* () {
      const goals = yield* node.service
      const id = sid()
      yield* goals.set(id, "task", 5)
      yield* goals.pause(id)
      yield* goals.resume(id)
      expect((yield* goals.get(id))?.status).toBe("active")
    }).pipe(Effect.provide(goalLayer)),
  )

  it.live("clears a goal", () =>
    Effect.gen(function* () {
      const goals = yield* node.service
      const id = sid()
      yield* goals.set(id, "task", 5)
      yield* goals.clear(id)
      expect(yield* goals.get(id)).toBeUndefined()
    }).pipe(Effect.provide(goalLayer)),
  )

  it.live("pause on non-active goal is a no-op", () =>
    Effect.gen(function* () {
      const goals = yield* node.service
      const id = sid()
      yield* goals.set(id, "task", 5)
      yield* goals.complete(id)
      yield* goals.pause(id)
      expect((yield* goals.get(id))?.status).toBe("completed")
    }).pipe(Effect.provide(goalLayer)),
  )

  it.live("resume on non-paused goal is a no-op", () =>
    Effect.gen(function* () {
      const goals = yield* node.service
      const id = sid()
      yield* goals.set(id, "task", 5)
      yield* goals.resume(id)
      expect((yield* goals.get(id))?.status).toBe("active")
    }).pipe(Effect.provide(goalLayer)),
  )

  it.live("clear on unknown session is a no-op", () =>
    Effect.gen(function* () {
      const goals = yield* node.service
      yield* goals.clear(sid())
    }).pipe(Effect.provide(goalLayer)),
  )
})
