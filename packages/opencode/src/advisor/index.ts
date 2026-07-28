import { Context, Effect, Layer, Schema } from "effect"
import { makeGlobalNode } from "@opencode-ai/core/effect/app-node"
import { SessionEvent } from "@opencode-ai/schema/session-event"
import { EventV2Bridge } from "@/event-v2-bridge"


export class Advisory extends Schema.TaggedErrorClass<Advisory>()("SessionAdvisory", {
  sessionID: Schema.String,
  message: Schema.String,
  category: Schema.String,
}) {}

export interface Interface {
  readonly advisories: (sessionID: string) => Effect.Effect<readonly Advisory[]>
}

export class Service extends Context.Service<Service, Interface>()("@opencode/Advisor") {}

type SessionState = {
  toolFailures: number
  consecutiveErrors: number
  lastErrorTime: number
  stepCount: number
  startTime: number
}

const sessionStates = new Map<string, SessionState>()

const getOrCreate = (id: string): SessionState => {
  let s = sessionStates.get(id)
  if (!s) {
    s = { toolFailures: 0, consecutiveErrors: 0, lastErrorTime: 0, stepCount: 0, startTime: Date.now() }
    sessionStates.set(id, s)
  }
  return s
}

const ADVISORIES = new Map<string, Advisory[]>()

const addAdvisory = (sessionID: string, message: string, category: string) => {
  let list = ADVISORIES.get(sessionID) ?? []
  list = list.filter((a) => a.category !== category)
  list.push(new Advisory({ sessionID, message, category }))
  ADVISORIES.set(sessionID, list)
}

export const layer = Layer.effect(
  Service,
  Effect.gen(function* () {
    const events = yield* EventV2Bridge.Service
    const _subscribe = yield* events.listen((event) =>
      Effect.gen(function* () {
        if (event.type === SessionEvent.Step.Ended.type) {
          const payload = event.data as { sessionID: string }
          const st = getOrCreate(payload.sessionID)
          st.stepCount++
          if (st.stepCount >= 10) {
            addAdvisory(payload.sessionID, `${st.stepCount} steps completed. Consider whether the current approach is making progress.`, "step-count")
          }
        }
        if (event.type === SessionEvent.Tool.Failed.type) {
          const payload = event.data as { sessionID: string; error: { message: string } }
          const st = getOrCreate(payload.sessionID)
          st.toolFailures++
          st.consecutiveErrors++
          st.lastErrorTime = Date.now()
          if (st.consecutiveErrors >= 3) {
            addAdvisory(payload.sessionID, `Tool has failed ${st.consecutiveErrors} times in a row. The model may need a different approach.`, "tool-failures")
          }
          if (st.consecutiveErrors === 1) {
            addAdvisory(payload.sessionID, `Tool failure: ${payload.error.message}. Retrying with a different approach.`, "tool-error")
          }
        }
        if (event.type === SessionEvent.Tool.Success.type) {
          const payload = event.data as { sessionID: string }
          const st = getOrCreate(payload.sessionID)
          st.consecutiveErrors = 0
        }
      }),
    )
    yield* Effect.addFinalizer(() => _subscribe)

    return Service.of({
      advisories: (sessionID) =>
        Effect.sync(() => [...(ADVISORIES.get(sessionID) ?? [])]),
    })
  }),
)
export const node = makeGlobalNode({ service: Service, layer, deps: [EventV2Bridge.node] })
