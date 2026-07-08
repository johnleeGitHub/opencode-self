import { describe, expect, test } from "bun:test"
import { tokenizeInput, tokenizeOutput } from "../../src/util/colorize"

describe("Shell tool colorize integration", () => {
  test("tokenizeInput handles typical shell command with URL", () => {
    const tokens = tokenizeInput("apt-get install curl https://example.com/pkg")
    expect(tokens.some(t => t.type === "url" && t.value === "https://example.com/pkg")).toBe(true)
    expect(tokens.some(t => t.type === "cmd-name")).toBe(false)
  })

  test("tokenizeInput handles shell command with path and flags", () => {
    const tokens = tokenizeInput("ls -la /tmp/test --all")
    expect(tokens.some(t => t.type === "flag")).toBe(true)
    expect(tokens.some(t => t.type === "path")).toBe(true)
  })

  test("tokenizeInput handles command with $ prefix for cmd-name", () => {
    const tokens = tokenizeInput("$ git commit -m \"initial\"")
    expect(tokens.some(t => t.type === "cmd-name" && t.value === "git")).toBe(true)
    expect(tokens.some(t => t.type === "flag")).toBe(true)
    expect(tokens.some(t => t.type === "quote")).toBe(true)
  })

  test("tokenizeOutput handles shell output with URL and path", () => {
    const tokens = tokenizeOutput("Downloaded from https://example.com/file.tar.gz to /tmp/out")
    expect(tokens.some(t => t.type === "url")).toBe(true)
    expect(tokens.some(t => t.type === "path")).toBe(true)
  })

  test("tokenizeOutput handles shell output without command tokens", () => {
    const tokens = tokenizeOutput("$ ls --all")
    expect(tokens.some(t => t.type === "cmd-name")).toBe(false)
    expect(tokens.some(t => t.type === "flag")).toBe(false)
    expect(tokens.some(t => t.type === "text")).toBe(true)
  })
})