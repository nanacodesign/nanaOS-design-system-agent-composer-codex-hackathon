# Working agreement

Ryan adopted the Orbition Codex–Claude responsibility split for this repository
on 2026-12-05. This file is the shared source of instructions; `CLAUDE.md`
points here. Read `CONTRIBUTING.md` for source locations and verification.

## Responsibilities

- Ryan owns scope and final decisions. Agent agreement is advice, not approval.
- Codex leads planning, coordination and independent technical review. Codex
  stays read-only on implementation files, including workflow configuration,
  and may maintain requested project rules and decision documentation.
- Actual Claude implements approved changes and handles implementation fixes.
  An internal Codex subagent does not substitute for consultation with Claude.
- Other contributors retain their agreed ownership. Check the branch, working
  tree and active ownership before changing files; preserve existing work.

## Collaboration

- Relay the approved scope to the actual Claude session and verify its
  acknowledgement. Use the visible Claude Desktop chat when Ryan requests it.
- For material choices, each agent states its recommendation and reasons,
  challenges the alternatives, then records the resulting agreement or remaining
  objections. Do not rubber-stamp or manufacture disagreement.
- Bring unresolved material tradeoffs to Ryan. Do not expand the approved step
  to unrelated architecture, design or guardrail changes.
- Existing explicit authorization remains valid. Routine implementation and
  verification within an approved step do not require repeated permission.

## Implementation and review

- Use one coordinated Git writer, normally Claude for implementation, and a
  feature branch. Before new work, that writer verifies the remote default
  branch and safely updates the clean base; do not discard or silently stash work.
- Keep implementation and documentation ownership disjoint. Codex reviews the
  actual diff against the approved scope and checks; Claude handles code fixes.
- Report the base/head commits or exact uncommitted diff, affected files,
  validation results and limitations. Run modifying verification in an isolated
  copy when needed to preserve the implementer's work.
- Distinguish implemented, independently reviewed, locally verified and
  live-verified work. A source review does not establish visual quality, and
  local checks do not establish that GitHub deployment succeeded.
- Build approval does not authorize commits, pushes, PR creation, merges or
  deployment. Obtain the relevant explicit approval before those actions;
  approved commits use the intended human author's identity. Agent review does
  not replace required human PR review.
- Orbition's temporary direct-to-main exception and unrelated product/provider
  instructions do not apply here.
