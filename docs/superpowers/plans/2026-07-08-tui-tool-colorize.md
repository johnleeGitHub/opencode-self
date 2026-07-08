---
change: tui-tool-colorize
design-doc: docs/superpowers/specs/2026-07-08-tui-tool-colorize-design.md
base-ref: 7267ec449a9c659b2dc776c4886925a8831c94a0
---

# TUI Tool Call Colorize — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Colorize TUI tool input summary lines and output text with token-specific colors (URL blue+underline, commands white, args cyan, paths green+bold, query strings yellow).

**Architecture:** New `colorize.ts` util exports two functions that parse plain text with regexes and return `<span style={{fg, underline, bold}}>` JSX fragments for embedding inside `<text>` components. Each tool component's children string is wrapped with the appropriate colorize call.

**Tech Stack:** `@opentui/core` (`text`, `span` with `style`), `solid-js`, regex-based token matching

## Global Constraints

- No new dependencies beyond `@opentui/core` (already used by TUI)
- No complete ANSI parsing — input is already stripped ANSI by `stripAnsi`
- No code syntax highlighting — that's `<code>` tree-sitter's domain
- URL regex: `https?://[^\s"'>)]+`
- File path regex: `(?:/[\w./-]+|\.\.[/\\][\w./-]+|~[/\\][\w./-]+)` — must start with `/`, `./`, `~/` to avoid false positives
- Color-to-theme mapping (D3): URL=`markdownLink`(blue)+underline, cmd=`text`(white), arg=`markdownLinkText`(cyan), path=`markdownCode`(green)+bold, query=`markdownEmph`(yellow)
- Output colorize only handles URL and path (D4)

---

### Task 1: Colorize util — `packages/tui/src/util/colorize.ts`

**Files:**
- Create: `packages/tui/src/util/colorize.ts`

**Interfaces:**
- Consumes: Theme type from `useTheme` with `markdownLink`, `markdownLinkText`, `markdownCode`, `markdownEmph`, `text`, `textMuted` RGBA fields
- Produces: `colorizeToolInput(text: string, theme: Theme): JSX.Element` and `colorizeToolOutput(text: string, theme: Theme): JSX.Element`

- [x] **Step 1: Create `packages/tui/src/util/colorize.ts`**

```typescript
import { JSX } from "solid-js"
import type { Theme } from "../../theme"

const URL_RE = /https?:\/\/[^\s"'>)]+/g
const PATH_RE = /(?:\/[\w./-]+|\.\.[/\\][\w./-]+|~[/\\][\w./-]+)/g
const CMD_NAME_RE = /^\$ (\w+)/m
const FLAG_RE = /--[\w-]+|-\w/g
const QUOTE_RE = /"([^"]*)"/g

type Token =
  | { type: "url"; value: string }
  | { type: "path"; value: string }
  | { type: "cmd-name"; value: string }
  | { type: "flag"; value: string }
  | { type: "quote"; value: string }
  | { type: "text"; value: string }

function tokenizeInput(text: string): Token[] {
  const tokens: Token[] = []
  let lastIndex = 0

  const patterns: { re: RegExp; type: Token["type"]; group?: number }[] = [
    { re: URL_RE, type: "url" },
    { re: PATH_RE, type: "path" },
    { re: CMD_NAME_RE, type: "cmd-name", group: 1 },
    { re: FLAG_RE, type: "flag" },
    { re: QUOTE_RE, type: "quote", group: 1 },
  ]

  const matches: { index: number; end: number; token: Token }[] = []

  for (const { re, type, group } of patterns) {
    re.lastIndex = 0
    let m: RegExpExecArray | null
    while ((m = re.exec(text)) !== null) {
      const value = group !== undefined ? m[group] : m[0]
      if (!value) continue
      matches.push({ index: m.index, end: m.index + m[0].length, token: { type, value } })
    }
  }

  matches.sort((a, b) => a.index - b.index)

  for (const match of matches) {
    if (match.index < lastIndex) continue
    if (match.index > lastIndex) {
      tokens.push({ type: "text", value: text.slice(lastIndex, match.index) })
    }
    tokens.push(match.token)
    lastIndex = match.end
  }

  if (lastIndex < text.length) {
    tokens.push({ type: "text", value: text.slice(lastIndex) })
  }

  return tokens
}

function tokenizeOutput(text: string): Token[] {
  const tokens: Token[] = []
  let lastIndex = 0

  const patterns: { re: RegExp; type: Token["type"] }[] = [
    { re: URL_RE, type: "url" },
    { re: PATH_RE, type: "path" },
  ]

  const matches: { index: number; end: number; token: Token }[] = []

  for (const { re, type } of patterns) {
    re.lastIndex = 0
    let m: RegExpExecArray | null
    while ((m = re.exec(text)) !== null) {
      matches.push({ index: m.index, end: m.index + m[0].length, token: { type, value: m[0] } })
    }
  }

  matches.sort((a, b) => a.index - b.index)

  for (const match of matches) {
    if (match.index < lastIndex) continue
    if (match.index > lastIndex) {
      tokens.push({ type: "text", value: text.slice(lastIndex, match.index) })
    }
    tokens.push(match.token)
    lastIndex = match.end
  }

  if (lastIndex < text.length) {
    tokens.push({ type: "text", value: text.slice(lastIndex) })
  }

  return tokens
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
  return <>{tokens.map((t) => renderToken(t, theme))}</>
}

export function colorizeToolOutput(text: string, theme: Theme): JSX.Element {
  const tokens = tokenizeOutput(text)
  return <>{tokens.map((t) => renderToken(t, theme))}</>
}
```

