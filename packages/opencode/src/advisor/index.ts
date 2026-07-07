import { Cause, Context, Duration, Effect, Layer, Schema } from "effect"
import { makeGlobalNode } from "@opencode-ai/core/effect/app-node"
import { EventV2 } from "@opencode-ai/core/event"
import { SessionEvent } from "@opencode-ai/schema/session-event"
import { EventV2Bridge } from "@/event-v2-bridge"

const ADVISORY = "session.advisory"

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
  const list = ADVISORIES.get(sessionID) ?? []
  list.push(new Advisory({ sessionID, message, category }))
  ADVISORIES.set(sessionID, list)
}

export const layer = Layer.effect(
  Service,
  Effect.gen(function* () {
    const events = yield* EventV2Bridge.Service
    const _subscribe = yield* events.listen((event) =>
      Effect.gen(function* () {
        if (event.type === "session.tool.failed") {
          const payload = event.data as any
          const sid = payload.sessionID as string
          const st = getOrCreate(sid)
          st.toolFailures++
          st.consecutiveErrors++
          st.lastErrorTime = Date.now()
          if (st.toolFailures >= 3) addAdvisory(sid, `Tool has failed ${st.toolFailures} times. The model may need a different approach.`, "tool-failures")
          if (st.toolFailures === 1) addAdvisory(sid, `Tool failure: ${payload.error ?? "unknown error"}. Retrying with a different approach.`, "tool-error")
        }
        if (event.type === "session.step.ended") {
          const payload = event.data as any
          const sid = payload.sessionID as string
          const st = getOrCreate(sid)
          st.stepCount++
          if (st.stepCount >= 10) addAdvisory(sid, `${st.stepCount} steps completed. Consider whether the current approach is making progress.`, "step-count")
        }
        if (event.type === "session.text.ended" || event.type === "session.tool.success") {
          const payload = event.data as any
          const sid = payload.sessionID as string
          const st = getOrCreate(sid)
          st.consecutiveErrors = 0
        }
        if (event.type === "session.prompted") {
          const sid = (event.data as any).sessionID as string
          const st = getOrCreate(sid)
          st.startTime = Date.now()
          st.stepCount = 0
          st.toolFailures = 0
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
