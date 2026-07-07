import { Context, Effect, Layer, Queue, Schema, Scope } from "effect"
import { makeGlobalNode } from "@opencode-ai/core/effect/app-node"
import { EventV2 } from "@opencode-ai/core/event"
import { EventV2Bridge } from "@/event-v2-bridge"
import { SessionEvent } from "@opencode-ai/schema/session-event"

export class CollabError extends Schema.TaggedErrorClass<CollabError>()("CollabError", {
  message: Schema.String,
}) {}

export interface Participant {
  readonly id: string
  readonly name: string
  readonly joinedAt: number
}

export interface Interface {
  readonly start: (sessionID: string) => Effect.Effect<void, CollabError>
  readonly stop: (sessionID: string) => Effect.Effect<void, CollabError>
  readonly join: (sessionID: string, userID: string, userName: string) => Effect.Effect<void, CollabError>
  readonly leave: (sessionID: string, userID: string) => Effect.Effect<void>
  readonly participants: (sessionID: string) => Effect.Effect<readonly Participant[]>
  readonly activeRooms: () => Effect.Effect<readonly string[]>
}

export class Service extends Context.Service<Service, Interface>()("@opencode/Collab") {}

type Room = {
  sessionID: string
  startedAt: number
  participants: Map<string, Participant>
  unsubscribe: Effect.Effect<void>
}

const rooms = new Map<string, Room>()

export const layer = Layer.effect(
  Service,
  Effect.gen(function* () {
    const events = yield* EventV2Bridge.Service

    return Service.of({
      start: (sessionID) =>
        Effect.gen(function* () {
          if (rooms.has(sessionID)) throw new CollabError({ message: "Room already active" })
          const unsubscribe = yield* events.listen((event) => {
            if (event.data && typeof event.data === "object" && "sessionID" in event.data && (event.data as any).sessionID === sessionID) {
              const room = rooms.get(sessionID)
              if (!room) return Effect.void
              const msg = JSON.stringify({ type: event.type, data: event.data, timestamp: Date.now() })
              for (const p of room.participants.values()) {
                if (p.id !== "host") {
                  (p as any)._send?.(msg)
                }
              }
              return Effect.void
            }
            return Effect.void
          })
          rooms.set(sessionID, { sessionID, startedAt: Date.now(), participants: new Map([["host", { id: "host", name: "Host", joinedAt: Date.now() }]]), unsubscribe })
        }),

      stop: (sessionID) =>
        Effect.sync(() => {
          const room = rooms.get(sessionID)
          if (!room) return
          Effect.runFork(room.unsubscribe)
          rooms.delete(sessionID)
        }),

      join: (sessionID, userID, userName) =>
        Effect.sync(() => {
          const room = rooms.get(sessionID)
          if (!room) throw new CollabError({ message: "Room not found" })
          room.participants.set(userID, { id: userID, name: userName, joinedAt: Date.now() })
        }),

      leave: (sessionID, userID) =>
        Effect.sync(() => {
          const room = rooms.get(sessionID)
          if (!room) return
          room.participants.delete(userID)
          if (room.participants.size <= 1) {
            Effect.runFork(room.unsubscribe)
            rooms.delete(sessionID)
          }
        }),

      participants: (sessionID) =>
        Effect.sync(() => {
          const room = rooms.get(sessionID)
          return room ? [...room.participants.values()] : []
        }),

      activeRooms: () =>
        Effect.sync(() => [...rooms.keys()]),
    })
  }),
)

export const node = makeGlobalNode({ service: Service, layer, deps: [EventV2Bridge.node] })
