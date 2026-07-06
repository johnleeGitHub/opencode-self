import { Provider } from "@/provider/provider"
import { serviceUse } from "@opencode-ai/core/effect/service-use"
import { Effect, Context, Layer, Schema } from "effect"
import { streamText } from "ai"

export const MoAModel = Schema.Struct({
  provider: Schema.String,
  model: Schema.String,
  maxTokens: Schema.optional(Schema.Finite),
})
export type MoAModel = Schema.Schema.Type<typeof MoAModel>

export const MoAConfig = Schema.Struct({
  referenceModels: Schema.Array(MoAModel),
  aggregator: MoAModel,
  budget: Schema.Finite,
})
export type MoAConfig = Schema.Schema.Type<typeof MoAConfig>

export class MoANotConfigured extends Schema.TaggedErrorClass<MoANotConfigured>()("MoANotConfigured", {}) {
  override get message() {
    return "MOA is not configured"
  }
}

export class MoABudgetExceeded extends Schema.TaggedErrorClass<MoABudgetExceeded>()("MoABudgetExceeded", {
  cost: Schema.Finite,
  budget: Schema.Finite,
}) {
  override get message() {
    return `MOA budget exceeded: $${this.cost.toFixed(4)} > $${this.budget.toFixed(4)}`
  }
}

export interface MoAResult {
  result: string
  cost: number
  references: string[]
}

export interface Interface {
  readonly run: (prompt: string) => Effect.Effect<MoAResult, MoANotConfigured | MoABudgetExceeded>
}

export class Service extends Context.Service<Service, Interface>()("@opencode/MoA") {}

export const use = serviceUse(Service)

function estimateCost(inputTokens: number, outputTokens: number, model: Provider.Model): number {
  const inputCost = (inputTokens / 1_000_000) * model.cost.input
  const outputCost = (outputTokens / 1_000_000) * model.cost.output
  return inputCost + outputCost
}

export const layer = (config: MoAConfig) =>
  Layer.effect(
    Service,
    Effect.gen(function* () {
      const provider = yield* Provider.Service

      const run = Effect.fn("MoA.run")(function* (prompt: string) {
        const refModels = yield* Effect.all(
          config.referenceModels.map((m) =>
            provider.getModel(m.provider as any, m.model as any).pipe(
              Effect.map((model) => ({ model, spec: m })),
              Effect.catchAll(() => Effect.succeed(undefined)),
            ),
          ),
          { concurrency: "unbounded" },
        )

        const available = refModels.filter((m): m is NonNullable<typeof m> => m !== undefined)
        if (available.length === 0) {
          return yield* new MoANotConfigured()
        }

        const refLanguages = yield* Effect.all(
          available.map(({ model, spec }) =>
            provider.getLanguage(model).pipe(
              Effect.map((lang) => ({ lang, model, spec })),
              Effect.catchAll(() => Effect.succeed(undefined)),
            ),
          ),
          { concurrency: "unbounded" },
        )

        const refCalls = refLanguages
          .filter((item): item is NonNullable<typeof item> => item !== undefined)
          .map(({ lang, model, spec }) =>
            Effect.tryPromise(async () => {
              const result = await streamText({
                model: lang,
                messages: [{ role: "user", content: prompt }],
                maxTokens: spec.maxTokens ?? undefined,
              })
              const text = await result.text
              const usage = await result.usage
              const cost = estimateCost(usage.promptTokens, usage.completionTokens, model)
              return { text, cost }
            }).pipe(Effect.catchAll(() => Effect.succeed(undefined as { text: string; cost: number } | undefined))),
          )

        const refOutcomes = yield* Effect.all(refCalls, { concurrency: "unbounded" })

        const refResults: string[] = []
        let totalCost = 0
        for (const outcome of refOutcomes) {
          if (outcome) {
            refResults.push(outcome.text)
            totalCost += outcome.cost
          }
        }

        if (refResults.length === 0) {
          return yield* new MoANotConfigured()
        }

        const aggSpec = config.aggregator
        const aggModel = yield* provider.getModel(aggSpec.provider as any, aggSpec.model as any)
        const aggLanguage = yield* provider.getLanguage(aggModel)

        const refBlock = refResults.map((text, i) => `Reference ${i + 1}:\n${text}`).join("\n\n")
        const aggPrompt = [
          `Synthesize the best possible answer from the following reference responses.`,
          `Question: ${prompt}`,
          refBlock,
        ].join("\n\n")

        const aggResult = yield* Effect.tryPromise(async () => {
          const result = await streamText({
            model: aggLanguage,
            messages: [{ role: "user", content: aggPrompt }],
            maxTokens: aggSpec.maxTokens ?? 4096,
          })
          const text = await result.text
          const usage = await result.usage
          const cost = estimateCost(usage.promptTokens, usage.completionTokens, aggModel)
          return { text, cost }
        })

        const finalCost = totalCost + aggResult.cost
        if (finalCost > config.budget) {
          return yield* new MoABudgetExceeded({ cost: finalCost, budget: config.budget })
        }

        return { result: aggResult.text, cost: finalCost, references: refResults }
      })

      return Service.of({ run })
    }),
  )

export * as MoA from "./moa"