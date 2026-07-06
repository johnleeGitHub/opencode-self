import { MemosClient } from "@memtensor/memos"

export interface Memory {
  id: string
  content: string
  type: "trace" | "policy" | "world_model" | "skill"
  timestamp: number
  metadata?: Record<string, string>
}

export class MemOSAdapter {
  private client: MemosClient
  private userId: string
  private cubeId: string

  constructor(config: { basePath: string; userId?: string; cubeId?: string }) {
    this.client = new MemosClient({ apiKey: "", baseUrl: config.basePath })
    this.userId = config.userId ?? "default"
    this.cubeId = config.cubeId ?? "default"
  }

  async retain(sessionId: string, content: string, type: Memory["type"]): Promise<void> {
    await this.client.store({
      content,
      metadata: { sessionId, type, source: "opencode", userId: this.userId, cubeId: this.cubeId },
    })
  }

  async recall(query: string, limit?: number): Promise<Memory[]> {
    const result = await this.client.search({
      query,
      memoryLimitNumber: limit ?? 10,
      includePreference: true,
      includeToolMemory: true,
      includeSkill: true,
    })
    return (
      result.memories?.map((m) => ({
        id: m.chunkId ?? crypto.randomUUID(),
        content: m.content ?? m.excerpt ?? "",
        type: "trace" as Memory["type"],
        timestamp: Date.now(),
        metadata: m.score !== undefined ? { score: String(m.score) } : undefined,
      })) ?? []
    )
  }

  async search(query: string): Promise<Memory[]> {
    return this.recall(query, 25)
  }

  async store(memory: Omit<Memory, "id" | "timestamp">): Promise<void> {
    await this.client.store({
      content: memory.content,
      metadata: { type: memory.type, source: "opencode", userId: this.userId, cubeId: this.cubeId, ...memory.metadata },
    })
  }
}