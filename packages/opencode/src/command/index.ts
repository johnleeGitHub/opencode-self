import { LayerNode } from "@opencode-ai/core/effect/layer-node"
import path from "path"
import { InstanceState } from "@/effect/instance-state"
import { EffectBridge } from "@/effect/bridge"
import type { InstanceContext } from "@/project/instance-context"
import { Effect, Layer, Context, Schema, Option } from "effect"
import { Config } from "@/config/config"
import { MCP } from "../mcp"
import { Skill } from "../skill"
import PROMPT_INITIALIZE from "./template/initialize.txt"
import PROMPT_REVIEW from "./template/review.txt"
import PROMPT_GOAL from "./template/goal.txt"
import { LegacyEvent } from "@opencode-ai/schema/legacy-event"
import PROMPT_LEARN from "./template/learn.txt"
import PROMPT_MOA from "./template/moa.txt"
import PROMPT_TTSR from "./template/ttsr.txt"
import PROMPT_PLUGIN from "./template/plugin.txt"
import PROMPT_ADVISOR from "./template/advisor.txt"
import { Service as AdvisorStore, node as AdvisorStoreNode } from "@/advisor/store"
import { Service as AgentService, node as AgentNode } from "@/agent/agent"
import { VectorStore } from "@/memory/vector-store"
import { Session } from "@/session/session"

type State = {
  commands: Record<string, Info>
}

export const Event = {
  Executed: LegacyEvent.CommandExecuted,
}

export const Info = Schema.Struct({
  name: Schema.String,
  description: Schema.optional(Schema.String),
  agent: Schema.optional(Schema.String),
  model: Schema.optional(Schema.String),
  source: Schema.optional(Schema.Literals(["command", "mcp", "skill"])),
  // Some command templates are lazy promises from MCP prompt resolution.
  template: Schema.Unknown,
  subtask: Schema.optional(Schema.Boolean),
  hints: Schema.Array(Schema.String),
}).annotate({ identifier: "Command" })

export type Info = Omit<Schema.Schema.Type<typeof Info>, "template"> & { template: ((sessionID: string) => Promise<string> | string) | Promise<string> | string }

export function hints(template: string) {
  const result: string[] = []
  const numbered = template.match(/\$\d+/g)
  if (numbered) {
    for (const match of [...new Set(numbered)].sort()) result.push(match)
  }
  if (template.includes("$ARGUMENTS")) result.push("$ARGUMENTS")
  return result
}

export const Default = {
  INIT: "init",
  REVIEW: "review",
  GOAL: "goal",
} as const

export interface Interface {
  readonly get: (name: string) => Effect.Effect<Info | undefined>
  readonly list: () => Effect.Effect<Info[]>
}

export class Service extends Context.Service<Service, Interface>()("@opencode/Command") {}

