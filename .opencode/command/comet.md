---
description: Comet dual-star workflow — auto-detect phase and dispatch
---

Load the Comet skill from `~/.agents/skills/comet/SKILL.md` and follow its Automatic Phase Detection flow.

1. Run `openspec list --json` to find active changes
2. Check `.comet.yaml` for phase state
3. Determine phase per the Decision Core table
4. Dispatch to the correct sub-skill (comet-open, comet-design, comet-build, comet-verify, comet-archive, comet-hotfix, or comet-tweak)

$ARGUMENTS