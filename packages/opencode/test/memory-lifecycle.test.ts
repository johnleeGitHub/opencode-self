import { describe, expect, test } from "bun:test"
import { VectorStore } from "@/memory/vector-store"
import { Lifecycle } from "@/memory/lifecycle"

describe("extractContent", () => {
  test("tool success with title and output", () => {
    const result = Lifecycle.extractContent({
      type: "session.next.tool.success",
      data: { result: { title: "edit file", output: "changed 3 lines" } },
    })
    expect(result).toBe("edit file changed 3 lines")
  })

  test("tool success empty result", () => {
    const result = Lifecycle.extractContent({
      type: "session.next.tool.success",
      data: { result: {} },
    })
    expect(result).toBeUndefined()
  })

  test("compaction ended with text", () => {
    const result = Lifecycle.extractContent({
      type: "session.next.compaction.ended",
      data: { text: "session summary" },
    })
    expect(result).toBe("session summary")
  })

  test("compaction ended no text", () => {
    const result = Lifecycle.extractContent({
      type: "session.next.compaction.ended",
      data: {},
    })
    expect(result).toBeUndefined()
  })

  test("step ended with finish and files", () => {
    const result = Lifecycle.extractContent({
      type: "session.next.step.ended",
      data: { finish: "fixed bug", files: ["src/main.ts"] },
    })
    expect(result).toBe("fixed bug, 1 files changed")
  })

  test("step ended no data", () => {
    const result = Lifecycle.extractContent({
      type: "session.next.step.ended",
      data: {},
    })
    expect(result).toBeUndefined()
  })

  test("unknown event type", () => {
    const result = Lifecycle.extractContent({
      type: "unknown.event",
      data: { result: { output: "test" } },
    })
    expect(result).toBeUndefined()
  })

  test("truncates to 500 chars", () => {
    const long = "a".repeat(1000)
    const result = Lifecycle.extractContent({
      type: "session.next.tool.success",
      data: { result: { output: long } },
    })
    expect(result!.length).toBe(500)
  })
})

describe("eventTypeToMemoryType", () => {
  test("tool success maps to action", () => {
    expect(Lifecycle.eventTypeToMemoryType("session.next.tool.success")).toBe("action")
  })

  test("compaction maps to summary", () => {
    expect(Lifecycle.eventTypeToMemoryType("session.next.compaction.ended")).toBe("summary")
  })

  test("step maps to reasoning", () => {
    expect(Lifecycle.eventTypeToMemoryType("session.next.step.ended")).toBe("reasoning")
  })

  test("unknown type maps to event", () => {
    expect(Lifecycle.eventTypeToMemoryType("unknown")).toBe("event")
  })
})

describe("STORE_EVENTS", () => {
  test("contains tool success", () => {
    expect(Lifecycle.STORE_EVENTS.has("session.next.tool.success")).toBe(true)
  })

  test("contains compaction ended", () => {
    expect(Lifecycle.STORE_EVENTS.has("session.next.compaction.ended")).toBe(true)
  })

  test("contains step ended", () => {
    expect(Lifecycle.STORE_EVENTS.has("session.next.step.ended")).toBe(true)
  })

  test("excludes other events", () => {
    expect(Lifecycle.STORE_EVENTS.has("session.next.message.created")).toBe(false)
  })
})