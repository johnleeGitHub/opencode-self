import { createHash } from "node:crypto"
import path from "node:path"
import { Effect, Schema } from "effect"
import * as Tool from "./tool"
import { FSUtil } from "@opencode-ai/core/fs-util"
import { InstanceState } from "@/effect/instance-state"
import { assertExternalDirectoryEffect } from "./external-directory"

const DESCRIPTION = `Edit a file by referencing a line's content hash. Use this when you know the exact hash of a line from Read output (e.g. "¶file.txt#a1b2c3d4"). The hash verifies the line content hasn't changed since you read it, preventing edit conflicts.

Steps:
1. Computes SHA256 of each line in the file
2. Finds the line matching the given hash
3. Replaces the line content with newContent
4. Writes the updated file`

const lineHash = (line: string) => createHash("sha256").update(line).digest("hex").slice(0, 8)

export const Parameters = Schema.Struct({
  filePath: Schema.String.annotate({ description: "The absolute or relative path to the file" }),
  hash: Schema.String.annotate({
    description: "The 8-character SHA256 prefix of the line content, as shown in Read output (e.g. 'a1b2c3d4')",
  }),
  newContent: Schema.String.annotate({ description: "The new content to replace the line with" }),
})

export const HashlineEditTool = Tool.define(
  "hashline-edit",
  Effect.gen(function* () {
    const fs = yield* FSUtil.Service
    return {
      description: DESCRIPTION,
      parameters: Parameters,
      execute: (args: Schema.Schema.Type<typeof Parameters>, ctx: Tool.Context) =>
        Effect.gen(function* () {
          const instance = yield* InstanceState.context
          const file = path.isAbsolute(args.filePath) ? args.filePath : path.join(instance.directory, args.filePath)
          yield* assertExternalDirectoryEffect(ctx, file)

          const content = yield* fs.readFileString(file)
          const lines = content.split("\n")
          const index = lines.findIndex((l) => lineHash(l) === args.hash)
          if (index === -1) throw new Error(`No line with hash "${args.hash}" found in ${file}`)

          lines[index] = args.newContent
          yield* fs.writeFileString(file, lines.join("\n"))

          const filename = path.relative(instance.worktree, file)
          return {
            title: `hashline-edit ${filename}:${index + 1}`,
            metadata: { filePath: file, line: index + 1 },
            output: `Edited line ${index + 1} (hash: ${args.hash}) in ${filename}`,
          }
        }).pipe(Effect.orDie),
    }
  }),
)
