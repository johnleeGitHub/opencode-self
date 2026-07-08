import { Context, Effect, Layer } from "effect"
import { makeGlobalNode } from "@opencode-ai/core/effect/app-node"

export interface AdvisoryNote {
  readonly sessionID: string
  readonly severity: "nit" | "concern" | "blocker"
  readonly message: string
  readonly hash: string
  readonly timestamp: number
}

export interface Interface {
  readonly add: (note: AdvisoryNote) => Effect.Effect<void>
  readonly get: (sessionID: string) => Effect.Effect<readonly AdvisoryNote[]>
  readonly clear: (sessionID: string) => Effect.Effect<void>
}

export class Service extends Context.Service<Service, Interface>()("@opencode/AdvisorStore") {}

const store = new Map<string, AdvisoryNote[]>()

export const layer = Layer.sync(Service, () =>
  Service.of({
    add: (note) =>
      Effect.sync(() => {
        const list = store.get(note.sessionID) ?? []
        list.push(note)
        store.set(note.sessionID, list)
      }),
    get: (sessionID) =>
      Effect.sync(() => [...(store.get(sessionID) ?? [])]),
    clear: (sessionID) =>
      Effect.sync(() => {
        store.delete(sessionID)
      }),
  }),
)

export const node = makeGlobalNode({ service: Service, layer, deps: [] })
