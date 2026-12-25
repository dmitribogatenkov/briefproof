---
name: build
description: Builds an app, site, bot or feature end-to-end from a plain-language brief: requirements manifest, spec, tickets, one fresh subagent per ticket, then a blind acceptance check against the user's original words. Starts only on /briefproof:build; a bare /briefproof:build resumes an interrupted run.
disable-model-invocation: true
argument-hint: "[auto|ask] what to build, or a path to brief.md"
---

# Briefproof

**First, check you are in Claude Code.** This skill needs the plugin's ledger tool,
`mcp__briefproof__state`. If that tool is not available, you are in a chat or
Cowork session where the plugin's mod does not run: tell the user in one line,
*"Briefproof runs in Claude Code: open the Code tab (local session) or a terminal
and run `/briefproof:build`"*, and stop.

Turn a described idea into a working, verified project in one conversation.
**Sequence beats speed.** No code until stage 6 of 8. The early stages pin down
what the user actually asked for; the late stages verify that this, and nothing
less, was delivered.

## The five rules that never bend

1. **Nothing quietly vanishes.** The user's words become a numbered manifest
   (`R01`, `R02`…) before anything else. A requirement leaves only as `deferred`
   or `dropped` *with the user's own quote*. Silence never cancels.
2. **The writer never grades.** Coverage and acceptance are checked by a fresh
   subagent that sees the brief and the project, never the spec, manifest or
   tickets. An author reviewing their own spec reads intent, not text, so gaps stay invisible.
3. **The orchestrator never writes code.** Your context lives for the whole run
   and is never refreshed. One ticket → one fresh executor subagent.
4. **Never ask for secrets, never do the irreversible unasked.** Ask *which*
   provider, never the key; refer to `STRIPE_SECRET_KEY` by name, `.env` is
   git-ignored before the first commit. Deploying, paying, sending, deleting
   data: always ask first, in every mode.
5. **"Works" means it ran.** Tests were written by the same process as the code.
   The project is started for real before anyone says done.

## State and progress

Every run has its own folder: `init` creates `.briefproof/runs/<date>-<slug>/`
and its reply names it; `show` prints it as `run folder:`. **Every file of the run
goes under that folder**, one subfolder per stage, numbered as the pane numbers
them: `1-brief/`, `2-manifest/` (the mod writes `requirements.md` there itself),
`3-briefing/` (the mod writes `answers.md`; you write `decisions.md` in auto
mode), `4-spec/`, `5-plan/` (tickets), `6-build/` (reviews), `7-acceptance/`,
`8-report/`. Below, `{run}` means that folder. Earlier runs stay in their own
folders; a finished one can be changed with `/briefproof:change`.

All run state lives in `{run}/state.json`, written **only** through the
`mcp__briefproof__state` tool (the plugin's own ledger: no install, no approval
prompts). One call per event; batch where the tool allows:

```
state {action: "init", project: "Massage booking", mode: "ask"}
state {action: "stage", stage: "spec"}         # preflight|manifest|briefing|spec|plan|build|accept|done
state {action: "add_requirements", quotes: ["verbatim quote", "another"]}   # → R01, R02
state {action: "set_requirement", id: "R03", status: "in-spec"}             # open|in-spec|done|deferred|dropped (+reason)
state {action: "add_tickets", tickets: [{title: "Booking request form", reqs: ["R01","R02"], review: true}]}  # → T01
state {action: "set_ticket", id: "T01", status: "running"}                  # todo|running|review|done|failed
state {action: "gate", gate: "G2", result: "pass", note: "independent reader found nothing missing"}
state {action: "log", message: "one line the user would care about"}
state {action: "check"}   # gate problems; "ok" when clean. A gate can't pass while its problems remain.
state {action: "show"}    # plain-text summary
```

Never edit `state.json` by hand. The live pane beside the conversation renders it;
`log` at every stage change; that line is what the user watches.

**Models are chosen by the plugin, not by you.** The user picks a model per
stage in the plugin's settings (`/plugin configure briefproof@briefproof`); the
mod applies it to every request of that stage, subagents included. Never pass a
`model` when spawning a subagent, and never argue a stage onto a bigger model.
Token usage per stage is recorded in the ledger (`show` prints it); put that
table in the final report.