- [ ] **Step 2: Verify `bun dev` (TUI) still compiles**

Run: `bun typecheck` from `packages/tui`
Expected: No errors

- [x] **Step 3: Commit**

```bash
git add packages/tui/src/util/colorize.ts
git commit -m "feat(tui): add colorize util for tool input/output"
```

---

### Task 2: Permalink — inline the import path

Since `Theme` is a local type in `packages/tui/src/theme/index.ts`, the import path `../../theme` in colorize.ts must exist and export `Theme`. Verify Theme is exported.

- [x] **Step 1: Verify Theme type export**

Check `packages/tui/src/theme/index.ts` exports `Theme` type. If not, ensure the plan for `tui-compact-cards` already does this — otherwise, note to export it.

Expected: `export type { Theme } from "./theme"` or similar

- [x] **Step 2: No changes needed if already exported**

---

### Task 3: Shell tool — input command coloring

**Files:**
- Modify: `packages/tui/src/routes/session/index.tsx` (Shell function, lines 2059-2114)

**Interfaces:**
- Consumes: `colorizeToolInput` from `../../util/colorize`, `Theme` from `useTheme`

- [ ] **Step 1: Add import**

Add to imports:
```typescript
import { colorizeToolInput, colorizeToolOutput } from "../../util/colorize"
```

- [ ] **Step 2: Update Shell inline command rendering (line 2093)**

Replace:
```tsx
<Show when={isRunning()} fallback={<text fg={theme.text}>$ {stringValue(props.input.command)}</text>}>
  <Spinner color={theme.text}>{stringValue(props.input.command)}</Spinner>
</Show>
```

With:
```tsx
<Show when={isRunning()} fallback={<text fg={theme.text}>$ {colorizeToolInput(stringValue(props.input.command) ?? "", theme)}</text>}>
  <Spinner color={theme.text}>{stringValue(props.input.command)}</Spinner>
</Show>
```

- [ ] **Step 3: Update Shell output rendering (line 2097)**

Replace:
```tsx
<text fg={theme.text}>{body}</text>
```

With:
```tsx
<text fg={theme.text}>{colorizeToolOutput(body, theme)}</text>
```

- [ ] **Step 4: Update Shell inline tool fallback (lines 2108-2110)**

