import { describe, expect, test } from "bun:test"
import { tokenizeInput, tokenizeOutput, colorizeToolInput, colorizeToolOutput } from "./colorize"
import type { Theme } from "../theme"

const mockTheme = {
  markdownLink: { r: 0.3, g: 0.5, b: 1, a: 1 },
  markdownLinkText: { r: 0.2, g: 0.8, b: 0.4, a: 1 },
  markdownCode: { r: 0.9, g: 0.3, b: 0.2, a: 1 },
  markdownEmph: { r: 0.8, g: 0.7, b: 0.3, a: 1 },
  text: { r: 1, g: 1, b: 1, a: 1 },
} as Theme

describe("tokenizeInput", () => {
  test("extracts URL", () => {
    const tokens = tokenizeInput("visit https://example.com/path now")
    expect(tokens).toContainEqual(expect.objectContaining({ type: "url", value: "https://example.com/path" }))
  })

  test("extracts path", () => {
    const tokens = tokenizeInput("cat /etc/hosts")
    expect(tokens).toContainEqual(expect.objectContaining({ type: "path", value: "/etc/hosts" }))
  })

  test("extracts cmd-name after $ ", () => {
    const tokens = tokenizeInput("$ git commit")
    expect(tokens).toContainEqual(expect.objectContaining({ type: "cmd-name", value: "git" }))
  })

  test("extracts flags", () => {
    const tokens = tokenizeInput("ls --all -l")
    expect(tokens).toContainEqual(expect.objectContaining({ type: "flag", value: "--all" }))
    expect(tokens).toContainEqual(expect.objectContaining({ type: "flag", value: "-l" }))
  })

  test("extracts quoted string", () => {
    const tokens = tokenizeInput('echo "hello world"')
    expect(tokens).toContainEqual(expect.objectContaining({ type: "quote", value: "hello world" }))
  })

  test("fills gaps with text tokens", () => {
    const tokens = tokenizeInput("run $ ls --all")
    const textTokens = tokens.filter(t => t.type === "text")
    expect(textTokens.length).toBeGreaterThan(0)
    expect(textTokens.some(t => t.value.includes("run"))).toBe(true)
  })

  test("handles empty string", () => {
    const tokens = tokenizeInput("")
    expect(tokens).toHaveLength(1)
    expect(tokens[0]).toMatchObject({ type: "text", value: "" })
  })

  test("returns tokens in order by position", () => {
    const tokens = tokenizeInput("$ ls /tmp")
    const types = tokens.map(t => t.type)
    expect(types.indexOf("cmd-name")).toBeLessThan(types.indexOf("path"))
  })

  test("only matches first $ cmd with non-global /m flag", () => {
    const tokens = tokenizeInput("$ git commit\n$ npm test")
    const cmdNames = tokens.filter(t => t.type === "cmd-name")
    expect(cmdNames).toHaveLength(1)
    expect(cmdNames[0]).toMatchObject({ type: "cmd-name", value: "git" })
  })

  test("tokenizes input() output format with file paths", () => {
    const tokens = tokenizeInput("[filePath=/home/user/file.txt, offset=1]")
    expect(tokens).toContainEqual(expect.objectContaining({ type: "path", value: "/home/user/file.txt" }))
  })

  test("tokenizes input() output format with flags", () => {
    const tokens = tokenizeInput("[flag=--all, value=42]")
    expect(tokens).toContainEqual(expect.objectContaining({ type: "flag", value: "--all" }))
  })
})

describe("tokenizeOutput", () => {
  test("extracts URL and path", () => {
    const tokens = tokenizeOutput("at https://example.com path /tmp/out")
    expect(tokens).toContainEqual(expect.objectContaining({ type: "url", value: "https://example.com" }))
    expect(tokens).toContainEqual(expect.objectContaining({ type: "path", value: "/tmp/out" }))
  })

  test("does not extract cmd-name or flag", () => {
    const tokens = tokenizeOutput("$ git --all /tmp")
    expect(tokens.filter(t => t.type === "cmd-name")).toHaveLength(0)
    expect(tokens.filter(t => t.type === "flag")).toHaveLength(0)
  })

  test("handles empty string", () => {
    const tokens = tokenizeOutput("")
    expect(tokens).toHaveLength(1)
    expect(tokens[0]).toMatchObject({ type: "text", value: "" })
  })

  test("handles plain text (no tokens)", () => {
    const tokens = tokenizeOutput("just some regular text without tokens")
    expect(tokens).toHaveLength(1)
    expect(tokens[0]).toMatchObject({ type: "text", value: "just some regular text without tokens" })
  })

  test("extracts ~/path", () => {
    const tokens = tokenizeOutput("cd ~/project/src")
    expect(tokens).toContainEqual(expect.objectContaining({ type: "path", value: "~/project/src" }))
  })

  test("extracts ../path", () => {
    const tokens = tokenizeOutput("cd ../parent/child")
    expect(tokens).toContainEqual(expect.objectContaining({ type: "path", value: "../parent/child" }))
  })
})

describe("colorizeToolInput", () => {
  test("is exported as a function", () => {
    expect(colorizeToolInput).toBeDefined()
    expect(typeof colorizeToolInput).toBe("function")
  })

  test("tokenizes URL-only input for WebFetch use", () => {
    const tokens = tokenizeInput("https://example.com/pkg")
    expect(tokens).toHaveLength(1)
    expect(tokens[0]).toMatchObject({ type: "url", value: "https://example.com/pkg" })
  })
})

describe("colorizeToolOutput", () => {
  test("is exported as a function", () => {
    expect(colorizeToolOutput).toBeDefined()
    expect(typeof colorizeToolOutput).toBe("function")
  })
})