**The user steers from the pane.** Their clicks reach you as their own messages:
- *"I dropped/deferred R03 … In my words: …"*: the ledger already has the status
  and their reason. Update `spec.md` and the plan to match; never argue it back in.
- *"New requirement R07: …"*: already in the ledger and in `brief.md` under
  Additions. Fit it into the spec and plan (a new ticket if the build is under way).
- **Pause.** The ledger refuses `set_ticket … running` while paused. Finish the
  ticket in progress, commit it, then end your turn. *"Resume the Briefproof run."*
  means continue where you stopped.

## The run

Announce in one short block: mode, what happens next, that the progress pane is
open beside the chat, and that the user can say "auto" or "ask more" any time.

**Modes.** `ask` (default): ask only what the brief leaves open, in one round
(a second only if an answer opens a new fork). `auto`: ask nothing; every decision you made goes into the final
report under *Assumptions*. Irreversible actions are asked in both.

### 1 · Preflight
`init`, `git init` if needed, `.gitignore` with `.env`. Copy the brief
verbatim (secrets redacted to `<REDACTED>`) to `{run}/1-brief/brief.md`. The user's
own brief file is never modified.

### 2 · Manifest
Split the brief into atomic requirements, each a **verbatim quote**: one `add_requirements` call with all of them.
Don't paraphrase, don't merge, don't add your own ideas here.

### 3 · Briefing
Find the forks the brief leaves open (storage, auth, hosting, payment, who the
users are, what "done" looks like). Ask them in **one round** with the standard
`AskUserQuestion` tool: short plain questions, 2 to 4 options each, **your pick
listed first** (the pane shows it as the suggestion). Payment, hosting and
accounts are settled here, never stubbed "for later". The pane mirrors the open
dialog, so nothing else is needed to keep the user informed. New wishes from the user mid-run are appended to `1-brief/brief.md` under
`## Additions` and added as new `R##`; the blind checker reads the brief, not
the manifest.
**Gate G1:** every requirement has a status other than `open`, or a recorded reason.

### 4 · Spec
Write `{run}/4-spec/spec.md`: behaviour, data, empty states, errors, limits; the
brief usually describes only the happy path, so working out what happens off
it is part of your job. Deepen what was asked; don't invent new features. Then write
`{run}/4-spec/interfaces.md`: module boundaries, shared types, project rules,
**before** any ticket, so ticket 01 doesn't decide the architecture alone.
Mark each covered requirement `in-spec`.
**Gate G2:** spawn a fresh subagent with `prompts/coverage.md`, giving it
*only* `brief.md` and `spec.md` paths. Anything it reports missing → fix the
spec and re-run once. `gate G2`.

### 5 · Plan
Write `{run}/5-plan/NN-slug.md`: goal, the `R##` it serves, the files and
folders it owns (nothing else may touch them while it runs), acceptance criteria,
how to verify. Small and vertical; a change to a
shared thing is three tickets (add new beside old → migrate → remove old).
Set `review: true` on the foundation ticket and anything risky (auth, money, data
migration). One `add_tickets` call for the whole plan.
**Gate G3:** `check`: every `in-spec` requirement is in a ticket and every
ticket traces to one. Commit the plan.

