import { describe, expect, test } from "bun:test"
import { ConfigV1 } from "@opencode-ai/core/v1/config/config"
import { ConfigParse } from "@/config/parse"

describe("MOA config parsing through ConfigParse pipeline", () => {
  const jsoncContent = `{
  // Mixture-of-Agents configuration
  "$schema": "https://opencode.ai/config.json",
  "moa": {
    "proposers": [
      { "model": "headroom/deepseek-v4-flash" },
      { "model": "headroom/glm-5.2" }
    ],
    "aggregator": {
      "model": "headroom/deepseek-v4-flash"
    }
  }
}`

  test("parses MOA config from JSONC with comments without validation errors", () => {
    const data = ConfigParse.jsonc(jsoncContent, "opencode.jsonc")
    const config = ConfigParse.schema(ConfigV1.Info, data, "opencode.jsonc")

    expect(config.moa).toBeDefined()
    expect(config.moa?.proposers).toHaveLength(2)
    expect(config.moa?.proposers[0].model).toBe("headroom/deepseek-v4-flash")
    expect(config.moa?.proposers[1].model).toBe("headroom/glm-5.2")
    expect(config.moa?.aggregator.model).toBe("headroom/deepseek-v4-flash")
  })

  test("parses MOA config with variant, weight, system, and strategy fields", () => {
    const fullConfig = `{
  "moa": {
    "proposers": [
      { "model": "anthropic/claude-sonnet-4", "variant": "max", "weight": 3 },
      { "model": "openai/gpt-5", "weight": 1 }
    ],
    "aggregator": {
      "model": "anthropic/claude-opus-4",
      "system": "You are a master synthesizer.",
      "strategy": "weighted"
    }
  }
}`
    const data = ConfigParse.jsonc(fullConfig, "opencode.jsonc")
    const config = ConfigParse.schema(ConfigV1.Info, data, "opencode.jsonc")

    expect(config.moa?.proposers[0].variant).toBe("max")
    expect(config.moa?.proposers[0].weight).toBe(3)
    expect(config.moa?.proposers[1].weight).toBe(1)
    expect(config.moa?.aggregator.system).toBe("You are a master synthesizer.")
    expect(config.moa?.aggregator.strategy).toBe("weighted")
  })

  test("config without moa key still parses cleanly", () => {
    const noMoa = `{ "model": "test/model" }`
    const data = ConfigParse.jsonc(noMoa, "opencode.jsonc")
    const config = ConfigParse.schema(ConfigV1.Info, data, "opencode.jsonc")

    expect(config.moa).toBeUndefined()
    expect(config.model).toBe("test/model")
  })
})
