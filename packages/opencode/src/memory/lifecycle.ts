import { LayerNode } from "@opencode-ai/core/effect/layer-node"
import { Effect, Layer } from "effect"
import { VectorStore } from "./vector-store"
import { EventV2Bridge } from "@/event-v2-bridge"
import { Config } from "@/config/config"
import { ConfigMemory } from "./config"

export const STORE_EVENTS = new Set([
  "session.next.tool.success",
  "session.next.compaction.ended",
  "session.next.step.ended",
])

const MAX_CONTENT_LENGTH = 500

export function extractContent(event: { type: string; data: unknown }): string | undefined {
  const data = (event.data ?? {}) as Record<string, unknown>
  switch (event.type) {
    case "session.next.tool.success": {
      const result = data.result as { title?: string; output?: string } | undefined
      const text = [result?.title, result?.output].filter(Boolean).join(" ")
      return text ? text.slice(0, MAX_CONTENT_LENGTH) : undefined
    }
    case "session.next.compaction.ended": {
      const text = data.text as string | undefined
      return text ? text.slice(0, MAX_CONTENT_LENGTH) : undefined
    }
    case "session.next.step.ended": {
      const finish = data.finish as string | undefined
      const files = data.files as string[] | undefined
      const parts = [finish, files?.length ? `${files.length} files changed` : undefined].filter(Boolean)
      return parts.length ? parts.join(", ").slice(0, MAX_CONTENT_LENGTH) : undefined
    }
    default:
      return undefined
  }
}

export function eventTypeToMemoryType(type: string): string {
  if (type.includes("tool.success")) return "action"
  if (type.includes("compaction")) return "summary"
  if (type.includes("step")) return "reasoning"
  return "event"
}

const layer = Layer.effectDiscard(
  Effect.gen(function* () {
    const events = yield* EventV2Bridge.Service
    const store = yield* VectorStore.Service
    const config = yield* Config.Service

    let stepCounter = 0

    const unsubscribe = yield* events.listen((event) =>
      Effect.gen(function* () {
        if (!STORE_EVENTS.has(event.type)) return
        const cfg = { ...ConfigMemory.defaults, ...((yield* config.get()).memory ?? {}) }
        if (!cfg.enabled || !cfg.autoStore) return

        const content = extractContent(event)
        if (!content) return

        if (event.type === "session.next.step.ended") {
          stepCounter++
          if (stepCounter % cfg.storeInterval! !== 0) return
        }

        const existing = yield* store.search(content, 1).pipe(Effect.catch(() => Effect.succeed([])))
        if (existing.length > 0 && existing[0].score > 0.95) return

        const sessionID = (event.data as { sessionID?: string } | undefined)?.sessionID
        yield* store
          .store({
            content,
            type: eventTypeToMemoryType(event.type),
            tags: event.type,
            session_id: sessionID,
          })
          .pipe(Effect.catch(() => Effect.void))
      }),
    )
    yield* Effect.addFinalizer(() => unsubscribe)
  }),
)

export const node = LayerNode.make({
  name: "memory-lifecycle",
  layer,
  deps: [VectorStore.node, EventV2Bridge.node, Config.node],
})

export * as Lifecycle from "./lifecycle"
