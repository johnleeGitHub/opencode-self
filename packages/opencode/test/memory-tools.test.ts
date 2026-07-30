import { describe, expect, test } from "bun:test"
import { Option, Schema } from "effect"
import { MemoryTool } from "@/memory/tool"
import { MemoryEntry, StoreInput } from "@/memory/vector-store"

describe("tool ids", () => {
  test("memory_store id", () => {
    expect(MemoryTool.MemoryStoreTool.id).toBe("memory_store")
  })

  test("memory_search id", () => {
    expect(MemoryTool.MemorySearchTool.id).toBe("memory_search")
  })

  test("memory_remove id", () => {
    expect(MemoryTool.MemoryRemoveTool.id).toBe("memory_remove")
  })
})

describe("StoreParams schema", () => {
  test("parses valid input", () => {
    const result = Schema.decodeUnknownOption(MemoryTool.StoreParams)({ content: "remember this" })
    expect(result._tag).toBe("Some")
    expect(Option.getOrNull(result)?.content).toBe("remember this")
  })

  test("accepts optional type and tags", () => {
    const result = Schema.decodeUnknownOption(MemoryTool.StoreParams)({
      content: "prefer dark mode",
      type: "preference",
      tags: "ui,theme",
    })
    expect(result._tag).toBe("Some")
    expect(Option.getOrNull(result)?.type).toBe("preference")
    expect(Option.getOrNull(result)?.tags).toBe("ui,theme")
  })

  test("rejects missing content", () => {
    const result = Schema.decodeUnknownOption(MemoryTool.StoreParams)({})
    expect(result._tag).toBe("None")
  })
})

describe("SearchParams schema", () => {
  test("parses valid input", () => {
    const result = Schema.decodeUnknownOption(MemoryTool.SearchParams)({ query: "user preferences" })
    expect(result._tag).toBe("Some")
    expect(Option.getOrNull(result)?.query).toBe("user preferences")
  })

  test("accepts optional limit", () => {
    const result = Schema.decodeUnknownOption(MemoryTool.SearchParams)({ query: "project context", limit: 3 })
    expect(result._tag).toBe("Some")
    expect(Option.getOrNull(result)?.limit).toBe(3)
  })

  test("rejects missing query", () => {
    const result = Schema.decodeUnknownOption(MemoryTool.SearchParams)({})
    expect(result._tag).toBe("None")
  })
})

describe("RemoveParams schema", () => {
  test("parses valid input", () => {
    const result = Schema.decodeUnknownOption(MemoryTool.RemoveParams)({ id: "mem-123" })
    expect(result._tag).toBe("Some")
    expect(Option.getOrNull(result)?.id).toBe("mem-123")
  })

  test("rejects missing id", () => {
    const result = Schema.decodeUnknownOption(MemoryTool.RemoveParams)({})
    expect(result._tag).toBe("None")
  })
})

describe("StoreInput schema (vector-store)", () => {
  test("validates store input", () => {
    const result = Schema.decodeUnknownOption(StoreInput)({ content: "test content" })
    expect(result._tag).toBe("Some")
  })

  test("rejects missing content", () => {
    const result = Schema.decodeUnknownOption(StoreInput)({})
    expect(result._tag).toBe("None")
  })
})

describe("MemoryEntry schema", () => {
  test("validates memory entry", () => {
    const result = Schema.decodeUnknownOption(MemoryEntry)({
      id: "id-1",
      content: "some memory",
      score: 0.85,
      time_created: 1234567890,
    })
    expect(result._tag).toBe("Some")
  })
})