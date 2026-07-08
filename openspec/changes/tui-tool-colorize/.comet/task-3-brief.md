# Task 3: Shell tool — input command + output coloring

## Context
The colorize util is at `packages/tui/src/util/colorize.tsx`. Theme type exported from `packages/tui/src/theme/index.ts`.

## What to do
1. **Add imports**: In `packages/tui/src/routes/session/index.tsx`, add:
   - `import { colorizeToolInput, colorizeToolOutput } from "../../util/colorize"`

2. **Shell inline command**: Find the `function Shell` component. Locate where the command string is rendered as `$ {command}` inside `<Show>` and `<InlineTool>`. Wrap the command with `colorizeToolInput(command, theme)`.

3. **Shell output**: Find where the Shell output body is rendered as `<text fg={theme.text}>{body}</text>`. Replace `{body}` with `{colorizeToolOutput(body, theme)}`.

4. **Shell InlineTool children**: The fallback InlineTool that renders `{stringValue(props.input.command)}` as children should use `{colorizeToolInput(stringValue(props.input.command) ?? "", theme)}` instead.

## Theme access
The Shell component should already have `const { theme } = useTheme()`. If it uses `theme` from a different source, that's fine — just use whatever `theme` variable is available in scope.

## Verification
- `bun typecheck` from packages/tui — clean
- Don't break the existing rendering

## Commit
`git add packages/tui/src/routes/session/index.tsx && git commit -m "feat(tui): colorize Shell tool input/output"`