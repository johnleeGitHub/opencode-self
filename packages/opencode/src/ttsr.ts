import { Effect, Context, Layer, Schema } from "effect"
import { LayerNode } from "@opencode-ai/core/effect/layer-node"
import { FSUtil } from "@opencode-ai/core/fs-util"
import { Global } from "@opencode-ai/core/global"
import path from "path"

export const Rule = Schema.Struct({
  pattern: Schema.String,
  action: Schema.Literals(["interrupt", "repeat", "context"]),
  message: Schema.String,
})
export interface Rule extends Schema.Schema.Type<typeof Rule> {}

export interface Match {
  rule: Rule
  matched: string
}

export interface Interface {
  readonly scan: (text: string) => Effect.Effect<Match | undefined>
  readonly rules: Effect.Effect<readonly Rule[]>
}

export class Service extends Context.Service<Service, Interface>()("@opencode/TTSR") {}

const layer = Layer.effect(
  Service,
  Effect.gen(function* () {
    const fs = yield* FSUtil.Service
    const rulesDir = path.join(Global.Path.config, "rules.d")

    const loadRules = Effect.fn("TTSR.loadRules")(function* () {
      const entries = yield* fs.readDirectoryEntries(rulesDir).pipe(
        Effect.catch(() => Effect.succeed([] as FSUtil.DirEntry[])),
      )
      const ruleFiles = entries
        .filter((e) => e.type === "file" && e.name.endsWith(".json"))
        .map((e) => e.name)
        .sort()
      const rules: Rule[] = []
      for (const file of ruleFiles) {
        const content = yield* fs.readFileStringSafe(path.join(rulesDir, file))
        if (!content) continue
        const parsed = yield* Schema.decodeEffect(Schema.Array(Rule))(JSON.parse(content)).pipe(
          Effect.catch(() => Effect.succeed([] as Rule[])),
        )
        rules.push(...parsed)
      }
      return rules
    })

    const rules = yield* Effect.cached(loadRules)

    const scan = Effect.fn("TTSR.scan")(function* (text: string) {
      const list = yield* rules
      for (const rule of list) {
        const regex = new RegExp(rule.pattern, "m")
        const match = text.match(regex)
        if (match) {
          return { rule, matched: match[0] } satisfies Match
        }
      }
    })

    return Service.of({ scan, rules })
  }),
)

export const node = LayerNode.make({ service: Service, layer, deps: [FSUtil.node] })

export * as TTSR from "./ttsr"