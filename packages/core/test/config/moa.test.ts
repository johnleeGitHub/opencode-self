import { describe, expect, test } from "bun:test"
import { Schema } from "effect"
import { ConfigV1 } from "@opencode-ai/core/v1/config/config"

describe("MOA config schema", () => {
  test("parses a valid config with 2 proposers and an aggregator", () => {
    const result = Schema.decodeUnknownSync(ConfigV1.Info)({
      moa: {
        proposers: [
          { model: "anthropic/claude-sonnet-4" },
          { model: "openai/gpt-5", variant: "max", weight: 2 },
        ],
        aggregator: { model: "anthropic/claude-opus-4", strategy: "weighted" },
      },
    })

    expect(result.moa).toBeDefined()
    expect(result.moa?.proposers).toHaveLength(2)
    expect(result.moa?.proposers[0].model).toBe("anthropic/claude-sonnet-4")
    expect(result.moa?.proposers[1].variant).toBe("max")
    expect(result.moa?.proposers[1].weight).toBe(2)
    expect(result.moa?.aggregator.model).toBe("anthropic/claude-opus-4")
    expect(result.moa?.aggregator.strategy).toBe("weighted")
  })

  test("rejects an invalid aggregator strategy", () => {
    expect(() =>
      Schema.decodeUnknownSync(ConfigV1.Info)({
        moa: {
          proposers: [
            { model: "anthropic/claude-sonnet-4" },
            { model: "openai/gpt-5" },
          ],
          aggregator: { model: "anthropic/claude-opus-4", strategy: "bogus" },
        },
      }),
    ).toThrow()
  })
})
