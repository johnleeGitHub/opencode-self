import { createHash } from "crypto"
import { Effect, Schema } from "effect"
import * as path from "path"
import * as Tool from "./tool"
import { FSUtil } from "@opencode-ai/core/fs-util"
import { InstanceState } from "@/effect/instance-state"
import * as Bom from "@/util/bom"
import { createTwoFilesPatch, diffLines } from "diff"
import { trimDiff } from "./edit"
import { assertExternalDirectoryEffect } from "./external-directory"
import { Snapshot } from "@/snapshot"

interface FileHashes {
  lines: { hash: string; content: string }[]
}

const hashCache = new Map<string, FileHashes>()

function normalizeLineEndings(text: string): string {
  return text.replaceAll("\r\n", "\n")
}

function detectLineEnding(text: string): "\n" | "\r\n" {
  return text.includes("\r\n") ? "\r\n" : "\n"
}

function convertToLineEnding(text: string, ending: "\n" | "\r\n"): string {
  if (ending === "\n") return text
  return text.replaceAll("\n", "\r\n")
}

function computeHashes(text: string): FileHashes {
  const lines = normalizeLineEndings(text).split("\n")
  return {
    lines: lines.map((content) => ({
      hash: createHash("sha256").update(content).digest("hex").slice(0, 8),
      content,
    })),
  }
}

function findLineIndex(lines: { hash: string; content: string }[], targetHash: string): number {
  const exact = lines.findIndex((l) => l.hash === targetHash)
  if (exact !== -1) return exact

  for (const normalizer of [trimNormalizer, collapseWhitespaceNormalizer, stripIndentNormalizer]) {
    const idx = lines.findIndex((l) => normalizer(l.content).hash === targetHash)
    if (idx !== -1) return idx
  }

  return -1
}

function trimNormalizer(content: string) {
  return { hash: createHash("sha256").update(content.trim()).digest("hex").slice(0, 8) }
}

function collapseWhitespaceNormalizer(content: string) {
  return { hash: createHash("sha256").update(content.replace(/\s+/g, " ").trim()).digest("hex").slice(0, 8) }
}

function stripIndentNormalizer(content: string) {
  const indent = content.match(/^\s*/)?.[0] ?? ""
  return { hash: createHash("sha256").update(content.slice(indent.length)).digest("hex").slice(0, 8) }
}

function recoverFromCache(
  lines: { hash: string; content: string }[],
  targetHash: string,
  filePath: string,
): number | undefined {
  const cached = hashCache.get(FSUtil.resolve(filePath))
  if (!cached) return undefined

  const cachedEntry = cached.lines.find((l) => l.hash === targetHash)
  if (!cachedEntry) return undefined

  const currentIndex = lines.findIndex((l) => l.content === cachedEntry.content)
  if (currentIndex !== -1) return currentIndex

  const fuzzy = lines.findIndex((l) => {
    const a = cachedEntry.content.trim()
    const b = l.content.trim()
    if (a === b) return true
    if (a.length > 10 && b.length > 10) {
      const distance = levenshtein(a, b)
      return distance / Math.max(a.length, b.length) < 0.3
    }
    return false
  })
  return fuzzy !== -1 ? fuzzy : undefined
}

function levenshtein(a: string, b: string): number {
  if (a.length === 0 || b.length === 0) return Math.max(a.length, b.length)
  const matrix = Array.from({ length: a.length + 1 }, (_, i) =>
    Array.from({ length: b.length + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)),
  )
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      matrix[i][j] = Math.min(matrix[i - 1][j] + 1, matrix[i][j - 1] + 1, matrix[i - 1][j - 1] + cost)
    }
  }
  return matrix[a.length][b.length]
}

export const Parameters = Schema.Struct({
  filePath: Schema.String.annotate({ description: "The absolute path to the file to modify" }),
  hashline: Schema.String.annotate({
    description:
      "8-character SHA256 hash prefix identifying the target content. The read tool displays these as ¶<filename>#<hash>. Copy the exact 8-character hash from the read output.",
  }),
  newString: Schema.String.annotate({
    description: "Replacement text. For single-line edits, this replaces the line content matched by hashline.",
  }),
  hashlineEnd: Schema.optional(Schema.String).annotate({
    description:
      "Optional end hash for multi-line replacement. When provided, all content from hashline to hashlineEnd (inclusive) is replaced with newString.",
  }),
})