Replace:
```tsx
<InlineTool icon="$" pending="Writing command..." complete={stringValue(props.input.command)} part={props.part}>
  {stringValue(props.input.command)}
</InlineTool>
```

With:
```tsx
<InlineTool icon="$" pending="Writing command..." complete={stringValue(props.input.command)} part={props.part}>
  {colorizeToolInput(stringValue(props.input.command) ?? "", theme)}
</InlineTool>
```

- [ ] **Step 5: Typecheck**

Run: `bun typecheck` from `packages/tui`
Expected: No errors

- [ ] **Step 6: Commit**

```bash
git add packages/tui/src/routes/session/index.tsx
git commit -m "feat(tui): colorize Shell tool input/output"
```

---

### Task 4: WebFetch tool — URL coloring

**Files:**
- Modify: `packages/tui/src/routes/session/index.tsx` (WebFetch function, lines 2228-2234)

- [ ] **Step 1: Update WebFetch children (line 2231)**

Replace:
```tsx
WebFetch {stringValue(props.input.url)}
```

With:
```tsx
WebFetch {colorizeToolInput(stringValue(props.input.url) ?? "", theme)}
```

Since WebFetch doesn't have a `const { theme } = useTheme()` line, add it:
```tsx
function WebFetch(props: ToolProps) {
  const { theme } = useTheme()
  return (
```

- [ ] **Step 2: Typecheck**

Run: `bun typecheck` from `packages/tui`
Expected: No errors

- [x] **Step 3: Commit**

```bash
git add packages/tui/src/routes/session/index.tsx
git commit -m "feat(tui): colorize WebFetch URL"
```

---

### Task 5: Glob/Grep tool — pattern and path coloring

**Files:**
- Modify: `packages/tui/src/routes/session/index.tsx` (Glob function, lines 2167-2178; Grep function, lines 2215-2226)

- [ ] **Step 1: Update Glob children (lines 2170-2176)**

Replace:
```tsx
<InlineTool icon="✱" pending="Finding files..." complete={stringValue(props.input.pattern)} part={props.part}>
  Glob "{stringValue(props.input.pattern)}"{" "}
  <Show when={stringValue(props.input.path)}>in {pathFormatter.format(stringValue(props.input.path))} </Show>
  <Show when={numberValue(props.metadata.count)}>
    ({numberValue(props.metadata.count)} {numberValue(props.metadata.count) === 1 ? "match" : "matches"})
  </Show>
</InlineTool>
```

With:
```tsx
<InlineTool icon="✱" pending="Finding files..." complete={stringValue(props.input.pattern)} part={props.part}>
  Glob <span style={{ fg: theme.markdownEmph }}>"{stringValue(props.input.pattern)}"</span>{" "}
  <Show when={stringValue(props.input.path)}>in <span style={{ fg: theme.markdownCode, bold: true }}>{pathFormatter.format(stringValue(props.input.path))}</span> </Show>
  <Show when={numberValue(props.metadata.count)}>
    ({numberValue(props.metadata.count)} {numberValue(props.metadata.count) === 1 ? "match" : "matches"})
  </Show>
</InlineTool>
```

Also add `const { theme } = useTheme()`:
```tsx
function Glob(props: ToolProps) {
  const { theme } = useTheme()
  const pathFormatter = usePathFormatter()
```

- [ ] **Step 2: Update Grep children (lines 2218-2225)**

```tsx
<InlineTool icon="✱" pending="Searching content..." complete={stringValue(props.input.pattern)} part={props.part}>
  Grep <span style={{ fg: theme.markdownEmph }}>"{stringValue(props.input.pattern)}"</span>{" "}
  <Show when={stringValue(props.input.path)}>in <span style={{ fg: theme.markdownCode, bold: true }}>{pathFormatter.format(stringValue(props.input.path))}</span> </Show>
  <Show when={numberValue(props.metadata.matches)}>
    ({numberValue(props.metadata.matches)} {numberValue(props.metadata.matches) === 1 ? "match" : "matches"})
  </Show>
</InlineTool>
```

