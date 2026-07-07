import { describe, expect, test } from "bun:test"
import { Effect } from "effect"
import { BackgroundJobStore } from "@opencode-ai/core/background-job-store"
import type { BackgroundJob } from "@opencode-ai/core/background-job"

describe("BackgroundJobStore", () => {
  test("constructs without a live database", () => {
    const store = new BackgroundJobStore(null)
    expect(store).toBeInstanceOf(BackgroundJobStore)
  })

  test("recoverInterrupted resolves to void", async () => {
    const store = new BackgroundJobStore(null)
    expect(await Effect.runPromise(store.recoverInterrupted())).toBeUndefined()
  })

  test("create resolves to void for any job info", async () => {
    const store = new BackgroundJobStore(null)
    const info = { id: "job_test", type: "test", status: "running" } as unknown as BackgroundJob.Info
    expect(await Effect.runPromise(store.create(info))).toBeUndefined()
  })

  test("update resolves to void for any job info", async () => {
    const store = new BackgroundJobStore(null)
    const info = { id: "job_test", type: "test", status: "completed" } as unknown as BackgroundJob.Info
    expect(await Effect.runPromise(store.update(info))).toBeUndefined()
  })
})
