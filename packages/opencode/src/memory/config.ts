import { ConfigV1 } from "@opencode-ai/core/v1/config/config"

export const Config = ConfigV1.MemoryConfig
export type Config = ConfigV1.MemoryConfig

export const defaults: Config = {
  enabled: true,
  autoStore: true,
  autoRecall: true,
  recallLimit: 5,
  recallMaxChars: 1200,
  recallMinScore: 0.3,
  storeInterval: 3,
}

export * as ConfigMemory from "./config"
