import * as Tool from "./tool"
import { Effect, Schema, Duration } from "effect"
import { Config } from "@/config/config"
import { Agent } from "@/agent/agent"
import { Session } from "@/session/session"
import { MessageID } from "../session/schema"
import type { TaskPromptOps } from "./task"
import { ProviderV2 } from "@opencode-ai/core/provider"
import { ModelV2 } from "@opencode-ai/core/model"

const id = "moa"

const Parameters = Schema.Struct({
  prompt: Schema.String.annotate({ description: "The task prompt for MOA processing" }),
})

interface ProposerResult {
  model: string
  text: string
  weight?: number
  error?: string
}

export const MoaTool = Tool.define(
  id,
  Effect.gen(function* () {
    const config = yield* Config.Service
    const agent = yield* Agent.Service
    const sessions = yield* Session.Service

    const dispatchProposer = Effect.fn("MoaTool.dispatchProposer")(function* (
      proposer: { model: string; variant?: string; weight?: number },
      prompt: string,
      parentSessionID: string,
      parentAgent: string,
      parentMessageID: string,
      ctx: Tool.Context,
    ) {
      const next = yield* agent.get("general")
      if (!next) return yield* Effect.fail(new Error("Agent 'general' not found"))

      const [providerID, modelID] = proposer.model.includes("/")
        ? [ProviderV2.ID.make(proposer.model.split("/")[0]), ModelV2.ID.make(proposer.model.split("/").slice(1).join("/"))]
        : [ProviderV2.ID.make("opencode"), ModelV2.ID.make(proposer.model)]

      const nextSession = yield* sessions.create({
        parentID: parentSessionID as any,
        title: `MOA proposer: ${proposer.model}`,
        agent: "general",
        permission: [],
      })

      const ops = ctx.extra?.promptOps as TaskPromptOps
      if (!ops) return yield* Effect.fail(new Error("MoaTool requires promptOps in ctx.extra"))

      const parts = yield* ops.resolvePromptParts(prompt)
      const result = yield* ops.prompt({
        messageID: MessageID.ascending(),
        sessionID: nextSession.id,
        model: { providerID, modelID },
        variant: proposer.variant,
        agent: "general",
        parts,
      })

      const text = result.parts.findLast((item) => item.type === "text")?.text ?? ""
      return { model: proposer.model, text, weight: proposer.weight }
    })

    const aggregate = Effect.fn("MoaTool.aggregate")(function* (
      proposals: ProposerResult[],
      aggregator: { model: string; system?: string; strategy?: string },
      prompt: string,
      ctx: Tool.Context,
    ) {
      const [providerID, modelID] = aggregator.model.includes("/")
        ? [ProviderV2.ID.make(aggregator.model.split("/")[0]), ModelV2.ID.make(aggregator.model.split("/").slice(1).join("/"))]
        : [ProviderV2.ID.make("opencode"), ModelV2.ID.make(aggregator.model)]

      const ops = ctx.extra?.promptOps as TaskPromptOps
      if (!ops) return yield* Effect.fail(new Error("MoaTool requires promptOps in ctx.extra"))

      const proposalsBlock = proposals
        .map((p, i) => {
          const header = p.error
            ? `## Proposer ${i + 1} (${p.model}) — SKIPPED: ${p.error}`
            : `## Proposer ${i + 1} (${p.model})${p.weight ? ` (weight: ${p.weight})` : ""}`
          return `${header}\n\n${p.text || "(no output)"}`
        })
        .join("\n\n")

      const strategy = aggregator.strategy ?? "concatenate"
      const strategyInstruction =
        strategy === "vote"
          ? "Review all proposals above. Vote on the best elements and produce a final answer that incorporates the winning ideas."
          : strategy === "weighted"
            ? "Review all proposals above, taking into account each proposer's weight (higher weight = more influence). Produce a weighted synthesis."
            : "Review all proposals above and synthesize them into a coherent final answer. Resolve any conflicts between proposals."

      const session = yield* sessions.create({
        parentID: ctx.sessionID as any,
        title: "MOA aggregation",
        agent: "general",
        permission: [],
      })

      const parts = yield* ops.resolvePromptParts(
        `[Original Task]\n${prompt}\n\n[Proposals]\n${proposalsBlock}\n\n[Synthesis Instructions]\n${strategyInstruction}`,
      )

      const result = yield* ops.prompt({
        messageID: MessageID.ascending(),
        sessionID: session.id,
        model: { providerID, modelID },
        agent: "general",
        system: aggregator.system,
        parts,
      })

      return result.parts.findLast((item) => item.type === "text")?.text ?? ""
    })

    const run = Effect.fn("MoaTool.execute")(function* (
      params: Schema.Schema.Type<typeof Parameters>,
      ctx: Tool.Context,
    ) {
      const cfg = yield* config.get()
      const moa = cfg.moa
      if (!moa) {
        return yield* Effect.fail(new Error("MOA configuration not found. Set 'moa.proposers' and 'moa.aggregator' in opencode.jsonc"))
      }
      if (!moa.aggregator) {
        return yield* Effect.fail(new Error("MOA aggregator not configured. Set 'moa.aggregator' in opencode.jsonc"))
      }
      if (moa.proposers.length < 2) {
        return yield* Effect.fail(
          new Error("MOA requires at least 2 proposers. Set 'moa.proposers' with 2 or more entries in opencode.jsonc"),
        )
      }

      const proposerEffects = moa.proposers.map((proposer) =>
        Effect.timeout(
          dispatchProposer(
            proposer,
            params.prompt,
            ctx.sessionID,
            ctx.agent,
            ctx.messageID,
            ctx,
          ),
          Duration.minutes(5),
        ).pipe(
          Effect.catch((error) =>
            Effect.succeed({
              model: proposer.model,
              text: "",
              weight: proposer.weight,
              error: String(error),
            } as ProposerResult),
          ),
        ),
      )

      const proposals: ProposerResult[] = yield* Effect.all(proposerEffects, {
        concurrency: "unbounded",
      })

      const successful = proposals.filter((p) => !p.error && p.text.length > 0)
      if (successful.length === 0) {
        return yield* Effect.fail(
          new Error("All MOA proposers failed. No proposals were generated."),
        )
      }

      const synthesized = yield* aggregate(successful, moa.aggregator, params.prompt, ctx)

      const skipped = proposals.filter((p) => p.error)
      const metadata: Record<string, unknown> = {
        total_proposers: proposals.length,
        successful_proposers: successful.length,
        skipped_proposers: skipped.length,
        aggregator_model: moa.aggregator.model,
        strategy: moa.aggregator.strategy ?? "concatenate",
      }
      if (skipped.length > 0) {
        metadata.skipped_details = skipped.map((s) => ({ model: s.model, error: s.error }))
      }

      return {
        title: "MOA Result",
        metadata,
        output: synthesized,
      }
    })

    return {
      description:
        "Dispatch multiple proposer models in parallel and aggregate their outputs using a Mixture-of-Agents (MOA) workflow. Requires 'moa' configuration in opencode.jsonc.",
      parameters: Parameters,
      execute: (params: Schema.Schema.Type<typeof Parameters>, ctx: Tool.Context) =>
        run(params, ctx).pipe(Effect.orDie),
    }
  }),
)