const layer = Layer.effect(
  Service,
  Effect.gen(function* () {
    const config = yield* Config.Service
    const mcp = yield* MCP.Service
    const skill = yield* Skill.Service

    const init = Effect.fn("Command.state")(function* (ctx: InstanceContext) {
      const cfg = yield* config.get()
      const bridge = yield* EffectBridge.make()
      const commands: Record<string, Info> = {}

      commands[Default.INIT] = {
        name: Default.INIT,
        description: "guided AGENTS.md setup",
        source: "command",
        get template() {
          return PROMPT_INITIALIZE.replace("${path}", ctx.worktree)
        },
        hints: hints(PROMPT_INITIALIZE),
      }
      commands[Default.REVIEW] = {
        name: Default.REVIEW,
        description: "review changes [commit|branch|pr], defaults to uncommitted",
        source: "command",
        get template() {
          return PROMPT_REVIEW.replace("${path}", ctx.worktree)
        },
        subtask: true,
        hints: hints(PROMPT_REVIEW),
      }
      commands[Default.GOAL] = {
        name: Default.GOAL,
        description: "Set a completion goal and work autonomously toward it",
        source: "command",
        template: PROMPT_GOAL,
        hints: hints(PROMPT_GOAL),
      }
      commands.learn = {
        name: "learn",
        description: "Analyze recent session history and extract patterns into a SKILL.md file",
        source: "command",
        template(sessionID: string) {
          return bridge.promise(
            Effect.gen(function* () {
              const vs = yield* VectorStore.Service
              const memories = yield* vs.search("*", 20)
              const sessionsSvc = yield* Session.Service
              const recent = yield* sessionsSvc.list({ limit: 10 })
              const memoriesBlock = memories.length === 0
                ? "No prior memories found."
                : memories.map((m) => `- [${m.type ?? "general"}] ${m.content}`).join("\n")
              const sessionsBlock = recent.length === 0
                ? "No recent sessions found."
                : recent.map((s) => `- ${s.title} (${s.agent ?? "unknown"}, ${new Date(s.time.created).toISOString().split("T")[0]})`).join("\n")
              return PROMPT_LEARN
                .replace("${memories}", memoriesBlock)
                .replace("${sessions}", sessionsBlock)
            }),
          )
        },
        hints: hints(PROMPT_LEARN),
      }
      commands.moa = {
        name: "moa",
        description: "Run a Mixture-of-Agents workflow — dispatches multiple models in parallel and aggregates outputs",
        source: "command",
        template: PROMPT_MOA,
        hints: hints(PROMPT_MOA),
      }
      commands.ttsr = {
        name: "ttsr",
        description: "Run a Test-Teach-Self-Review workflow for systematic implementation",
        source: "command",
        template: PROMPT_TTSR,
        hints: hints(PROMPT_TTSR),
      }
      commands.plugin = {
        name: "plugin",
        description: "Discover and install OpenCode plugins via npm",
        source: "command",
        template: PROMPT_PLUGIN,
        hints: hints(PROMPT_PLUGIN),
      }
      commands.advisor = {
        name: "advisor",
        description: "Session health advisor — analyze current session for issues and recommendations",
        source: "command",
        template(sessionID: string) {
          return bridge.promise(
            Effect.gen(function* () {
              const agents = yield* AgentService
              const ag = yield* agents.get("advisor").pipe(Effect.option)
              const modelMissing = Option.isNone(ag) || !ag.value.model

              let hint = ""
              if (modelMissing) {
                hint = [
                  "> **⚠️ Advisor 模型未配置**",
                  "> 后台 advisor 分析（第二模型自动审查每轮对话）当前不生效。",
                  "> 在 `opencode.json` 中配置 advisor 使用的模型即可：",
                  "> ```json",
                  '> { "agent": { "advisor": { "model": { "providerID": "anthropic", "modelID": "claude-sonnet-4" } } } }',
                  "> ```",
                  "> ⚠️ **注意**：建议配置一个与主模型不同的**轻量模型**（如 `gpt-4o-mini`、`claude-haiku`），",
                  "> 否则 advisor 和主 agent 使用同一模型，每轮对话消耗双倍 token 且价值不大。",
                  "> 不配置此字段时 advisor 将默认使用主模型（`defaultModel`），同样存在此问题。",
                ].join("\n")
              }

              const store = yield* AdvisorStore
              const notes = yield* store.get(sessionID)
              const severityOrder: Record<string, number> = { blocker: 0, concern: 1, nit: 2 }
              const sorted = [...notes].sort((a, b) => (severityOrder[a.severity] ?? 3) - (severityOrder[b.severity] ?? 3))
              const data = sorted.length === 0
                ? "\n\nNo review notes recorded for this session yet."
                : "\n\n## Advisor Review Notes\n" +
                  sorted.map((n) => `- [${n.severity}] ${n.message}`).join("\n") +
                  "\n\nAnalyze the above review notes alongside the session context and provide actionable recommendations."
              return hint ? hint + "\n\n" + PROMPT_ADVISOR + data : PROMPT_ADVISOR + data
            }),
          )
        },
        hints: hints(PROMPT_ADVISOR),
      }

      for (const [name, command] of Object.entries(cfg.command ?? {})) {
        commands[name] = {
          name,
          agent: command.agent,
          model: command.model,
          description: command.description,
          source: "command",
          get template() {
            return command.template
          },
          subtask: command.subtask,
          hints: hints(command.template),
        }
      }

      for (const [name, prompt] of Object.entries(yield* mcp.prompts())) {
        commands[name] = {
          name,
          source: "mcp",
          description: prompt.description,
          get template() {
            return bridge.promise(
              mcp
                .getPrompt(
                  prompt.client,
                  prompt.name,
                  prompt.arguments
                    ? Object.fromEntries(prompt.arguments.map((argument, i) => [argument.name, `$${i + 1}`]))
                    : {},
                )
                .pipe(
                  Effect.map(
                    (template) =>
                      template?.messages
                        .map((message) => (message.content.type === "text" ? message.content.text : ""))
                        .join("\n") || "",
                  ),
                ),
            )
          },
          hints: prompt.arguments?.map((_, i) => `$${i + 1}`) ?? [],
        }
      }

      for (const item of yield* skill.all()) {
        if (commands[item.name]) continue
        const dir = item.location === "<built-in>" ? undefined : path.dirname(item.location)
        commands[item.name] = {
          name: item.name,
          description: item.description,
          source: "skill",
          get template() {
            if (!dir) return item.content
            return [
              item.content,
              "",
              `Base directory for this skill: ${dir}`,
              "Relative paths in this skill (e.g., scripts/, references/) are relative to this base directory.",
            ].join("\n")
          },
          hints: [],
        }
      }

      return {
        commands,
      }
    })

    const state = yield* InstanceState.make<State>((ctx) => init(ctx))

    const get = Effect.fn("Command.get")(function* (name: string) {
      const s = yield* InstanceState.get(state)
      return s.commands[name]
    })

    const list = Effect.fn("Command.list")(function* () {
      const s = yield* InstanceState.get(state)
      return Object.values(s.commands).map((c) => ({
        ...c,
        template: typeof c.template === "function" ? "" : c.template,
      }))
    })

    return Service.of({ get, list })
  }),
)
export const node = LayerNode.make({ service: Service, layer: layer, deps: [Config.node, MCP.node, Skill.node] })

export * as Command from "."
