import { afterEach, describe, expect, test } from "bun:test"
import path from "path"
import { Effect, Layer } from "effect"
import { LayerNode } from "@opencode-ai/core/effect/layer-node"
import { Command } from "../../src/command"
import { Config } from "@/config/config"
import { MCP } from "../../src/mcp"
import { Skill } from "../../src/skill"
import { disposeAllInstances } from "../fixture/fixture"
import { testEffect } from "../lib/effect"
import { TestConfig } from "../fixture/config"
import { InstanceState } from "@/effect/instance-state"
import { RuntimeFlags } from "@/effect/runtime-flags"
import PROMPT_MOA from "../../src/command/template/moa.txt"

afterEach(async () => {
  await disposeAllInstances()
})

// Stub MCP that returns no prompts/tools/resources so the moa command is the
// only one sourced from the command layer.
const stubMcp = Layer.succeed(
  MCP.Service,
  MCP.Service.of({
    status: () => Effect.succeed({}),
    clients: () => Effect.succeed({}),
    instructions: () => Effect.succeed([]),
    tools: () => Effect.succeed({}),
    prompts: () => Effect.succeed({}),
    resources: () => Effect.succeed({}),
    resourceTemplates: () => Effect.succeed({}),
    add: () => Effect.succeed({ status: { status: "disabled" as const } }),
    connect: () => Effect.void,
    disconnect: () => Effect.void,
    getPrompt: () => Effect.succeed(undefined),
    readResource: () => Effect.succeed(undefined),
    startAuth: () => Effect.die("unexpected MCP auth"),
    authenticate: () => Effect.die("unexpected MCP auth"),
    finishAuth: () => Effect.die("unexpected MCP auth"),
    removeAuth: () => Effect.void,
    supportsOAuth: () => Effect.succeed(false),
    hasStoredTokens: () => Effect.succeed(false),
    getAuthStatus: () => Effect.succeed("not_authenticated" as const),
  }),
)

// Stub Skill that returns no skills.
const stubSkill = Layer.succeed(
  Skill.Service,
  Skill.Service.of({
    get: () => Effect.succeed(undefined),
    require: () => Effect.die("no skills in stub"),
    all: () => Effect.succeed([]),
    dirs: () => Effect.succeed([]),
    available: () => Effect.succeed([]),
  }),
)

const configLayer = TestConfig.layer({
  directories: () => InstanceState.directory.pipe(Effect.map((dir) => [path.join(dir, ".opencode")])),
})

const root = LayerNode.group([Command.node])
const replacements = [
  [Config.node, configLayer],
  [MCP.node, stubMcp],
  [Skill.node, stubSkill],
  [RuntimeFlags.node, RuntimeFlags.layer()],
] as const

const it = testEffect(LayerNode.compile(root, replacements))

describe("command.moa", () => {
  test("template instructs the LLM to use the moa tool", () => {
    expect(PROMPT_MOA).toContain("Use the `moa` tool")
  })

  test("template preserves the $ARGUMENTS placeholder", () => {
    expect(PROMPT_MOA).toContain("$ARGUMENTS")
  })

  test("template does not instruct manual task decomposition", () => {
    expect(PROMPT_MOA).not.toContain("Decompose")
    expect(PROMPT_MOA).not.toContain("call the `task` tool")
  })

  it.instance(
    "description mentions dispatching models in parallel and aggregating outputs",
    () =>
      Effect.gen(function* () {
        const commands = yield* Command.Service
        const moa = yield* commands.get("moa")

        expect(moa).toBeDefined()
        expect(moa!.description).toContain("dispatches multiple models in parallel")
        expect(moa!.description).toContain("aggregates outputs")
      }),
  )
})
