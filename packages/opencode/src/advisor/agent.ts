import { Context, Effect, Layer, Option } from "effect"
import * as Stream from "effect/Stream"
import { makeGlobalNode } from "@opencode-ai/core/effect/app-node"
import { Config } from "@/config/config"
import { LLM } from "@/session/llm"
import { LLMEvent } from "@opencode-ai/llm"
import { Provider } from "@/provider/provider"
import { Agent } from "@/agent/agent"
import { MessageV2 } from "@/session/message-v2"
import { Service as AdvisorStore, node as AdvisorStoreNode } from "./store"
import type { SessionV1 } from "@opencode-ai/core/v1/session"

export interface Interface {
  readonly analyze: (input: {
    sessionID: string
    messages: SessionV1.WithParts[]
  }) => Effect.Effect<void>
}

export class Service extends Context.Service<Service, Interface>()("@opencode/AdvisorAgent") {}

const ADVICE_PROMPT = `You are a code review advisor. Review the following conversation turn and provide brief, actionable advice if you see issues.

Focus on:
- Code correctness and edge cases
- Design decisions that could be improved
- Potential bugs or regressions
- Missing error handling

If everything looks reasonable, respond with "No issues found."
If you see something, prefix with [nit], [concern], or [blocker].

Keep your response under 200 characters.`

const layer = Layer.effect(
  Service,
  Effect.gen(function* () {
    const llm = yield* LLM.Service
    const provider = yield* Provider.Service
    const agents = yield* Agent.Service
    const store = yield* AdvisorStore
    const config = yield* Config.Service

    const analyze = Effect.fn("AdvisorAgent.analyze")(function* (input: {
      sessionID: string
      messages: SessionV1.WithParts[]
    }) {
      const ag = yield* agents.get("advisor").pipe(Effect.option)
      if (Option.isNone(ag)) return
      const info = yield* config.getGlobal()
      if (info.agent?.advisor?.disable) return
      const agent = ag.value
      const modelOpt = agent.model
        ? yield* provider.getModel(agent.model.providerID, agent.model.modelID).pipe(Effect.option)
        : yield* provider.defaultModel().pipe(Effect.flatMap((r) => provider.getModel(r.providerID, r.modelID))).pipe(Effect.option)
      if (Option.isNone(modelOpt)) return
      const m = modelOpt.value

      const msgs = yield* MessageV2.toModelMessagesEffect(input.messages, m)

      const lastUser = MessageV2.latest(input.messages).user ?? ({
        id: "advisor",
        sessionID: input.sessionID,
        role: "user" as const,
        time: { created: Date.now() },
        agent: "advisor",
        model: { providerID: m.providerID, modelID: m.id },
      } as any)

      const result = yield* llm
        .stream({
          agent,
          user: lastUser,
          system: [],
          small: true,
          tools: {},
          model: m,
          sessionID: input.sessionID,
          retries: 1,
          messages: [{ role: "user", content: ADVICE_PROMPT }, ...msgs],
        })
        .pipe(
          Stream.filter(LLMEvent.is.textDelta),
          Stream.map((e) => e.text),
          Stream.mkString,
          Effect.option,
        )
      if (Option.isNone(result)) return
      const advice = result.value.trim()
      if (!advice || advice === "No issues found.") return


      const severity = advice.startsWith("[blocker]")
        ? "blocker"
        : advice.startsWith("[concern]")
          ? "concern"
          : "nit"

      const clean = advice.replace(/^\[(nit|concern|blocker)\]\s*/i, "")
      yield* store.add({
        sessionID: input.sessionID,
        severity,
        message: clean,
        hash: simpleHash(advice),
        timestamp: Date.now(),
      })
    })

    const wrapped = (input: { sessionID: string; messages: SessionV1.WithParts[] }) =>
      analyze(input).pipe(Effect.ignore)

    return Service.of({ analyze: wrapped })
  }),
)

function simpleHash(s: string): string {
  let h = 0
  for (let i = 0; i < s.length; i++) {
    h = ((h << 5) - h + s.charCodeAt(i)) | 0
  }
  return "h" + Math.abs(h).toString(36)
}

export const node = makeGlobalNode({ service: Service, layer, deps: [Config.node, LLM.node, Provider.node, Agent.node, AdvisorStoreNode] })
