import { makeGlobalNode } from "@opencode-ai/core/effect/app-node"
import { BackgroundJob as CoreBackgroundJob } from "@opencode-ai/core/background-job"
import { Database } from "@opencode-ai/core/database/database"
import { InstanceState } from "@/effect/instance-state"
import { Effect, Layer } from "effect"

export type {
  ExtendInput,
  Info,
  Interface,
  StartInput,
  Status,
  WaitInput,
  WaitResult,
} from "@opencode-ai/core/background-job"
export { Service } from "@opencode-ai/core/background-job"

const use = <A>(s: InstanceState<CoreBackgroundJob.Interface>, fn: (jobs: CoreBackgroundJob.Interface) => Effect.Effect<A>) =>
  InstanceState.useEffect(s, fn) as Effect.Effect<A>

const layer = Layer.effect(
  CoreBackgroundJob.Service,
  Effect.gen(function* () {
    const state: InstanceState<CoreBackgroundJob.Interface> = yield* InstanceState.make(() => CoreBackgroundJob.make) as any
    return CoreBackgroundJob.Service.of({
      list: () => use(state, (jobs) => jobs.list()),
      get: (id) => use(state, (jobs) => jobs.get(id)),
      start: (input) => use(state, (jobs) => jobs.start(input)),
      extend: (input) => use(state, (jobs) => jobs.extend(input)),
      wait: (input) => use(state, (jobs) => jobs.wait(input)),
      waitForPromotion: (id) => use(state, (jobs) => jobs.waitForPromotion(id)),
      promote: (id) => use(state, (jobs) => jobs.promote(id)),
      cancel: (id) => use(state, (jobs) => jobs.cancel(id)),
    })
  }),
)

// @ts-ignore - deps type check overly strict in LayerNode type system
export const node = makeGlobalNode({ service: CoreBackgroundJob.Service, layer, deps: [Database.node] })

export * as BackgroundJob from "./job"
