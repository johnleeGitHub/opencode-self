import { describe, expect, test } from "bun:test"
import { ConfigMemory } from "@/memory/config"

describe("memory config", () => {
  test("defaults match spec", () => {
    expect(ConfigMemory.defaults).toEqual({
      enabled: true,
      autoStore: true,
      autoRecall: true,
      recallLimit: 5,
      recallMaxChars: 1200,
      recallMinScore: 0.3,
      storeInterval: 3,
    })
  })

  test("partial config merges with defaults", () => {
    const cfg = { ...ConfigMemory.defaults, ...{ recallLimit: 3 } }
    expect(cfg.enabled).toBe(true)
    expect(cfg.autoRecall).toBe(true)
    expect(cfg.recallLimit).toBe(3)
  })

  test("disabled config overrides defaults", () => {
    const cfg = { ...ConfigMemory.defaults, ...{ enabled: false } }
    expect(cfg.enabled).toBe(false)
    expect(cfg.autoStore).toBe(true)
  })
})
