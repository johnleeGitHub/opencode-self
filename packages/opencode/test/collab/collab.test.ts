import { describe, expect } from "bun:test"
import { Cause, Effect, Exit } from "effect"
import { LayerNode } from "@opencode-ai/core/effect/layer-node"
import { Service as CollabService, node as CollabNode, CollabError } from "@/collab"
import { testEffect } from "../lib/effect"

const it = testEffect(LayerNode.compile(CollabNode))

const sid = () => "ses_collab_" + Math.random().toString(36).slice(2)

const failure = <A, E>(effect: Effect.Effect<A, E>) =>
  Effect.gen(function* () {
    const exit = yield* effect.pipe(Effect.exit)
    if (Exit.isSuccess(exit)) throw new Error("expected the effect to fail")
    return Cause.squash(exit.cause)
  })

describe("Collab", () => {
  it.live("starts a room and lists it among active rooms", () =>
    Effect.gen(function* () {
      const collab = yield* CollabService
      const id = sid()
      yield* collab.start(id)
      expect(yield* collab.activeRooms()).toContain(id)
      yield* collab.stop(id)
    }),
  )

  it.live("rejects starting a room that is already active", () =>
    Effect.gen(function* () {
      const collab = yield* CollabService
      const id = sid()
      yield* collab.start(id)
      const error = yield* failure(collab.start(id))
      expect(error).toBeInstanceOf(CollabError)
      yield* collab.stop(id)
    }),
  )

  it.live("seeds a room with a host participant", () =>
    Effect.gen(function* () {
      const collab = yield* CollabService
      const id = sid()
      yield* collab.start(id)
      const participants = yield* collab.participants(id)
      expect(participants.map((p) => p.id)).toContain("host")
      yield* collab.stop(id)
    }),
  )

  it.live("joins a participant and lists them", () =>
    Effect.gen(function* () {
      const collab = yield* CollabService
      const id = sid()
      yield* collab.start(id)
      yield* collab.join(id, "u1", "Alice")
      const participants = yield* collab.participants(id)
      expect(participants.find((p) => p.id === "u1")?.name).toBe("Alice")
      yield* collab.stop(id)
    }),
  )

  it.live("rejects joining an unknown room", () =>
    Effect.gen(function* () {
      const collab = yield* CollabService
      const error = yield* failure(collab.join(sid(), "u1", "Alice"))
      expect(error).toBeInstanceOf(CollabError)
    }),
  )

  it.live("leaves a participant without dropping a populated room", () =>
    Effect.gen(function* () {
      const collab = yield* CollabService
      const id = sid()
      yield* collab.start(id)
      yield* collab.join(id, "u1", "Alice")
      yield* collab.join(id, "u2", "Bob")
      yield* collab.leave(id, "u1")
      const participants = yield* collab.participants(id)
      expect(participants.find((p) => p.id === "u1")).toBeUndefined()
      expect(participants.find((p) => p.id === "u2")).toBeDefined()
      expect(yield* collab.activeRooms()).toContain(id)
      yield* collab.stop(id)
    }),
  )

  it.live("stops a room and drops it from active rooms", () =>
    Effect.gen(function* () {
      const collab = yield* CollabService
      const id = sid()
      yield* collab.start(id)
      yield* collab.stop(id)
      expect(yield* collab.activeRooms()).not.toContain(id)
    }),
  )

  it.live("returns an empty participant list for an unknown room", () =>
    Effect.gen(function* () {
      const collab = yield* CollabService
      expect(yield* collab.participants(sid())).toEqual([])
    }),
  )
})
