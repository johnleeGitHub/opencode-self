# goal-commands Specification

## Purpose
TBD - created by archiving change enable-goal-feature. Update Purpose after archive.
## Requirements
### Requirement: /goal pause
OpenCode SHALL support `/goal pause` subcommand to pause active goal tracking.

#### Scenario: Pause active goal
- **WHEN** user runs `/goal pause` and a goal is active
- **THEN** goal status changes to "paused"

#### Scenario: Pause with no active goal
- **WHEN** user runs `/goal pause` and no goal is active
- **THEN** no-op (no error)

### Requirement: /goal resume
OpenCode SHALL support `/goal resume` subcommand to resume a paused goal.

#### Scenario: Resume paused goal
- **WHEN** user runs `/goal resume` and a goal is paused
- **THEN** goal status changes back to "active"

#### Scenario: Resume without paused goal
- **WHEN** user runs `/goal resume` and no goal is paused
- **THEN** no-op (no error)

### Requirement: /goal clear
OpenCode SHALL support `/goal clear` subcommand to clear the current goal.

#### Scenario: Clear any goal
- **WHEN** user runs `/goal clear`
- **THEN** goal is removed from session (safe for unknown session)

