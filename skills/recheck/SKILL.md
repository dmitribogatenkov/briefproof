---
name: recheck
description: Re-verifies a finished Briefproof run after its files changed. A blind checker tests the requirements whose evidence files moved, the ledger records what still holds and what broke, and the proof snapshot is retaken so the pane's warning clears. Starts only on /briefproof:recheck, usually from the pane's Re-check button.
disable-model-invocation: true
argument-hint: "(no arguments; checks the requirements the pane marked as stale)"
---

# Briefproof · re-check

**First, check you are in Claude Code.** This skill needs the plugin's ledger tool,
`mcp__briefproof__state`. If it is not available, tell the user in one line,
*"Briefproof runs in Claude Code: open the Code tab (local session) or a terminal
and run `/briefproof:recheck`"*, and stop.

A re-check answers one question: does the project still do what the last run
proved? It builds nothing and changes no source file. Fixing is
`/briefproof:change`.

## Start

`state {action: "show"}`. It prints the run folder, `{run}`, and, when files
moved, a `drift:` line naming the changed files and the requirements that depend
on them (`R03, R05 may be stale`; `R02 (base)` means a requirement of the run
this one was a change to). If there is no finished run, say so and stop. If
`show` prints no `drift:` line, nothing changed since the last check: say so in
one line and stop, unless the user asked in words for a full re-check; then every
live requirement is on the list.

## Replay first

If `.briefproof/replay.mjs` exists and `node` is installed, run `node
.briefproof/replay.mjs --json` before anything that costs tokens. It runs, in a
temp copy and with no model, the commands the last checker left for the lines
it verified. Go through the stale requirements:

- **Its command passed:** it is shown again. After `state {action: "recheck"}`,
  record `set_requirement {id, status: "done", note: "replay passed: <its
  command>"}` and leave it off the checker's list.
- **Its command failed, it has no command, or it is a base requirement:** it
  goes to the checker as below.

If every stale requirement was shown again, no checker runs: record them,
`snapshot`, and say in the report that the re-check was done by replay alone,
with the commands, and that `/briefproof:recheck` with the words "with a
checker" sends one anyway. If the user asked for a checker in words, skip this
section. A failed replay step is a reason to send the checker, never a verdict:
do not mark anything `broken` on a replay.

`state {action: "recheck"}`. From here the ledger routes your requests and the
checker's to the Acceptance model and counts them there; the pane shows the
re-check in progress. (The pane's button has usually done this already; calling
it again is harmless.)

## Check

Copy the project to a temp dir: `git clone` only if it is a repo with no
uncommitted changes (a clone holds the last commit, not the files as they are
now); otherwise copy the folder without `node_modules`, `.venv`, `.git` and
`.briefproof`. Spawn a fresh subagent with `prompts/recheck.md`, giving it
*only* `{run}/1-brief/brief.md`, the clone, the path of an empty temp folder for
evidence, and the quotes of the stale requirements the replay did not show
again. For a change run, the brief already carries the `## Change
request` section; for a base requirement, take its quote from
`{run}/1-brief/base-requirements.md`.

Save its reply as `{run}/7-acceptance/recheck-<YYYYMMDD-HHMM>.md`; never
overwrite `acceptance.md`.

## Record

Per requirement the checker reported on:

- `✓` → `set_requirement {id, status: "done", files: [<its FILES>], note: "<evidence>"}`.
  Pass the files even when they did not change; the new list replaces the old one.
  Paths are relative to the project root; the ledger refuses absolute ones.
- `~partial` → `set_requirement {id, status: "partial", files: [<its FILES>], note: "<the checker's words for the part it did not see or could not try>"}`.
  The pane shows it as "partly verified". Never round it up to `done`.
- `✗` → `set_requirement {id, status: "broken", note: "<evidence>"}`.
  Do not ask whether to drop it: the user asked for it once, and it held; now it
  does not. The pane shows it as "no longer holds" until a change run fixes it.
- A **base** requirement (`R02 (base)`) has no id in this run. If it still holds,
  nothing to record. If it broke: `add_requirements {quotes: ["<its quote>"]}`,
  then `set_requirement` on the new id with `status: "broken"`, the files and the
  note `base R02 broke: <evidence>`. It is now this run's problem to show.

For each requirement the checker reported on, also pass what it saved and the
command it gave, as in a check: move the files under `EVIDENCE:` into
`{run}/7-acceptance/evidence/` named after the requirement (screenshots as
base64 text: `base64 < R03-2.png | tr -d '\n' > R03-2.png.b64`), pass them as
`evidence` (continue the numbering: never overwrite a file from an earlier
check), and pass a `✓` line's `REPLAY:` command as `replay: {run, expect,
exit}`, unchanged. Never write a command yourself. Two cases need care:

- **Its old command failed in the replay, the checker says `✓`, and gives no
  new command:** the old command is dead. Record `done` with `replay: {}`, or
  every later replay fails on a line that holds.
- **A line the run logged as "Nothing to measure"** (the log names them, and
  `show` lists the ones marked "to look at") keeps the check's rule: it stays
  `partial`, never `done` or `broken`. If the checker gave it `✗`, record
  `partial` with its finding as `concern`. If the checker found no problem,
  record `partial` with the new note; the concern then goes.

If the checker's `SETUP:` differs from before, pass it once with `state
{action: "replay_setup", setup: [...]}`.

Then `state {action: "snapshot"}`. The ledger hashes the evidence files as they
are now, this run's and its base's; the pane's warning clears and the report
page is rewritten.

## Report

Two to five lines in the chat: how many were checked, which still hold, which
broke (with the evidence in a few words), and, if anything broke,
`/briefproof:change <what to fix>` as the next step. No file needs writing beyond
the recheck reply.

## Red flags

- You fixed something. A re-check only looks.
- You marked a requirement `done` that the checker did not see work.
- You marked a requirement `broken` because a replay step failed. Only a
  checker says that.
- You skipped `snapshot`: the warning stays, the Acceptance model stays in force,
  and the next session repeats the work.
