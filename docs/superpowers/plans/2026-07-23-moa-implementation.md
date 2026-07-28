---
change: mixture-of-agents
design-doc: openspec/changes/mixture-of-agents/design.md
base-ref: 4869a7afdaffca120102f9a6f89da6f9dd5bad77
archived-with: 2026-07-24-mixture-of-agents
---

# MOA (Mixture of Agents) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the current prompt-based `/moa` command with a dedicated MOA tool that dispatches multiple proposer models in parallel and aggregates their outputs.

**Architecture:** New `MoaProposer` / `MoaConfig` schemas in the config layer; a new `packages/opencode/src/tool/moa.ts` tool that reads MOA config, dispatches all proposers concurrently via `Effect.all`, then passes results to an aggregator model. The `/moa` command is updated to invoke the tool instead of being a prompt template.

**Tech Stack:** Effect (Schema, Effect.all, fiber-based concurrency), existing `task`-style sub-session creation, config schema already in `@opencode-ai/core/v1/config`.

## Global Constraints

- Must not modify existing `task` tool (`packages/opencode/src/tool/task.ts`)
- Must not modify agent system itself
- No streaming output (all proposals complete before aggregation)
- No inter-proposer communication
- Proposer failure does not block overall execution (individual timeout → marked skipped)
- Config must reject fewer than 2 proposers; aggregator config is required for MOA execution
- Follow existing patterns: `Tool.define(id, Effect.gen(...))` in tool.ts, `Tool.init()` + registry pattern in registry.ts

archived-with: 2026-07-24-mixture-of-agents
---

### Task 1: Add MOA Config Schemas

**Files:**
- Modify: `packages/core/src/v1/config/config.ts` (add `MoaProposer`, `MoaConfig`, and `moa` field to `Info`)

**Interfaces:**
- Consumes: existing `Schema`, `ConfigV1.Info` patterns
- Produces: `MoaProposer` (model, optional variant, optional weight), `MoaConfig` (proposers[], aggregator), exposed as `ConfigV1.MoaProposer` / `ConfigV1.MoaConfig`

- [x] **Step 1: Define `MoaProposer` schema**

```typescript
// In packages/core/src/v1/config/config.ts, after existing imports
export const MoaProposer = Schema.Struct({
  model: Schema.String.annotate({ description: "Model in provider/model format" }),
  variant: Schema.optional(Schema.String).annotate({ description: "Optional model variant (e.g., 'max')" }),
  weight: Schema.optional(Schema.Number).annotate({ description: "Weight for weighted aggregation strategy" }),
}).annotate({ identifier: "MoaProposer" })
export type MoaProposer = Schema.Schema.Type<typeof MoaProposer>
```

- [x] **Step 2: Define `MoaAggregator` schema**

```typescript
export const MoaAggregator = Schema.Struct({
  model: Schema.String.annotate({ description: "Model in provider/model format" }),
  system: Schema.optional(Schema.String).annotate({ description: "Custom system prompt for the aggregator" }),
  strategy: Schema.optional(
    Schema.Literals(["concatenate", "vote", "weighted"]),
  ).annotate({ description: "Aggregation strategy (default: concatenate)" }),
}).annotate({ identifier: "MoaAggregator" })
export type MoaAggregator = Schema.Schema.Type<typeof MoaAggregator>
```

- [x] **Step 3: Define `MoaConfig` schema**

```typescript
export const MoaConfig = Schema.Struct({
  proposers: Schema.mutable(Schema.Array(MoaProposer)).annotate({
    description: "List of proposer models (minimum 2)",
  }),
  aggregator: MoaAggregator.annotate({
    description: "Aggregator model configuration",
  }),
}).annotate({ identifier: "MoaConfig" })
export type MoaConfig = Schema.Schema.Type<typeof MoaConfig>
```

- [x] **Step 4: Add `moa` field to `Info`**

```typescript
// In the main Info Schema Struct, add after existing fields:
moa: Schema.optional(MoaConfig).annotate({
  description: "Mixture-of-Agents (MOA) configuration for parallel proposer dispatch and aggregation",
}),
```

- [x] **Step 5: Run typecheck**

Run: `bun typecheck`
Expected: No errors

- [x] **Step 6: Commit**

```bash
git add packages/core/src/v1/config/config.ts
git commit -m "feat(moa): add MOA config schemas (MoaProposer, MoaAggregator, MoaConfig)"
```

archived-with: 2026-07-24-mixture-of-agents
---

### Task 2: Create MOA Tool

**Files:**
- Create: `packages/opencode/src/tool/moa.ts`

**Interfaces:**
- Consumes: `ConfigV1.MoaConfig` from config (proposers, aggregator config), `TaskPromptOps` from task tool pattern (for creating sub-sessions and running prompts), `Session.Service`, `Agent.Service`, `Config.Service`
- Produces: `MoaTool` — a `Tool.Info` with id `"moa"`, parameter `prompt: string`, returning `{ title, metadata, output }` with synthesized text

