import { DateTime, Effect, Context, Layer, Schema } from "effect"
import { LayerNode } from "@opencode-ai/core/effect/layer-node"
import { Database } from "@opencode-ai/core/database/database"
import { SessionSchema } from "@opencode-ai/core/session/schema"
import { SessionHistory } from "@opencode-ai/core/session/history"
import { SessionMessage } from "@opencode-ai/core/session/message"
import { SessionTable, SessionMessageTable } from "@opencode-ai/core/session/sql"
import { Slug } from "@opencode-ai/core/util/slug"
import { eq } from "drizzle-orm"
import { ProjectV2 } from "@opencode-ai/core/project"
import { Location } from "@opencode-ai/core/location"
import { AbsolutePath } from "@opencode-ai/core/schema"

export const ForkInput = Schema.Struct({
  sessionID: SessionSchema.ID,
  messageIndex: Schema.optional(Schema.NonNegativeInt),
})
export type ForkInput = Schema.Schema.Type<typeof ForkInput>

export class ForkError extends Schema.TaggedErrorClass<ForkError>()("Session.ForkError", {
  message: Schema.String,
}) {}

export interface Interface {
  readonly fork: (input: ForkInput) => Effect.Effect<SessionSchema.Info, ForkError>
}

export class Service extends Context.Service<Service, Interface>()("@opencode/SessionFork") {}

const layer = Layer.effect(
  Service,
  Effect.gen(function* () {
    const { db } = yield* Database.Service

    const fork = Effect.fn("SessionFork.fork")(function* (input: ForkInput) {
      const original = yield* db
        .select()
        .from(SessionTable)
        .where(eq(SessionTable.id, input.sessionID))
        .get()
        .pipe(Effect.orDie)
      if (!original) return yield* Effect.fail(new ForkError({ message: `Session not found: ${input.sessionID}` }))

      const messages = yield* SessionHistory.load(db, input.sessionID)
      const cutoff = input.messageIndex ?? messages.length
      const snapshot = messages.slice(0, cutoff)

      const newID = SessionSchema.ID.make("ses_" + Slug.create())
      const now = Date.now()

      yield* Effect.logInfo("forking session", {
        from: input.sessionID,
        to: newID,
        messages: snapshot.length,
      })

      yield* db
        .insert(SessionTable)
        .values({
          id: newID,
          project_id: original.project_id,
          parent_id: original.id,
          slug: Slug.create(),
          directory: original.directory,
          title: `${original.title} (fork)`,
          version: "2",
          cost: 0,
          tokens_input: 0,
          tokens_output: 0,
          tokens_reasoning: 0,
          tokens_cache_read: 0,
          tokens_cache_write: 0,
          time_created: now,
          time_updated: now,
        })
        .run()
        .pipe(Effect.orDie)

      for (let i = 0; i < snapshot.length; i++) {
        const msg = snapshot[i]
        const seq = i + 1
        yield* db
          .insert(SessionMessageTable)
          .values({
            id: SessionMessage.ID.create(),
            session_id: newID,
            type: msg.type,
            seq,
            data: msg as never,
            time_created: now,
            time_updated: now,
          })
          .run()
          .pipe(Effect.orDie)
      }

      const row = yield* db
        .select()
        .from(SessionTable)
        .where(eq(SessionTable.id, newID))
        .get()
        .pipe(Effect.orDie)
      if (!row) return yield* Effect.fail(new ForkError({ message: "Failed to read forked session" }))

      return SessionSchema.Info.make({
        id: SessionSchema.ID.make(row.id),
        parentID: row.parent_id ? SessionSchema.ID.make(row.parent_id) : undefined,
        projectID: ProjectV2.ID.make(row.project_id),
        title: row.title,
        agent: row.agent ? (row.agent as any) : undefined,
        cost: row.cost,
        tokens: {
          input: row.tokens_input,
          output: row.tokens_output,
          reasoning: row.tokens_reasoning,
          cache: { read: row.tokens_cache_read, write: row.tokens_cache_write },
        },
        time: {
          created: DateTime.makeUnsafe(row.time_created),
          updated: DateTime.makeUnsafe(row.time_updated),
        },
        location: Location.Ref.make({
          directory: AbsolutePath.make(row.directory),
          workspaceID: row.workspace_id ? (row.workspace_id as any) : undefined,
        }),
      })
    })

    return Service.of({ fork })
  }),
)

export const node = LayerNode.make({
  service: Service,
  layer,
  deps: [Database.node],
})

export * as SessionFork from "./fork"