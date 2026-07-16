import { Context, Effect, Layer } from "effect"

export interface GoalState {
  readonly id: string
  readonly sessionID: string
  readonly text: string
  readonly status: "active" | "paused" | "completed" | "abandoned"
  readonly turnBudget: number
  readonly turnsUsed: number
}

export type GoalManager = {
  readonly set: (sessionID: string, text: string, turnBudget: number) => Effect.Effect<void>
  readonly get: (sessionID: string) => Effect.Effect<GoalState | undefined>
  readonly useTurn: (sessionID: string) => Effect.Effect<void>
  readonly complete: (sessionID: string) => Effect.Effect<void>
  readonly pause: (sessionID: string) => Effect.Effect<void>
  readonly resume: (sessionID: string) => Effect.Effect<void>
  readonly clear: (sessionID: string) => Effect.Effect<void>
}

export class Service extends Context.Service<Service, GoalManager>()("@opencode/GoalManager") {}

const goals = new Map<string, GoalState>()

export const make = Effect.succeed(
  Service.of({
    set: (sessionID, text, turnBudget) =>
      Effect.sync(() => {
        goals.set(sessionID, {
          id: sessionID,
          sessionID,
          text,
          status: "active",
          turnBudget,
          turnsUsed: 0,
        })
      }),
    get: (sessionID) => Effect.sync(() => goals.get(sessionID)),
    useTurn: (sessionID) =>
      Effect.sync(() => {
        const g = goals.get(sessionID)
        if (g) goals.set(sessionID, { ...g, turnsUsed: g.turnsUsed + 1 })
      }),
    complete: (sessionID) =>
      Effect.sync(() => {
        const g = goals.get(sessionID)
        if (g) goals.set(sessionID, { ...g, status: "completed" })
      }),
    pause: (sessionID) =>
      Effect.sync(() => {
        const g = goals.get(sessionID)
        if (g?.status === "active") goals.set(sessionID, { ...g, status: "paused" })
      }),
    resume: (sessionID) =>
      Effect.sync(() => {
        const g = goals.get(sessionID)
        if (g?.status === "paused") goals.set(sessionID, { ...g, status: "active" })
      }),
    clear: (sessionID) =>
      Effect.sync(() => {
        goals.delete(sessionID)
      }),
  }),
)

export const node = { service: Service, layer: Layer.effect(Service, make) }