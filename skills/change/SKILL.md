---
name: change
description: Changes a project that Briefproof already built, with the same discipline at small scale. The request becomes new quoted requirements, a spec delta, only the tickets that change, and a blind re-check of the request plus a regression pass over what the base run delivered. Starts only on /briefproof:change.
disable-model-invocation: true
argument-hint: "[auto|ask] what to change, in plain words"
---

# Briefproof · change request

**First, check you are in Claude Code.** This skill needs the plugin's ledger tool,
`mcp__briefproof__state`. If it is not available, tell the user in one line,
*"Briefproof runs in Claude Code: open the Code tab (local session) or a terminal
and run `/briefproof:change`"*, and stop.

A change request is a short Briefproof run on top of a finished one. Everything
in `/briefproof:build` still holds (read its five rules if you have not this
session): the request is quoted, never paraphrased; a stranger checks the result
against the words; no code before the spec delta; one fresh executor per ticket.
What differs is scope: you touch only what the request needs, and you prove the
rest still works.

## Start

```
state {action: "init", kind: "change", request: "<the user's words, verbatim>", mode: "ask"}
```

The ledger refuses when this folder has no finished run (tell the user to run
`/briefproof:build` for a new project, or `/briefproof:adopt` for one that
already exists) or when the run is unfinished (resume it instead). A finished
adoption is a base run like any other; its brief is what the project did when
it was adopted, and a requirement marked `broken` there is fair game for the
request.
On success it creates a new run folder, `{run}`, and names the base run,
`{base}`. The mod has already written:

- `{run}/1-brief/brief.md`: the base brief with a `## Change request` section
  holding the request verbatim. This is the brief for this run.
- `{run}/1-brief/base-requirements.md`: what the base run delivered, for the
  regression pass.

Read `{base}/4-spec/spec.md`, `{base}/4-spec/interfaces.md` and the project's
`AGENTS.md` before anything else. You are changing a known system, not
discovering one.

## Stages

The eight stages are the same and the pane shows them the same way; most are
shorter.

1. **Preflight.** Confirm the working tree is clean (commit or ask). `stage manifest`.
2. **Manifest.** `add_requirements` with verbatim quotes from the *change
   request section only*. The base requirements are not re-added; they are the
   regression list.
3. **Briefing.** Ask only what the request leaves open, one round, suggested
   answer first, through `AskUserQuestion`. Often nothing.
4. **Spec.** Write `{run}/4-spec/spec.md` as a **delta**: start with one line
   naming the base spec, then only the sections that change, each saying what it
   replaces. Copy `{base}/4-spec/interfaces.md` to `{run}/4-spec/interfaces.md`
   and amend it; never edit the base run's files. **Gate G2:** the coverage
   checker reads `{run}/1-brief/brief.md` and the delta; tell it to check the
   change request section against the delta.
5. **Plan.** Tickets for the change only, each naming the files it owns. If a
   change touches a shared boundary, the three-ticket rule from the build skill
   applies (add beside, migrate, remove). **Gate G3**, commit the plan.
6. **Build.** Waves, fresh executors, reviews where it pays, exactly as in the
   build skill. Executors read `{run}/4-spec/interfaces.md`.
7. **Acceptance.** Clone to a temp dir and spawn the blind checker with
   `prompts/acceptance.md`, giving it `{run}/1-brief/brief.md`,
   `{run}/1-brief/base-requirements.md` and the clone. Tell it: *check every
   sentence of the Change request section as the brief; then, for each line of
   base-requirements.md, confirm it still holds with one quick check each and
   report any that broke.* A broken base requirement is a fix ticket before
   anything else. Save the reply as `{run}/7-acceptance/acceptance.md`. Then
   record the evidence for each new requirement, as in the build skill: `✓` →
   `set_requirement {id, status: "done", files: [<its FILES line>], note: "<evidence>"}`;
   `~partial` → `status: "partial"` with the checker's words for the part it did
   not see or could not try as the note (a fix ticket first if that part can be
   fixed); still `✗` after the re-check → `status: "broken"`. Never turn a
   `~partial` into `done` yourself.
   The pane watches those files afterwards, together with the base run's: when
   this run finishes, the proof covers the whole chain. `gate G4`.
8. **Report.** `stage done` first, so the report and project memory are written
   on the Done model; the mod rewrites the report page when this turn ends. Then
   `{run}/8-report/report.md`: what changed and why, the new `R##` table, the regression result (N of N base requirements still hold), anything
   deferred, every `partial` or `broken` requirement with the checker's words, and the usage table from `show`. Update `AGENTS.md` if how to run
   or test changed.

**What the checker saved, and the commands that show it again.** Make an empty
temp folder for evidence, outside the clone, and give the checker its path with
the rest. From its reply:
- For each line under `EVIDENCE:`, move the files into
  `{run}/7-acceptance/evidence/`, named after the requirement (`R03-1.txt`,
  `R03-2.png`). Turn each screenshot into base64 text and delete the picture
  (`base64 < R03-2.png | tr -d '\n' > R03-2.png.b64`; skip one over 500 KB).
  Pass the names with the verdict: `evidence: ["7-acceptance/evidence/R03-1.txt"]`.
  Never edit these files or make your own.
- For each `✓` line under `REPLAY:`, pass its command with the verdict:
  `replay: {run: "<its RUN>", expect: ["<its EXPECT>"], exit: <its EXIT, if any>}`.
  Only for `done`, only the checker's own command, unchanged. Then once:
  `state {action: "replay_setup", setup: [<its SETUP commands>]}`.
- After `stage done`, if `.briefproof/replay.mjs` exists and `node` is
  installed, run `node .briefproof/replay.mjs` once. A step that fails there
  was a bad command, not a bad project: take it away with `set_requirement
  {id, status: "done", replay: {}}`, and do not repair it. If the setup
  fails, take every command away the same way. Say in the report how many
  lines `node .briefproof/replay.mjs` shows again without a model.
  If that file was not written, no line has a command: say that and do not
  name the file as something to run.

## Red flags

- You edited a file under `{base}/`. Base runs are history.
- A base requirement broke and the report says "done" anyway.
- You rewrote the whole spec instead of a delta: the reader loses what changed.
- The request grew into a redesign. Say so, and offer `/briefproof:build` with a
  new brief instead.

## Resume

A bare `/briefproof:change` with an unfinished change run in this folder: `show`,
re-read `{run}/1-brief/brief.md` and the current stage's files, continue.