- [x] **Step 1: Create `packages/opencode/src/tool/moa.ts` with tool parameter schema**

```typescript
import * as Tool from "./tool"
import { Schema, Effect } from "effect"
import { Config } from "@/config/config"

const id = "moa"

const Parameters = Schema.Struct({
  prompt: Schema.String.annotate({ description: "The task prompt for MOA processing" }),
})

export const MoaTool = Tool.define(
  id,
  Effect.gen(function* () {
    const config = yield* Config.Service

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

      // ... will be filled in subsequent steps
      return { title: "moa", metadata: {}, output: "" }
    })

    return {
      description: "Dispatch multiple proposer models in parallel and aggregate their outputs using a Mixture-of-Agents (MOA) workflow. Requires 'moa' configuration in opencode.jsonc.",
      parameters: Parameters,
      execute: (params, ctx) => run(params, ctx).pipe(Effect.orDie),
    }
  }),
)
```

- [x] **Step 2: Implement `dispatchProposer` — create sub-session and run prompt**

```typescript
// Inside the MoaTool.define Effect.gen, add these services:
const agent = yield* Agent.Service
const sessions = yield* Session.Service

// Helper function to dispatch a single proposer
const dispatchProposer = Effect.fn("MoaTool.dispatchProposer")(function* (
  proposer: { model: string; variant?: string; weight?: number },
  prompt: string,
  parentSessionID: string,
  parentAgent: string,
  parentMessageID: string,
) {
  const next = yield* agent.get("general")
  if (!next) return yield* Effect.fail(new Error("Agent 'general' not found"))

  const [providerID, modelID] = proposer.model.includes("/")
    ? [proposer.model.split("/")[0], proposer.model.split("/").slice(1).join("/")]
    : ["opencode", proposer.model]

  const nextSession = yield* sessions.create({
    parentID: parentSessionID,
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
```

- [x] **Step 3: Implement parallel dispatch with timeout handling**

```typescript
// Inside execute, after getting moa config:
const proposerEffects = moa.proposers.map((proposer) =>
  Effect.timeout(
    dispatchProposer(
      proposer,
      params.prompt,
      ctx.sessionID,
      ctx.agent,
      ctx.messageID,
    ),
    Duration.minutes(5),
  ).pipe(
    Effect.catchAll((error) =>
      Effect.succeed({
        model: proposer.model,
        text: "",
        weight: proposer.weight,
        error: String(error),
      } as ProposerResult),
    ),
  ),
)

interface ProposerResult {
  model: string
  text: string
  weight?: number
  error?: string
}

const proposals: ProposerResult[] = yield* Effect.all(proposerEffects, {
  concurrency: "unbounded",
})

const successful = proposals.filter((p) => !p.error && p.text.length > 0)
if (successful.length === 0) {
  return yield* Effect.fail(
    new Error("All MOA proposers failed. No proposals were generated."),
  )
}
```

- [x] **Step 4: Implement aggregate function**

```typescript
const aggregate = Effect.fn("MoaTool.aggregate")(function* (
  proposals: ProposerResult[],
  aggregator: { model: string; system?: string; strategy?: string },
  prompt: string,
) {
  const [providerID, modelID] = aggregator.model.includes("/")
    ? [aggregator.model.split("/")[0], aggregator.model.split("/").slice(1).join("/")]
    : ["opencode", aggregator.model]

  const ops = ctx.extra?.promptOps as TaskPromptOps
  if (!ops) return yield* Effect.fail(new Error("MoaTool requires promptOps in ctx.extra"))

  // Build aggregation prompt from proposals
  const proposalsBlock = proposals
    .map((p, i) => {
      const header = p.error
        ? `## Proposer ${i + 1} (${p.model}) — SKIPPED: ${p.error}`
        : `## Proposer ${i + 1} (${p.model})${p.weight ? ` (weight: ${p.weight})` : ""}`
      return `${header}\n\n${p.text || "(no output)"}`
    })
    .join("\n\n")

  const strategy = aggregator.strategy ?? "concatenate"
  const strategyInstruction = strategy === "vote"
    ? "Review all proposals above. Vote on the best elements and produce a final answer that incorporates the winning ideas."
    : strategy === "weighted"
      ? "Review all proposals above, taking into account each proposer's weight (higher weight = more influence). Produce a weighted synthesis."
      : "Review all proposals above and synthesize them into a coherent final answer. Resolve any conflicts between proposals."

  const systemPrompt = aggregator.system ?? [
    "You are an aggregator in a Mixture-of-Agents workflow.",
    "Your task is to synthesize multiple AI-generated proposals into a single, coherent, high-quality response.",
    strategyInstruction,
  ].join("\n")

  const session = yield* sessions.create({
    parentID: ctx.sessionID,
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
    parts,
  })

  return result.parts.findLast((item) => item.type === "text")?.text ?? ""
})
```

- [x] **Step 5: Wire everything together in the execute function**

```typescript
const synthesized = yield* aggregate(successful, moa.aggregator, params.prompt)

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
```

- [x] **Step 6: Add imports to the top of moa.ts**

The complete import block:
```typescript
import * as Tool from "./tool"
import { Effect, Schema, Duration } from "effect"
import { Config } from "@/config/config"
import { Agent } from "@/agent/agent"
import { Session } from "@/session/session"
import { MessageID } from "../session/schema"
import type { TaskPromptOps } from "./task"
```

- [x] **Step 7: Run typecheck**

Run: `bun typecheck`
Expected: No errors

- [x] **Step 8: Commit**

```bash
git add packages/opencode/src/tool/moa.ts
git commit -m "feat(moa): create MOA tool with parallel proposer dispatch and aggregation"
```

archived-with: 2026-07-24-mixture-of-agents
---

### Task 3: Register MOA Tool in Registry

**Files:**
- Modify: `packages/opencode/src/tool/registry.ts`

**Interfaces:**
- Consumes: `MoaTool` from `./moa`
- Produces: `MoaTool` registered as a builtin tool, available via `ToolRegistry`

- [x] **Step 1: Add import**

```typescript
// In registry.ts, add with other tool imports:
import { MoaTool } from "./moa"
```

- [x] **Step 2: Resolve tool in the layer effect**

```typescript
// In the Effect.gen function, add with other tool resolutions:
const moa = yield* MoaTool
```

- [x] **Step 3: Initialize and add to builtin tools**

```typescript
// In the tool init block, add:
moa: Tool.init(moa),