Add `const { theme } = useTheme()`:
```tsx
function Grep(props: ToolProps) {
  const { theme } = useTheme()
  const pathFormatter = usePathFormatter()
```

- [ ] **Step 3: Typecheck**

Run: `bun typecheck` from `packages/tui`
Expected: No errors

- [ ] **Step 4: Commit**

```bash
git add packages/tui/src/routes/session/index.tsx
git commit -m "feat(tui): colorize Glob/Grep patterns and paths"
```

---

### Task 6: Read/Edit/Write tools — filePath and args coloring

**Files:**
- Modify: `packages/tui/src/routes/session/index.tsx` (Read, Edit, Write functions)

- [ ] **Step 1: Read — colorize filePath in body (line 2200) and loaded files (lines 2204-2208)**

Replace inline body:
```tsx
Read {pathFormatter.format(stringValue(props.input.filePath))} {input(props.input, ["filePath"])}
```

With:
```tsx
Read <span style={{ fg: theme.markdownCode, bold: true }}>{pathFormatter.format(stringValue(props.input.filePath))}</span> {input(props.input, ["filePath"])}
```

And loaded file path (line 2206):
```tsx
<text paddingLeft={3} fg={theme.textMuted}>
  ↳ Loaded {pathFormatter.format(filepath)}
</text>
```
No change needed for loaded files — they are dimmed to indicate secondary status.

- [ ] **Step 2: Edit — colorize filePath (line 2479-2480)**

Replace:
```tsx
Edit {pathFormatter.format(stringValue(props.input.filePath))} {input({ replaceAll: props.input.replaceAll })}
```

With:
```tsx
Edit <span style={{ fg: theme.markdownCode, bold: true }}>{pathFormatter.format(stringValue(props.input.filePath))}</span> {input({ replaceAll: props.input.replaceAll })}
```

Also colorize the title path:
```tsx
<BlockTool title={"← Edit " + pathFormatter.format(stringValue(props.input.filePath))} part={props.part}
```
No change — title is textMuted by BlockTool.

- [ ] **Step 3: Write — colorize filePath in inline tool (lines 2154-2161)**

Replace:
```tsx
<InlineTool icon="←" pending="Preparing write..." complete={stringValue(props.input.filePath)} part={props.part}>
  Write {pathFormatter.format(stringValue(props.input.filePath))}
</InlineTool>
```

With:
```tsx
<InlineTool icon="←" pending="Preparing write..." complete={stringValue(props.input.filePath)} part={props.part}>
  Write <span style={{ fg: theme.markdownCode, bold: true }}>{pathFormatter.format(stringValue(props.input.filePath))}</span>
</InlineTool>
```

- [ ] **Step 4: input() helper — colorize key=value pairs (line 2690-2697)**

Modify the `input()` helper to return colored spans for key/value:
```tsx
function input(input: Record<string, unknown>, omit?: string[]): JSX.Element {
  const primitives = Object.entries(input).filter(([key, value]) => {
    if (omit?.includes(key)) return false
    return typeof value === "string" || typeof value === "number" || typeof value === "boolean"
  })
  if (primitives.length === 0) return <></>
  return <>[{[primitives.map(([key, value]) => <>
    <span style={{ fg: theme.markdownLinkText }}>{key}</span>=<span style={{ fg: theme.markdownCode, bold: true }}>{value}</span>
  </>).reduce((acc, el, i) => i === 0 ? [el] : [...acc, <>{", "}</>, el], [] as JSX.Element[])]}</>
}
```

This needs refactoring since `input()` currently returns a string. To avoid breaking other callers, change the signature and update all callers.

Actually, to minimize blast radius, keep `input()` as a string helper but add a new `colorizedInput()` variant. Or simpler: just let `colorizeToolInput` handle the combined string output of `input()`.

Simpler approach: pass the output of `input()` through `colorizeToolInput` at call sites. Since the output of `input()` is `[key=val, key=val]`, `colorizeToolInput` will match paths and flags in those values.

