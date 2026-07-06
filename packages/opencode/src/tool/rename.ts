import { Effect, Schema } from "effect"
import * as Tool from "./tool"
import path from "path"
import { LSP } from "@/lsp/lsp"
import { InstanceState } from "@/effect/instance-state"
import { assertExternalDirectoryEffect } from "./external-directory"
import { FSUtil } from "@opencode-ai/core/fs-util"

const DESCRIPTION = `Rename a symbol across the project using LSP. All references to the symbol are updated automatically.

Steps:
1. Calls textDocument/prepareRename to verify the symbol can be renamed
2. Calls textDocument/rename to rename the symbol and all its references
3. Returns the list of files modified and a summary of changes`

export const Parameters = Schema.Struct({
  filePath: Schema.String.annotate({ description: "The absolute or relative path to the file containing the symbol" }),
  line: Schema.Int.check(Schema.isGreaterThanOrEqualTo(1)).annotate({
    description: "The line number (1-based, as shown in editors)",
  }),
  character: Schema.Int.check(Schema.isGreaterThanOrEqualTo(1)).annotate({
    description: "The character offset (1-based, as shown in editors)",
  }),
  newName: Schema.String.annotate({ description: "The new name for the symbol" }),
})

export const RenameTool = Tool.define(
  "rename",
  Effect.gen(function* () {
    const lsp = yield* LSP.Service
    const fs = yield* FSUtil.Service
    return {
      description: DESCRIPTION,
      parameters: Parameters,
      execute: (args: Schema.Schema.Type<typeof Parameters>, ctx: Tool.Context) =>
        Effect.gen(function* () {
          const instance = yield* InstanceState.context
          const file = path.isAbsolute(args.filePath) ? args.filePath : path.join(instance.directory, args.filePath)
          yield* assertExternalDirectoryEffect(ctx, file)
          yield* ctx.ask({
            permission: "lsp",
            patterns: ["*"],
            always: ["*"],
            metadata: { operation: "rename", filePath: file, newName: args.newName },
          })

          const exists = yield* fs.existsSafe(file)
          if (!exists) throw new Error(`File not found: ${file}`)

          const available = yield* lsp.hasClients(file)
          if (!available) throw new Error("No LSP server available for this file type.")

          yield* lsp.touchFile(file, "document")

          const position = { file, line: args.line - 1, character: args.character - 1 }

          const prepared = yield* lsp.prepareRename(position)
          if (!prepared) throw new Error("The symbol at this position cannot be renamed.")

          const result = yield* lsp.rename({ ...position, newName: args.newName })
          if (!result) throw new Error("Rename returned no changes.")

          const title = `rename ${path.relative(instance.worktree, file)}:${args.line}:${args.character} → ${args.newName}`
          const summary = result.changedFiles.length === 1
            ? `Renamed in ${result.changedFiles.length} file`
            : `Renamed in ${result.changedFiles.length} files`

          return {
            title,
            metadata: { changedFiles: result.changedFiles },
            output: [
              summary,
              ...result.changedFiles.map((f) => `  ${path.relative(instance.worktree, f)}`),
              "",
              ...Object.entries(result.changes).map(([f, edits]) =>
                edits.length === 1
                  ? `  ${path.relative(instance.worktree, f)}: ${edits.length} edit`
                  : `  ${path.relative(instance.worktree, f)}: ${edits.length} edits`,
              ),
            ].join("\n"),
          }
        }).pipe(Effect.orDie),
    }
  }),
)