// In the builtin array, add after tool.task:
tool.moa,
```

- [x] **Step 4: Run typecheck**

Run: `bun typecheck`
Expected: No errors

- [x] **Step 5: Commit**

```bash
git add packages/opencode/src/tool/registry.ts
git commit -m "feat(moa): register MOA tool in tool registry"
```

archived-with: 2026-07-24-mixture-of-agents
---

### Task 4: Update `/moa` Command

**Files:**
- Modify: `packages/opencode/src/command/template/moa.txt`
- Modify: `packages/opencode/src/command/index.ts`

**Interfaces:**
- Consumes: existing command registration pattern
- Produces: Updated `/moa` command that instructs the LLM to use the `moa` tool

- [x] **Step 1: Update `moa.txt` template**

Replace the current content with:
```
The user has requested a Mixture-of-Agents (MOA) workflow for: $ARGUMENTS

Use the `moa` tool with the full user prompt. The tool will handle:
1. Dispatching all configured proposer models in parallel
2. Collecting and aggregating their outputs
3. Returning the synthesized result

Do NOT decompose the task yourself — the MOA tool handles the full workflow.
```

- [x] **Step 2: Update `command/index.ts` — update moa command hints**

```typescript
// In the commands.moa block, keep the template reference but ensure hints reflect the new template
commands.moa = {
  name: "moa",
  description: "Run a Mixture-of-Agents workflow — dispatches multiple models in parallel and aggregates outputs",
  source: "command",
  template: PROMPT_MOA,
  hints: hints(PROMPT_MOA),
}
```

The template already imports `PROMPT_MOA` from `./template/moa.txt`, so the code change is minimal — just the description update.

- [x] **Step 3: Run typecheck**

Run: `bun typecheck`
Expected: No errors

- [x] **Step 4: Commit**

```bash
git add packages/opencode/src/command/template/moa.txt packages/opencode/src/command/index.ts
git commit -m "feat(moa): update /moa command to use MOA tool"
```

archived-with: 2026-07-24-mixture-of-agents
---

### Task 5: Verification

**Files:**
- No file changes — run verification checks

- [x] **Step 1: Run typecheck**

Run: `bun typecheck`
Expected: No type errors in any package

- [x] **Step 2: Run existing tests**

Run: `bun test`
Expected: All existing tests pass (no regressions)

- [x] **Step 3: Verify config parsing**

Create a minimal `opencode.jsonc` with MOA config and verify it loads:
```jsonc
{
  "moa": {
    "proposers": [
      { "model": "headroom/deepseek-v4-flash" },
      { "model": "headroom/glm-5.2" }
    ],
    "aggregator": {
      "model": "headroom/deepseek-v4-flash"
    }
  }
}
```
Run: `bun run packages/opencode/src/cli.ts` (or the project's dev command) to confirm config loads without validation errors.

- [x] **Step 4: Verify MOA tool invocation**

Run the `/moa` command with a simple prompt and verify:
- All proposer sessions are created as children of the current session
- Proposals are generated in parallel
- Aggregator session is created and produces output
- Final result is returned to the user

- [x] **Step 5: Commit any verification fixes**

If verification reveals issues, fix them in the relevant files and commit.

```bash
git commit -m "fix(moa): address verification findings"
```
