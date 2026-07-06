import { Effect, Context, Layer, Schema } from "effect"
import { LayerNode } from "@opencode-ai/core/effect/layer-node"
import { AppProcess } from "@opencode-ai/core/process"
import { ChildProcess } from "effect/unstable/process"
import { Git } from "../git"

export const AutoPRConfig = Schema.Struct({
  enabled: Schema.Boolean,
  baseBranch: Schema.String,
  draft: Schema.Boolean,
})
export interface AutoPRConfig extends Schema.Schema.Type<typeof AutoPRConfig> {}

export interface Interface {
  readonly run: (input: { cwd: string; config: AutoPRConfig }) => Effect.Effect<string>
}

export class Service extends Context.Service<Service, Interface>()("@opencode/AutoPR") {}

const layer = Layer.effect(
  Service,
  Effect.gen(function* () {
    const git = yield* Git.Service
    const appProcess = yield* AppProcess.Service

    const run = Effect.fn("AutoPR.run")(function* (input: { cwd: string; config: AutoPRConfig }) {
      const branch = yield* git.branch(input.cwd)
      if (!branch) return yield* Effect.die("No git branch found")
      yield* Effect.logInfo("auto-pr: committing changes", { branch, cwd: input.cwd })
      yield* git.run(["add", "-A"], { cwd: input.cwd })
      yield* git.run(["commit", "--allow-empty", "-m", `auto: ${branch}`], { cwd: input.cwd }).pipe(
        Effect.catch(() => Effect.void),
      )
      const remote = yield* git.run(["remote", "get-url", "origin"], { cwd: input.cwd }).pipe(
        Effect.map((r) => r.text().trim()),
        Effect.catch(() => Effect.succeed("")),
      )
      if (!remote) return yield* Effect.die("No git remote configured")
      yield* git.run(["push", "-u", "origin", branch], { cwd: input.cwd })
      const result = yield* appProcess
        .run(
          ChildProcess.make("gh", [
            "pr",
            "create",
            "--fill",
            "--base", input.config.baseBranch,
            ...(input.config.draft ? ["--draft"] : []),
          ], {
            cwd: input.cwd,
            stdout: "pipe",
            stderr: "pipe",
          }),
        )
        .pipe(Effect.map((r) => r.stdout.toString().trim()))
      yield* Effect.logInfo("auto-pr: created", { url: result })
      return result
    })

    return Service.of({ run })
  }),
)

export const node = LayerNode.make({ service: Service, layer, deps: [Git.node, AppProcess.node] })

export * as AutoPR from "./auto-pr"