Before:
```tsx
Read {pathFormatter.format(stringValue(props.input.filePath))} {input(props.input, ["filePath"])}
```
After:
```tsx
<text fg={theme.text}>
  Read <span style={{ fg: theme.markdownCode, bold: true }}>{pathFormatter.format(stringValue(props.input.filePath))}</span> {colorizeToolInput(input(props.input, ["filePath"]), theme)}
</text>
```

Wait — the Read component renders InlineTool children as a string directly in `<text>`. Let me re-examine. The InlineTool `children` is placed in a `<text>` component on line 1983. So children must be renderable JSX.

Looking at the existing pattern:
```tsx
<InlineTool ...>
  {stringValue(props.input.command)}  // plain string
</InlineTool>
```

These are rendered as children of `<text>`. Since `<text>` can contain JSX elements, we can replace string children with JSX fragments.

For the input() helper, let's keep it returning string for now but wrap the call in colorizeToolInput at each use site. That's simpler and doesn't break the signature.

- [ ] **Step 5: Typecheck**

Run: `bun typecheck` from `packages/tui`
Expected: No errors

- [ ] **Step 6: Commit**

```bash
git add packages/tui/src/routes/session/index.tsx
git commit -m "feat(tui): colorize Read/Edit/Write filePaths"
```

---

### Task 7: GenericTool — output coloring

**Files:**
- Modify: `packages/tui/src/routes/session/index.tsx` (GenericTool function, lines 1803-1839)

- [ ] **Step 1: Colorize GenericTool output (line 1831)**

Replace:
```tsx
<text fg={theme.text}>{limited()}</text>
```

With:
```tsx
<text fg={theme.text}>{colorizeToolOutput(limited(), theme)}</text>
```

- [ ] **Step 2: Colorize GenericTool title input (line 1826)**

Replace:
```tsx
title={`# ${props.tool} ${input(props.input)}`}
```

With:
```tsx
title={`# ${props.tool} ${input(props.input)}`}
```
(Title is textMuted by BlockTool — no color change needed, but content inside remains string-based.)

- [ ] **Step 3: Colorize GenericTool fallback (line 1821)**

Replace:
```tsx
{props.tool} {input(props.input)}
```

With:
```tsx
<>{props.tool} {colorizeToolInput(input(props.input), theme)}</>
```

- [ ] **Step 4: Typecheck**

Run: `bun typecheck` from `packages/tui`
Expected: No errors

- [ ] **Step 5: Commit**

```bash
git add packages/tui/src/routes/session/index.tsx
git commit -m "feat(tui): colorize GenericTool output"
```

---

### Task 8: Execute tool — output coloring

**Files:**
- Modify: `packages/tui/src/routes/session/index.tsx` (Execute function, lines 2374-2418)

- [ ] **Step 1: Colorize Execute output lines (line 2408)**

Replace:
```tsx
<text paddingLeft={3} fg={theme.error}>
  {index() === 0 ? "↳ " : "  "}
  {line}
</text>
```

With:
```tsx
<text paddingLeft={3} fg={theme.error}>
  {index() === 0 ? "↳ " : "  "}
  {colorizeToolOutput(line, theme)}
