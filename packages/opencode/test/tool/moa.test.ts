import { afterEach, describe, expect } from "bun:test"
import { SessionV1 } from "@opencode-ai/core/v1/session"
import { Database } from "@opencode-ai/core/database/database"
import { LayerNode } from "@opencode-ai/core/effect/layer-node"
import { SessionProjector } from "@opencode-ai/core/session/projector"
import { Effect, Layer } from "effect"
import { Agent } from "../../src/agent/agent"
import { BackgroundJob } from "@/background/job"
import { EventV2Bridge } from "@/event-v2-bridge"
import { Config } from "@/config/config"
import { CrossSpawnSpawner } from "@opencode-ai/core/cross-spawn-spawner"
import { Ripgrep } from "@opencode-ai/core/ripgrep"
import { Session } from "@/session/session"
import type { SessionPrompt } from "../../src/session/prompt"
import { MessageID, PartID } from "../../src/session/schema"
import { SessionRunState } from "@/session/run-state"
import { SessionStatus } from "@/session/status"
import { MoaTool } from "../../src/tool/moa"
import type { TaskPromptOps } from "../../src/tool/task"
import { Truncate } from "@/tool/truncate"
import { ToolRegistry } from "@/tool/registry"
import { RuntimeFlags } from "@/effect/runtime-flags"
import { disposeAllInstances } from "../fixture/fixture"
import { testEffect } from "../lib/effect"
import { ProviderV2 } from "@opencode-ai/core/provider"
import { ModelV2 } from "@opencode-ai/core/model"

afterEach(async () => {
  await disposeAllInstances()
})

const ref = {
  providerID: ProviderV2.ID.make("test"),
  modelID: ModelV2.ID.make("test-model"),
}

const layer = (flags: Partial<RuntimeFlags.Info> = {}) =>
  LayerNode.compile(
    LayerNode.group([
      Agent.node,
      BackgroundJob.node,
      EventV2Bridge.node,
      Config.node,
      CrossSpawnSpawner.node,
      Session.node,
      SessionProjector.node,
      SessionRunState.node,
      SessionStatus.node,
      Truncate.node,
      ToolRegistry.node,
      Database.node,
      RuntimeFlags.node,
      Ripgrep.node,
    ]),
    [[RuntimeFlags.node, RuntimeFlags.layer(flags)]],
  )

const it = testEffect(layer())

function stubOps(opts?: {
  onPrompt?: (input: SessionPrompt.PromptInput) => void
  text?: string
  texts?: Record<string, string>
}): TaskPromptOps {
  return {
    cancel: () => Effect.void,
    resolvePromptParts: (template) => Effect.succeed([{ type: "text" as const, text: template }]),
    prompt: (input) =>
      Effect.sync(() => {
        opts?.onPrompt?.(input)
        const modelKey = input.model ? `${input.model.providerID}/${input.model.modelID}` : ""
        const text =
          (opts?.texts && modelKey && opts.texts[modelKey]) || opts?.text || "done"
        return reply(input, text)
      }),
  }
}

function reply(input: SessionPrompt.PromptInput, text: string): SessionV1.WithParts {
  const id = MessageID.ascending()
  return {
    info: {
      id,
      role: "assistant",
      parentID: input.messageID ?? MessageID.ascending(),
      sessionID: input.sessionID,
      mode: input.agent ?? "general",
      agent: input.agent ?? "general",
      cost: 0,
      path: { cwd: "/tmp", root: "/tmp" },
      tokens: { input: 0, output: 0, reasoning: 0, cache: { read: 0, write: 0 } },
      modelID: input.model?.modelID ?? ref.modelID,
      providerID: input.model?.providerID ?? ref.providerID,
      time: { created: Date.now() },
      finish: "stop",
    },
    parts: [
      {
        id: PartID.ascending(),
        messageID: id,
        sessionID: input.sessionID,
        type: "text",
        text,
      },
    ],
  }
}

