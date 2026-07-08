import type { JSX } from "solid-js"
import type { Theme } from "../theme"

type Token = {
  type: "url" | "path" | "cmd-name" | "flag" | "quote" | "text"
  value: string
  start: number
  end: number
}

const URL_RE = /https?:\/\/[^\s"'>)]+/g
const PATH_RE = /(?:\/[\w./-]+|\.\.[/\\][\w./-]+|~[/\\][\w./-]+)/g
const CMD_NAME_RE = /^\$ (\w+)/gm
const FLAG_RE = /--[\w-]+|-\w/g
const QUOTE_RE = /"([^"]*)"/g

function scanMatches(text: string, re: RegExp, type: Token["type"]): Token[] {
  const result: Token[] = []
  re.lastIndex = 0
  let m: RegExpExecArray | null
  while ((m = re.exec(text)) !== null) {
    if (type === "cmd-name") {
      result.push({ type, value: m[1], start: m.index + 2, end: m.index + 2 + m[1].length })
    } else if (type === "quote") {
      result.push({ type, value: m[1], start: m.index, end: m.index + m[0].length })
    } else {
      result.push({ type, value: m[0], start: m.index, end: m.index + m[0].length })
    }
    if (!re.global) break
  }
  return result
}

function buildTokens(matches: Token[], text: string): Token[] {
  matches.sort((a, b) => a.start - b.start)
  const result: Token[] = []
  let pos = 0
  for (const token of matches) {
    if (token.start < pos) continue
    if (token.start > pos) {
      result.push({ type: "text", value: text.slice(pos, token.start), start: pos, end: token.start })
    }
    result.push(token)
    pos = token.end
  }
  if (pos < text.length) {
    result.push({ type: "text", value: text.slice(pos), start: pos, end: text.length })
  }
  if (result.length === 0) {
    result.push({ type: "text", value: text, start: 0, end: text.length })
  }
  return result
}

export function tokenizeInput(text: string): Token[] {
  const matches = [
    ...scanMatches(text, URL_RE, "url"),
    ...scanMatches(text, PATH_RE, "path"),
    ...scanMatches(text, CMD_NAME_RE, "cmd-name"),
    ...scanMatches(text, FLAG_RE, "flag"),
    ...scanMatches(text, QUOTE_RE, "quote"),
  ]
  return buildTokens(matches, text)
}

export function tokenizeOutput(text: string): Token[] {
  const matches = [
    ...scanMatches(text, URL_RE, "url"),
    ...scanMatches(text, PATH_RE, "path"),
  ]
  return buildTokens(matches, text)
}

function renderToken(token: Token, theme: Theme): JSX.Element {
  switch (token.type) {
    case "url":
      return <span style={{ fg: theme.markdownLink, underline: true }}>{token.value}</span>
    case "path":
      return <span style={{ fg: theme.markdownCode, bold: true }}>{token.value}</span>
    case "cmd-name":
      return <span style={{ fg: theme.text }}>{token.value}</span>
    case "flag":
      return <span style={{ fg: theme.markdownLinkText }}>{token.value}</span>
    case "quote":
      return <span style={{ fg: theme.markdownEmph }}>"{token.value}"</span>
    case "text":
      return <>{token.value}</>
  }
}

export function colorizeToolInput(text: string, theme: Theme): JSX.Element {
  const tokens = tokenizeInput(text)
  return <>{tokens.map(t => renderToken(t, theme))}</>
}

export function colorizeToolOutput(text: string, theme: Theme): JSX.Element {
  const tokens = tokenizeOutput(text)
  return <>{tokens.map(t => renderToken(t, theme))}</>
}