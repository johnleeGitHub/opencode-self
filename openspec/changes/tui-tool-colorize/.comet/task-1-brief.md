# Task 1: Colorize util — `packages/tui/src/util/colorize.ts`

## Design Doc Reference
- D1: New util exporting `colorizeToolInput(text, theme)` and `colorizeToolOutput(text, theme)`
- D2: Regex-based token matching
- D3: Color mapping: URL=markdownLink+underline, cmd=text, arg=markdownLinkText, path=markdownCode+bold, query=markdownEmph
- D4: Output colorize handles URL+path only
- D5: (N/A)

## Exact Regexes (use verbatim)
```
URL_RE = /https?:\/\/[^\s"'>)]+/g
PATH_RE = /(?:\/[\w./-]+|\.\.[/\\][\w./-]+|~[/\\][\w./-]+)/g
CMD_NAME_RE = /^\$ (\w+)/m
FLAG_RE = /--[\w-]+|-\w/g
QUOTE_RE = /"([^"]*)"/g
```

## Import path
From `packages/tui/src/util/colorize.ts`, Theme type is at `../theme` (exported as `export type Theme` from `packages/tui/src/theme/index.ts`)

**CORRECT import: `import type { Theme } from "../theme"`** (NOT `../../theme`)

## Tokenizer logic
- `tokenizeInput(text)`: scan for URL, path, cmd-name, flag, quote tokens; collect matches with index/end; sort by index; fill gaps with "text" tokens
- `tokenizeOutput(text)`: same but only URL and path

## Render logic (return JSX.Element)
```typescript
import { JSX } from "solid-js"

function renderToken(token: Token, theme: Theme): JSX.Element {
  switch (token.type) {
    case "url": return <span style={{ fg: theme.markdownLink, underline: true }}>{token.value}</span>
    case "path": return <span style={{ fg: theme.markdownCode, bold: true }}>{token.value}</span>
    case "cmd-name": return <span style={{ fg: theme.text }}>{token.value}</span>
    case "flag": return <span style={{ fg: theme.markdownLinkText }}>{token.value}</span>
    case "quote": return <span style={{ fg: theme.markdownEmph }}>"{token.value}"</span>
    case "text": return <>{token.value}</>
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
```

## Verification
- `bun typecheck` from packages/tui must pass and produce no errors
- If testing infra exists, tokenizer unit tests should pass

## Commit
`git add packages/tui/src/util/colorize.ts && git commit -m "feat(tui): add colorize util for tool input/output"`