const moaConfig = {
  proposers: [
    { model: "test/model-a" },
    { model: "test/model-b" },
  ],
  aggregator: { model: "test/agg" },
}

describe("tool.moa", () => {
  it.instance(
    "fails when MOA config is not set",
    () =>
      Effect.gen(function* () {
        const sessions = yield* Session.Service
        const chat = yield* sessions.create({ title: "MOA test" })
        const assistantID = MessageID.ascending()

        const tool = yield* MoaTool
        const def = yield* tool.init()
        const promptOps = stubOps()

        const result = yield* def
          .execute(
            { prompt: "summarize X" },
            {
              sessionID: chat.id,
              messageID: assistantID,
              agent: "build",
              abort: new AbortController().signal,
              extra: { promptOps },
              messages: [],
              metadata: () => Effect.void,
              ask: () => Effect.void,
            },
          )
          .pipe(Effect.exit)

        expect(result._tag).toBe("Failure")
      }),
    { config: {} },
  )

  it.instance(
    "fails when fewer than 2 proposers configured",
    () =>
      Effect.gen(function* () {
        const sessions = yield* Session.Service
        const chat = yield* sessions.create({ title: "MOA test" })
        const assistantID = MessageID.ascending()

        const tool = yield* MoaTool
        const def = yield* tool.init()
        const promptOps = stubOps()

        const result = yield* def
          .execute(
            { prompt: "summarize X" },
            {
              sessionID: chat.id,
              messageID: assistantID,
              agent: "build",
              abort: new AbortController().signal,
              extra: { promptOps },
              messages: [],
              metadata: () => Effect.void,
              ask: () => Effect.void,
            },
          )
          .pipe(Effect.exit)

        expect(result._tag).toBe("Failure")
      }),
    {
      config: {
        moa: {
          proposers: [{ model: "test/only-one" }],
          aggregator: { model: "test/agg" },
        },
      },
    },
  )

  it.instance(
    "dispatches proposers in parallel and aggregates",
    () =>
      Effect.gen(function* () {
        const sessions = yield* Session.Service
        const chat = yield* sessions.create({ title: "MOA test" })
        const assistantID = MessageID.ascending()

        const tool = yield* MoaTool
        const def = yield* tool.init()

        const seen: SessionPrompt.PromptInput[] = []
        const promptOps = stubOps({
          onPrompt: (input) => seen.push(input),
          texts: {
            "test/model-a": "proposal A",
            "test/model-b": "proposal B",
            "test/agg": "synthesized result",
          },
        })

        const result = yield* def.execute(
          { prompt: "summarize X" },
          {
            sessionID: chat.id,
            messageID: assistantID,
            agent: "build",
            abort: new AbortController().signal,
            extra: { promptOps },
            messages: [],
            metadata: () => Effect.void,
            ask: () => Effect.void,
          },
        )

        expect(result.output).toBe("synthesized result")
        expect(result.metadata.total_proposers).toBe(2)
        expect(result.metadata.successful_proposers).toBe(2)
        expect(result.metadata.skipped_proposers).toBe(0)
        expect(result.metadata.aggregator_model).toBe("test/agg")
        expect(result.metadata.strategy).toBe("concatenate")

        const proposerCalls = seen.filter((s) => s.model?.modelID === "model-a" || s.model?.modelID === "model-b")
        expect(proposerCalls).toHaveLength(2)
        const aggCalls = seen.filter((s) => s.model?.modelID === "agg")
        expect(aggCalls).toHaveLength(1)
        const aggPrompt = aggCalls[0]
        expect(aggPrompt).toBeDefined()
        const aggText = aggPrompt!.parts.find((p) => p.type === "text")?.text ?? ""
        expect(aggText).toContain("proposal A")
        expect(aggText).toContain("proposal B")
      }),
    { config: { moa: moaConfig } },
  )

  it.instance(
    "passes aggregator.system through to the prompt call",
    () =>
      Effect.gen(function* () {
        const sessions = yield* Session.Service
        const chat = yield* sessions.create({ title: "MOA test" })
        const assistantID = MessageID.ascending()

        const tool = yield* MoaTool
        const def = yield* tool.init()

        const seen: SessionPrompt.PromptInput[] = []
        const promptOps = stubOps({
          onPrompt: (input) => seen.push(input),
          texts: {
            "test/model-a": "proposal A",
            "test/model-b": "proposal B",
            "test/agg": "synthesized result",
          },
        })

        const result = yield* def.execute(
          { prompt: "summarize X" },
          {
            sessionID: chat.id,
            messageID: assistantID,
            agent: "build",
            abort: new AbortController().signal,
            extra: { promptOps },
            messages: [],
            metadata: () => Effect.void,
            ask: () => Effect.void,
          },
        )

        expect(result.output).toBe("synthesized result")
        const aggCalls = seen.filter((s) => s.model?.modelID === "agg")
        expect(aggCalls).toHaveLength(1)
        expect(aggCalls[0].system).toBe("You are a synthesis expert. Be concise.")
      }),
    {
      config: {
        moa: {
          proposers: [
            { model: "test/model-a" },
            { model: "test/model-b" },
          ],
          aggregator: {
            model: "test/agg",
            system: "You are a synthesis expert. Be concise.",
          },
        },
      },
    },
  )

  it.instance(
    "fails when all proposers fail",
    () =>
      Effect.gen(function* () {
        const sessions = yield* Session.Service
        const chat = yield* sessions.create({ title: "MOA test" })
        const assistantID = MessageID.ascending()

        const tool = yield* MoaTool
        const def = yield* tool.init()
        const promptOps: TaskPromptOps = {
          cancel: () => Effect.void,
          resolvePromptParts: (template) => Effect.succeed([{ type: "text" as const, text: template }]),
          prompt: (() => Effect.fail(new Error("proposer blew up"))) as any,
        }

        const result = yield* def
          .execute(
            { prompt: "summarize X" },
            {
              sessionID: chat.id,
              messageID: assistantID,
              agent: "build",
              abort: new AbortController().signal,
              extra: { promptOps },
              messages: [],
              metadata: () => Effect.void,
              ask: () => Effect.void,
            },
          )
          .pipe(Effect.exit)

        expect(result._tag).toBe("Failure")
      }),
    { config: { moa: moaConfig } },
  )

  it.instance(
    "aggregates partial success when some proposers fail",
    () =>
      Effect.gen(function* () {
        const sessions = yield* Session.Service
        const chat = yield* sessions.create({ title: "MOA test" })
        const assistantID = MessageID.ascending()

        const tool = yield* MoaTool
        const def = yield* tool.init()

        const seen: SessionPrompt.PromptInput[] = []
        const promptOps: TaskPromptOps = {
          cancel: () => Effect.void,
          resolvePromptParts: (template) => Effect.succeed([{ type: "text" as const, text: template }]),
          prompt: ((input: SessionPrompt.PromptInput) =>
            Effect.gen(function* () {
              seen.push(input)
              const modelID = input.model?.modelID
              if (modelID === "model-a") return reply(input, "good proposal A")
              if (modelID === "model-b") return yield* Effect.fail(new Error("model-b crashed"))
              return reply(input, "synthesized from A only")
            })) as any,
        }

        const result = yield* def.execute(
          { prompt: "summarize X" },
          {
            sessionID: chat.id,
            messageID: assistantID,
            agent: "build",
            abort: new AbortController().signal,
            extra: { promptOps },
            messages: [],
            metadata: () => Effect.void,
            ask: () => Effect.void,
          },
        )

        expect(result.output).toBe("synthesized from A only")
        expect(result.metadata.total_proposers).toBe(2)
        expect(result.metadata.successful_proposers).toBe(1)
        expect(result.metadata.skipped_proposers).toBe(1)
        expect(result.metadata.skipped_details).toEqual([
          { model: "test/model-b", error: expect.any(String) },
        ])
      }),
    { config: { moa: moaConfig } },
  )
})