</text>
```

- [ ] **Step 2: Colorize Execute child tool call text (line 2402)**

Replace `{content()}` with:
```tsx
{content()}
```
(The content lines like `↳ toolName args` are already just text — colorizeToolInput would be appropriate here but the content is a multi-line string formed by joining. Apply colorizeToolInput to each line instead.)

Actually, content() returns a multi-line string that's used as children of InlineTool. Instead of restructuring, apply colorizeToolInput on each line of content.

Simplify: content() is rendered in an InlineTool. Make content() return JSX elements instead.

Modify content() memo:
```tsx
const content = createMemo(() => {
  const lines: JSX.Element[] = [<span style={{ fg: theme.text }}>execute</span>]
  for (const call of calls()) {
    const args = input(call.input ?? {})
    lines.push(<>{`\n↳ `}<span style={{ fg: theme.markdownLinkText }}>{call.tool}</span>{args ? <span style={{ fg: theme.markdownCode, bold: true }}>{` ${args}`}</span> : ""}{call.status === "error" ? <span style={{ fg: theme.error }}> (failed)</span> : ""}</>)
  }
  return lines
})
```

- [ ] **Step 3: Typecheck**

Run: `bun typecheck` from `packages/tui`
Expected: No errors

- [ ] **Step 4: Commit**

```bash
git add packages/tui/src/routes/session/index.tsx
git commit -m "feat(tui): colorize Execute tool output"
```

---

### Task 9: Permission dialog — sync with colorize

**Files:**
- Modify: `packages/tui/src/routes/session/permission.tsx`

- [ ] **Step 1: Add import**

```typescript
import { colorizeToolInput } from "../../util/colorize"
```

- [ ] **Step 2: Colorize bash command line (line 279)**

Replace:
```tsx
<text fg={theme.text}>{"$ " + command}</text>
```

With:
```tsx
<text fg={theme.text}>{"$ "}{colorizeToolInput(command, theme)}</text>
```

- [ ] **Step 3: Colorize webfetch URL (line 310)**

Replace:
```tsx
<text fg={theme.textMuted}>{"URL: " + url}</text>
```

With:
```tsx
<text fg={theme.textMuted}>{"URL: "}<span style={{ fg: theme.markdownLink, underline: true }}>{url}</span></text>
```

Add `const { theme } = useTheme()` at the top of the file if not already present — it is present at line 134.

- [ ] **Step 4: Colorize glob/grep pattern (lines 233, 248)**

Replace:
```tsx
<text fg={theme.textMuted}>{"Pattern: " + pattern}</text>
```

With:
```tsx
<text fg={theme.textMuted}>{"Pattern: "}<span style={{ fg: theme.markdownEmph }}>{pattern}</span></text>
```

- [ ] **Step 5: Colorize read path (line 218)**

Replace:
```tsx
<text fg={theme.textMuted}>{"Path: " + pathFormatter.format(filePath)}</text>
```

With:
```tsx
<text fg={theme.textMuted}>{"Path: "}<span style={{ fg: theme.markdownCode, bold: true }}>{pathFormatter.format(filePath)}</span></text>
```

- [ ] **Step 6: Typecheck**

Run: `bun typecheck` from `packages/tui`
Expected: No errors

- [ ] **Step 7: Commit**

```bash
git add packages/tui/src/routes/session/permission.tsx
git commit -m "feat(tui): colorize permission dialog"
```

---

### Task 10: Verification

- [ ] **Step 1: Visual verification — URL blue + underline, command white, args cyan, path green+bold, query yellow**

Open `bun dev` and trigger shell commands, webfetch, glob, grep. Check each tool's summary line.

Expected: Each token type has the correct color and style matching D3.

- [ ] **Step 2: Verify output URL/path detection**

Check Shell output, GenericTool output, and Execute runtime error output contain colored URLs/paths.

Expected: Only URL and path tokens are colored; regular words are plain.

- [ ] **Step 3: Verify accessibility — URL underline, path bold**

Check that URL shows underline (visible even without color perception) and path shows bold.

Expected: Both visual cues present.

- [ ] **Step 4: Check collapsed output performance**

Verify that `colorizeToolOutput` is called on the collapsed 3-line preview, not on the full expanded output during initial render.

Expected: The collapsed output path applies colorize only to the truncated text (already the case since colorize wraps around `body` which is already collapsed).

- [ ] **Step 5: Permission dialog visual sync**

Trigger permission prompts for bash, webfetch, glob/grep, read.

Expected: Colors match main tool display area.

- [ ] **Step 6: Smoke test all tool types**

Run through: Bash, WebFetch, Glob, Grep, Read, Write, Edit, Execute, GenericTool.

Expected: No rendering errors or crashes.

- [ ] **Step 7: Typecheck final**

Run: `bun typecheck` from `packages/tui`
Expected: No errors