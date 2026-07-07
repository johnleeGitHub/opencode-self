import { Effect } from "effect"
import type { BackgroundJob } from "./background-job"

export class BackgroundJobStore {
  constructor(_db: any) {}
  recoverInterrupted(): Effect.Effect<void> { return Effect.void }
  create(_info: BackgroundJob.Info): Effect.Effect<void> { return Effect.void }
  update(_info: BackgroundJob.Info): Effect.Effect<void> { return Effect.void }
}