export const HashlineEditTool = Tool.define(
  "hashline-edit",
  Effect.gen(function* () {
    const fs = yield* FSUtil.Service

    return {
      description:
        "Edit a file by referencing a content hash instead of an oldString. Uses SHA256 hash prefixes displayed by the read tool (¶<filename>#<hash>). More reliable than exact-string matching when files have been modified because the hash points to the original content regardless of line number shifts. Supports single-line replacement and multi-line block replacement with hashlineEnd.",
      parameters: Parameters,
      execute: (params: Schema.Schema.Type<typeof Parameters>, ctx: Tool.Context) =>
        Effect.gen(function* () {
          const instance = yield* InstanceState.context
          const filePath = path.isAbsolute(params.filePath)
            ? params.filePath
            : path.join(instance.directory, params.filePath)
          yield* assertExternalDirectoryEffect(ctx, filePath)

          const existed = yield* fs.existsSafe(filePath)
          if (!existed) return yield* Effect.fail(new Error(`File not found: ${filePath}`))

          const source = yield* Bom.readFile(fs, filePath)
          const contentRaw = source.text
          const ending = detectLineEnding(contentRaw)
          const contentOld = normalizeLineEndings(contentRaw)
          const hashes = computeHashes(contentOld)

          hashCache.set(FSUtil.resolve(filePath), hashes)

          const startIdx = findLineIndex(hashes.lines, params.hashline)
          if (startIdx === -1) {
            const recovered = recoverFromCache(hashes.lines, params.hashline, filePath)
            if (recovered !== undefined) {
              return yield* doEdit(
                fs, ctx, instance, filePath, contentRaw, ending, source.bom,
                hashes, recovered, recovered, params.newString,
              )
            }
            const available = hashes.lines
              .map((l, i) => `${i + 1}: ${l.hash} | ${l.content.slice(0, 80)}`)
              .slice(0, 10)
              .join("\n")
            return yield* Effect.fail(
              new Error(
                `Hashline "${params.hashline}" not found in ${filePath}. ` +
                  "The file may have changed since it was read. Available hashes (first 10 lines):\n" +
                  available,
              ),
            )
          }

          const endIdx = params.hashlineEnd
            ? findLineIndex(hashes.lines, params.hashlineEnd)
            : startIdx

          if (params.hashlineEnd && endIdx === -1) {
            return yield* Effect.fail(
              new Error(
                `hashlineEnd "${params.hashlineEnd}" not found in ${filePath}. Provide a valid hash from the read output.`,
              ),
            )
          }

          return yield* doEdit(
            fs, ctx, instance, filePath, contentRaw, ending, source.bom,
            hashes, startIdx, endIdx!, params.newString,
          )
        }).pipe(Effect.orDie),
    }
  }),
)

function doEdit(
  fs: FSUtil.Interface,
  ctx: Tool.Context,
  instance: InstanceState.InstanceContext,
  filePath: string,
  contentRaw: string,
  ending: "\n" | "\r\n",
  bom: boolean,
  hashes: FileHashes,
  startIdx: number,
  endIdx: number,
  newString: string,
) {
  return Effect.gen(function* () {
    const oldLines = hashes.lines.slice(startIdx, endIdx + 1)
    const oldString = oldLines.map((l) => l.content).join("\n")

    if (oldString === newString) {
      return yield* Effect.fail(
        new Error("No changes to apply: oldString and newString are identical."),
      )
    }

    const oldNormalized = normalizeLineEndings(contentRaw)
    const idx = oldNormalized.indexOf(oldString)
    if (idx === -1) {
      return yield* Effect.fail(
        new Error(
          "Could not find the content matching the hash in the current file. " +
            "The content may have shifted. Try reading the file again.",
        ),
      )
    }

    const newNormalized = normalizeLineEndings(newString)
    const contentNew = oldNormalized.slice(0, idx) + newNormalized + oldNormalized.slice(idx + oldString.length)
    const contentFinal = convertToLineEnding(contentNew, ending)

    const diff = trimDiff(createTwoFilesPatch(filePath, filePath, contentRaw, contentFinal))

    yield* ctx.ask({
      permission: "edit",
      patterns: [path.relative(instance.worktree, filePath)],
      always: ["*"],
      metadata: { filepath: filePath, diff },
    })

    yield* fs.writeWithDirs(filePath, Bom.join(contentFinal, bom))

    const counts = diffLines(contentRaw, contentFinal).reduce(
      (result, item) => ({
        additions: result.additions + (item.added ? (item.count ?? 0) : 0),
        deletions: result.deletions + (item.removed ? (item.count ?? 0) : 0),
      }),
      { additions: 0, deletions: 0 },
    )

    const info: Snapshot.FileDiff = {
      file: filePath,
      patch: diff,
      additions: counts.additions,
      deletions: counts.deletions,
    }

    yield* ctx.metadata({ metadata: { diff, filediff: info } })

    return {
      title: path.relative(instance.worktree, filePath),
      output: [
        "Edited file successfully.",
        `Lines: ${startIdx + 1}${startIdx !== endIdx ? `–${endIdx + 1}` : ""}`,
        "```diff",
        ...diff.split("\n"),
        "```",
      ].join("\n"),
    }
  })
}