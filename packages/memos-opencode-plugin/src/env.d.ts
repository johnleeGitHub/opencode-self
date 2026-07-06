declare module "@memtensor/memos" {
  export class MemosClient {
    constructor(config: { apiKey: string; baseUrl?: string })
    search(params: {
      query: string
      memoryLimitNumber?: number
      relativity?: number
      includePreference?: boolean
      includeToolMemory?: boolean
      includeSkill?: boolean
    }): Promise<{
      memories?: Array<{ content?: string; excerpt?: string; chunkId?: string; score?: number }>
    }>
    store(params: {
      content: string
      metadata?: Record<string, unknown>
    }): Promise<{ id: string }>
  }
}