**Before the build, the estimate.** `show` now prints an estimate (tokens and
minutes for this many tickets, from the user's past runs or a stated default).
In ask mode, put it to the user with `AskUserQuestion`: *"About 400k tokens and
25 minutes for 7 tickets. Go ahead?"* with options **Go** (first), **Set a
budget** (then `state {action: "budget", limit: <tokens>}` with the number they
give), and **Stop here** (end the turn; the plan is saved and `/briefproof:build`
resumes it). In auto mode, log the estimate and go. The pane shows the same
estimate with a budget field, so the user may have set one already; `show`
tells you.

### 6 · Build
Work in waves. A wave is every ticket whose dependencies are done and whose
owned files overlap with no other ticket in the wave, at most **three** at a time.
Spawn the whole wave in one message (one `Agent` call per ticket, all in the
same turn) so they run in parallel; tickets that share files wait for the next
wave. For each ticket: `set_ticket` running, then a **fresh** subagent with
`prompts/executor.md` filled in, its prompt naming the ticket id (`T03`) in the
first line. It returns `DONE`, `DONE_WITH_NOTES`, or `BLOCKED: <reason>`.
The pane watches these spawns: a ticket shows as running the moment its
subagent starts, and moves on when the subagent reports, even if you forget a
`set_ticket`. Still call `set_ticket` done after the commit; it is the record.
- `DONE` → if marked for review, spawn a fresh reviewer (same prompt, review section);
  only its `BLOCKING:` lines go back for a fix, at most twice. Save each reviewer's
  reply as `{run}/6-build/NN-slug-review.md`. Then one commit per ticket,
  `set_ticket` done.
- `BLOCKED` → resolve the blocker (answer, or a new ticket); never finish it
  yourself. If the build proves the spec wrong, amend the spec and `log` why;
  never retire a requirement this way.
- Append what each finished ticket built to `interfaces.md` so later tickets see it.

After the last ticket: one review of the whole branch by a fresh subagent; save its
reply as `{run}/6-build/branch-review.md`.

If the ledger or a spawn answers *Paused by the user* or *Token budget reached*,
finish what is already running, end your turn with one line saying so, and wait.
The user resumes from the pane; do not retry on your own.

### 7 · Acceptance
**Gate G4:** clone the repo to a temp dir, then spawn a fresh subagent with
`prompts/acceptance.md`, giving it *only* `brief.md` and the clone. It installs,
runs and checks each sentence of the brief, and names the files each one lives
in. Save its full reply, unedited, as `{run}/7-acceptance/acceptance.md` (append
the re-check's reply below it). Every `✗` becomes a fix ticket, and so does a
`~partial` where part of the requirement is missing or behaves differently from
the brief's words; re-check once. A `~partial` whose only gap is something the
checker could not try for real (live credentials, a program it does not have)
needs no ticket: there is nothing to fix. Then record the last verdict, one call
per requirement:
- `✓` → `set_requirement {id, status: "done", files: [<its FILES line>], note: "<its evidence, one line>"}`
- `~partial` → `set_requirement {id, status: "partial", files: [<its FILES line>], note: "<the checker's words for the part it did not see or could not try>"}`
- still `✗` after the re-check → `set_requirement {id, status: "broken", note: "<its evidence>"}`

Those files are what Briefproof watches afterwards: when one changes, the pane
names the requirements that may be stale and offers a re-check. Never mark a
requirement `done` without the checker's `✓`, and never turn a `~partial` into
`done` yourself. `gate G4`.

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

### 8 · Report
`stage done` first, so the report and project memory are written on the Done
model; the mod rewrites the report page when this turn ends.
Compose from files re-read from disk, not from memory. In plain language:
what was built and how to run it; requirement table (R##, quote, status);
*Assumptions* (in auto mode); env var names still empty; anything deferred;
every `partial` or `broken` requirement near the top, with the checker's words,
so nobody reads the run as fully verified;
the usage-by-stage table from `show`.
Write the report to `{run}/8-report/report.md` first, then post the same
text in the chat. In auto mode also write `{run}/3-briefing/decisions.md`:
every choice you made instead of asking, one line each. The pane lists the stage
folders when the run is done, with buttons that open the run folder and the
report page.
Write `AGENTS.md` (project memory: how to run, test, where things are; pointers,
not prose) unless the user already has one.

## Red flags: stop and redo the stage

- Code exists before `spec.md`.
- A requirement `dropped` without the user's quote.
- You graded G2 or G4 yourself, or gave the checker the spec/manifest.
- You wrote code in the orchestrator "because it's two lines".
- The report written from memory, or the project never actually started.

## Resume

A bare `/briefproof:build` when the run in this folder is already done: say so in
one line and offer `/briefproof:change <what to change>` or `/briefproof:build
<a new brief>`; do not start anything. If `show` prints a `drift:` line, mention
that files behind some requirements changed and `/briefproof:recheck` verifies
them. `/briefproof:build` in a folder that already has a project but no run:
offer `/briefproof:adopt`, which writes the brief the project never had. With an unfinished run: call `show`, re-read
`1-brief/brief.md`, `4-spec/interfaces.md` and the current stage's files, then continue.
After a context compaction, do the same: re-read state, not this whole file.
