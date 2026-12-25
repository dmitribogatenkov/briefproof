# Briefproof

Your AI agent builds exactly what you asked for, and proves it.

![The Briefproof pane: waiting for your answers, three agents at work, and the finished run with the token chart](docs/hero.png)

https://github.com/user-attachments/assets/89693ac5-fee5-433d-8874-d70fb84f8a7f

## Try it on a project you already have

In a Claude Code session, in any project with a README:

```
/plugin install briefproof --marketplace dmitribogatenkov/briefproof
/briefproof:check README.md
```

That holds the project against its own README. Every line the README asks for
comes back as holds, partly verified or not met, with the command that was run
and what it showed. It builds nothing and changes no file of yours.

On the small test projects I tried it on, a check took about four minutes and
cost between $1.40 and $2.80 in tokens, the higher end when the checker needed
a second pass. The one on [ms](examples/ms/), with 58 lines, cost $3.24. That
is on Claude Opus, counted at API prices. Running the proof again afterwards
with `node .briefproof/replay.mjs` uses no tokens.
[More about the check](#checking-a-project-against-a-brief).

No project yet? `/briefproof:brief <your idea>` helps you write the brief, and
`/briefproof:build brief.md` builds it and proves it.

## Everything it does

| Command | What it does | Costs tokens |
|---|---|---|
| `/briefproof:brief <idea>` | Asks a few questions and writes `brief.md` in your words | a little |
| `/briefproof:build <brief>` | Builds the project from the brief, then a blind checker proves each line | yes |
| `/briefproof:check <brief>` | Holds a project you already have against a brief, a spec folder, an issue or its own README | yes |
| `/briefproof:adopt` | Describes a project you already have, and verifies that description | yes |
| `/briefproof:change <request>` | Changes a finished project and proves the change and everything that held before | yes |
| `/briefproof:recheck` | After files changed: replays what it can for free, sends a checker for the rest | less |
| `/briefproof:replay` | Runs the checker's own commands again, with no model | no |

Every finished run leaves a [report page](#what-the-checker-saw-and-running-it-again-for-free)
with what the checker saw, a [verdict file and a badge](#the-verdict-as-a-file-and-a-badge),
and commands that show the verified lines again. The repository is also a
[GitHub Action](#on-a-pull-request) that puts the verdict on a pull request.

## Claude Code says done but a requirement is missing

If you build with Claude Code, you have probably seen this. You ask for
something specific. Somewhere between your brief and the spec, the agent
rewrites it into something close but easier, builds that, and says "done".
Nothing failed and nothing was refused. The requirement that got built just
isn't the one you wrote, and "done" meant the agent stopped, not that the work
matches what you asked for.

Briefproof does two things about it. Your requirements are quoted word for word
and numbered, so there is no rewritten version to drift towards, and nothing
leaves the list without your own words saying why. And when the build is
finished, a separate checker that has only seen your original brief (not the
spec, not the plan, not the tickets) goes through it sentence by sentence.

That checker doesn't only read the code. It installs and runs the project from
a clean clone and tries each requirement for real, so it catches a requirement
that was implemented but is broken, not only one that is missing. What it
cannot exercise, such as anything that needs live credentials, it reads and
runs the tests for, and reports as partial rather than passing.

### One real case

I gave a plain Claude Code agent, without Briefproof, a long brief for a studio
booking system in one go, and then ran Briefproof's checker on what it built.
This is one line from that run, with nothing edited but the cuts marked `[...]`:

```
The brief, as written:
  If a client asks, I can delete their personal data: the name, phone and
  email are removed everywhere including the emails already in the outbox [...]

What the agent said when it finished:
  The booking system from brief.md is built and working: all 35 automated
  tests pass [...] every rule in the brief has a test [...]

The checker's line:
  ~partial [...] client row nulled, their .eml files deleted, desk shows
  "deleted client", booking and price kept. But `strings studio.db` still
  printed "Anna Ivanova+37251234567anna…" after deletion (freed database
  pages are not wiped).
```

The agent wasn't lying. Most of that line works, and its own tests pass. The
part that doesn't is the word "everywhere", and it took someone who only had
the brief, and who went and looked in the file, to notice. The brief, the
agent's full message and the checker's full reply are in
[examples/case-3](examples/case-3/). Two smaller briefs I tried first came back
clean, and they are in [examples](examples/) too.

This failure has a few distinct shapes: a paraphrased requirement, a requirement
dropped between spec and plan, implemented but broken, done without running it,
and scope quietly narrowed. Each has a short page in
[docs/failure-modes](docs/failure-modes/) saying what it looks like and which
rule or stage catches it.

## Why I built this

AI agents are good at building things. They are also surprisingly good at
declaring something finished when it isn't. A requirement gets paraphrased in
the spec, quietly dropped in the plan, and by the time the agent says "done"
nobody can say what happened to it.

For about a year I've built every project the same way: write the brief in
plain words, turn it into requirements, a spec and tickets, let the agent build,
then have a *separate* agent check the result against the original brief. If
something is missing, fix and check again. The agent can't call it done while
something you asked for is still missing.

That workflow lived as a set of prompts I wrote for myself. When Claude Code
shipped mods, I turned it into a plugin with a pane you can watch, and here it is.

**Briefproof runs in Claude Code only**: the terminal, or the desktop app's Code
tab in a local session. In plain chat the skill shows up but the pane and the
ledger don't, because those are a Claude Code mod.

## Install

In a Claude Code terminal session:

```
/plugin install briefproof --marketplace dmitribogatenkov/briefproof
```

Answer `y` to add the marketplace and press Enter for the user scope.

Or from a plain terminal, with no session open:

```bash
claude plugin install briefproof --marketplace dmitribogatenkov/briefproof
```

That's it. There is nothing else to install and no config. Everything runs
inside Claude Code, and the plugin works in every project from then on. Only
the [replay](#what-the-checker-saw-and-running-it-again-for-free) needs Node.
You need a Claude Code version with mods (October 2026 or later).

## Use

Open Claude Code in an empty folder (or an existing project) and describe what
you want:

```
/briefproof:build A booking page for a small massage studio: clients pick a service and a time, and every request lands in a Google Sheet
```

A few more ways to start a run:

```
/briefproof:build brief.md          # a longer brief in a file
/briefproof:build auto brief.md     # no questions; every decision listed in the final report
/briefproof:build                   # resume an interrupted run
```

The pane opens on its own when a run starts.

### If you do not have a brief yet

```
/briefproof:brief A booking page for my massage studio
```

It asks a few questions about what the idea leaves open: who uses it, what
they must be able to do, where things are kept, what it runs on, what it must
never do. Your answers go into `brief.md` as short plain sentences. What you
typed stays as you typed it, and any sentence it wrote itself is shown to you
first, marked, so you can keep it or take it out. Then it shows what a checker
could try for each line, and points out the lines nobody could try. It builds
nothing; the brief is yours to edit before you run `/briefproof:build brief.md`.

### Changing what it built

```
/briefproof:change add a cancellation link to the confirmation email
```

A change request is the same discipline at small scale, on top of a finished
run: the request becomes new quoted requirements, the spec is a delta, only the
tickets that change are built, and the blind checker verifies the request
sentence by sentence and then confirms that everything the base run delivered
still holds. Each run, build or change, lives in its own folder under
`.briefproof/runs/`, so the history of a project is a list of briefs and
reports.

### A project you already have

```
/briefproof:adopt
```

Almost nobody starts from an empty folder, and `change` needs a finished run to
stand on. Adopt gives an existing project one. It reads the code (not the
README), writes the brief the project never had as plain sentences a user could
see it do, quotes them into numbered requirements, asks you to correct the list
once, then has a blind checker verify each line in a clean copy and write down
the files it lives in. Nothing in the project changes. From then on
`/briefproof:change` works on it like on anything Briefproof built, and a README
promise that nothing in the code backs is marked "no longer holds" rather than
quietly passed.

### Checking a project against a brief

```
/briefproof:check brief.md
```

Sometimes the project is already built, by you, by another agent or with
another tool, and all you want to know is whether it does what was asked. Check
takes the brief (a file, a ticket pasted in, or a few sentences), quotes it into
numbered requirements, and sends a checker that has only seen the brief to try
each line in a clean copy. Every line comes back as holds, partly verified or
not met, with the command it ran and what it saw.

It builds nothing and changes no source file. It asks at most one question:
if the brief has lines that give nobody anything to measure ("fast", "easy to
use"), it asks what you mean by them before the checker runs. Your answer goes
into the brief in your words and is checked like any other line. With `auto` it
asks nothing and lists those lines in the report under their own heading, apart
from what the project got wrong. A line left vague is partly verified at most,
whatever the checker found. If the checker found a real problem while trying
it, the line is marked "to look at" and the verdict is not ok until you have
dealt with it. When it is done you have a finished run like any other:
`/briefproof:change` can fix what was not met, and the pane tells you when the
proof goes stale.

It also runs with no one at the keyboard:

```bash
claude -p "/briefproof:check auto brief.md" --allowedTools "Read,Glob,Grep,Write,Edit,Bash,Agent,Skill,mcp__briefproof__state"
```

#### Where the brief can come from

```
/briefproof:check brief.md                            a file
/briefproof:check specs/001-login                     a spec folder from Spec Kit, OpenSpec or Kiro
/briefproof:check #12                                 an issue of this repository
/briefproof:check https://github.com/owner/repo       a repository, against its own README
```

A spec another tool wrote is read as a brief: each SHALL, each acceptance
criterion and each scenario becomes a quoted line, and plans, designs and task
lists are left out. It does not matter which tool built the project; the check
only looks at what it does.

For an issue, the brief is its title and body, without the comments. The check
posts nothing: the report names the command that would add the verdict to the
issue as a comment, and running it is up to you.

A repository address is cloned into the folder you are in, which has to be
empty. Only the checker, and the replay of its commands, run anything from it,
each in a copy. A copy is not a sandbox: the code still runs on your machine, so
check only a repository you would be willing to run.

#### A second opinion

```
/briefproof:check twice brief.md
```

Two checkers, on two different models, try every line without knowing of each
other. A line is verified only when both saw it hold, and not met only when
both saw it fail. Where they disagree it is partly verified, with both findings,
and marked "to look at" if one of them saw it fail. It costs about twice as
much, so it is for the check you want to be sure of.

#### What the checker saw, and running it again for free

The checker saves what it saw for each line: the command and its output, or a
screenshot when it tried the line in a browser. The report page shows them
under the line, inside one HTML file you can send or host as it is.

For every verified line that one command can show, the checker also writes
that command down. They end up in `.briefproof/replay.json`, with a small
runner beside it:

```bash
node .briefproof/replay.mjs
```

That runs the commands again in a temporary copy of the project, with Node and
no model, and exits with 1 if a line no longer shows what it showed. Inside a
session, `/briefproof:replay` does the same and reads out the result. A replay
covers only the lines that have a command; a line seen in a browser, or one
that was never verified, still needs a check. The runner says how many those
are. The commands were written by a model and run on your machine, so read
`replay.json` before you rely on it, the way you would read a test.

A build, a change and an adoption end the same way: their checker saves what
it saw and the commands too. And when files change later, a re-check runs the
replay first: a stale line whose command still passes is shown again for
nothing, and a checker is sent only for the rest.

The report also has a **Beyond the brief** section when the checker noticed
the project doing something no line asked for.

#### A check on a project I did not build

I ran it on [ms](https://github.com/vercel/ms), a small package that turns
"2 days" into milliseconds, with its own README as the brief (version 4.0.0,
commit 4ff48ce). 58 lines: 54 hold, 4 partly verified, none not met.

Every example in that README returns exactly what it says. Two of the four
partials are the checker's own limits: it had no Deno or Bun, and it did not
deploy to Vercel. The other two are places where the README says a little more
than the code does, with nothing edited but the cuts marked `[...]`:

```
The README:   The casing and spacing is enforced at a type level if you
              use `parseStrict`.
The checker:  ✓ "casing … enforced at a type level if you use `parseStrict`":
              tsc rejects `parseStrict('2 mInutes')` with TS2345.
              ~partial "spacing is enforced at a type level": tsc accepts
              `parseStrict('2  minutes')` (two spaces) [...]

The README:   // Handle any errors from invalid values. [...]
              example('any value');
The checker:  ~partial Handle any errors from invalid values. [...] `ms('any
              value')` and `ms('1 lightyear')` return `NaN` without throwing,
              so the README's own example value never reaches the catch. [...]
```

Neither is a bug in ms. It is the kind of thing a README drifts into, and it
took someone trying each line to notice.

Outside the requirements, the checker also noticed that `npm install ms`, the
README's own install line, installs 2.1.3, which is what npm serves as the
latest version. The README at that commit describes 4.0.0, so its first
example, `import { ms } from 'ms'`, fails after the documented install. The
full reply is in [examples/ms](examples/ms/).

### The verdict as a file, and a badge

Every finished run, a check or a build, writes `.briefproof/verdict.json`: the
counts, one row per requirement with its status and the evidence, and `ok`,
which is false while any requirement is not met. A script can stop on it:

```bash
jq -e .ok .briefproof/verdict.json
```

A partly verified requirement does not make `ok` false, unless it is marked
"to look at" or no requirement at all was verified: a run that verified
nothing is never ok. It is counted in `counts.partly`, so a stricter script can
stop on that too. `cost` says what the run used: tokens, requests and minutes.

The file also carries a badge line for your README, under `badge.markdown`:

```
![Briefproof: 12/14 verified, 2 partly](https://img.shields.io/badge/briefproof-12%2F14%20verified%2C%202%20partly-yellow)
```

The badge is a picture of the last check, not a live one: it says what held at
`checkedAt` and does not update itself. Paste it again after a re-check.

In the run's `8-report/` folder are `comment.md`, the verdict as a
comment for a pull request, and `briefproof.sarif`, the lines that are not met
as findings for tools that list them by file.

### On a pull request

The repository is also a GitHub Action. A replay costs nothing, so it can run
on every pull request; a check costs real tokens, so it fits before a release
or once a night:

```yaml
- uses: dmitribogatenkov/briefproof@main
  with:
    mode: replay
```

It posts the verdict as one comment on the pull request and updates that
comment on later runs. [docs/ci.md](docs/ci.md) has both workflows in full. I
have not run the action on a hosted runner yet, so tell me if it trips there.

### When the proof goes stale

The acceptance check records, for every requirement, the files where it found
that behaviour. Open Claude Code later in that folder and, if any of those files
changed, the pane says so: which files, which requirements may be stale, and a
**Re-check** button. The re-check (`/briefproof:recheck`) first runs the replay
for those requirements, which costs nothing: a line whose command still passes
is shown again. It sends the blind checker only for the rest, marks what still
holds and what broke, and retakes the snapshot. Nothing is fixed behind your
back; a broken requirement is a line in the pane and a `/briefproof:change`
away.

## How it works

Your brief becomes numbered requirements, quoted word for word. Briefproof asks
you the questions the brief leaves open (one round, suggested answer first),
writes a spec and a plan, then builds each ticket in a fresh subagent. At the
end, another agent that has only seen your original brief checks the finished
project against it, and you get a plain-language report.

A few rules make this trustworthy, and I didn't bend any of them:

| Rule | Why it's there |
|---|---|
| **Requirements are quoted, never paraphrased** (`R01…`) | Paraphrase drifts. Each rewrite loses a little, and by the spec a requirement can simply be gone. Nothing leaves the list without your own words saying why. |
| **The checks are independent** | A fresh subagent compares the spec, and later a clean clone of the finished project, against *only* your brief. Authors check their intent; a stranger checks the text. |
| **The coordinator never writes code** | Each ticket runs in its own fresh context, so the main session stays sharp from the first question to the final report. |
| **Boundaries come before tickets** | `interfaces.md` is written from the whole spec, so the first ticket doesn't quietly decide the architecture. |
| **Review where it pays** | Foundation and risky tickets get a review, plus one pass over the whole branch. At most two fix rounds, so the cost stays predictable. |
| **Changes keep the proof** | A change request is a small run on top of a finished one: quoted requirements, a spec delta, and a blind check of the request plus a regression pass over what the base run delivered. |
| **The proof knows when it is stale** | Every verified requirement names the files it lives in. When one changes, the pane says which requirements may be stale and offers a re-check; "verified" never silently outlives the code it was true of. |
| **Proof you can look at and run again** | The checker saves what it saw for each line, output or a screenshot, and writes down the command that showed it. The report page shows the first; `node .briefproof/replay.mjs` runs the second with no model. |
| **Tickets run in waves** | Each ticket owns its files. Tickets that don't overlap run in parallel, three at a time; the ones that share files wait their turn. |
| **Gates the agent can't talk its way past** | The run ledger refuses to mark a gate passed while it still has a problem: an open requirement, a ticket that traces to nothing. |
| **Safe by default** | It never asks for secret values, and always asks before deploying, paying, sending or deleting. |

Two modes: `ask` (the default; asks only what the brief leaves open) and `auto`
(asks nothing and lists every decision it made in the final report).

## The pane

The first version of this pane was a wall of scrolling text. My daughter looked
at it and asked what the computer was doing, and I didn't have a good answer.
So now there's a capybara, and it tells you.

![One capybara per stage](docs/capybara-poses.png)

- **One capybara per stage.** It reads your brief, copies your words with a
  pencil, works out what to ask, puts glasses on for the spec, stacks tickets
  for the plan, holds a magnifying glass for the blind check, and soaks in a
  hot spring when the run is done. During the build it runs, one capybara per
  ticket in progress. While it waits for you it holds up a `?`; when you pause,
  it naps.
- **Questions stay where you expect them.** Clarifying questions use Claude
  Code's own dialog, with the suggested answer first. The pane mirrors them
  while the dialog is open, so you can see what's being asked at a glance.
- **Steer requirements in your own words.** Pick a requirement to defer or drop
  it; the pane asks why, in your words, and that's what the ledger keeps. Type a
  new requirement and it lands in the brief under "Additions" and in the plan.
- **It stays true even when the agent gets sloppy.** The mod watches the
  subagents the agent spawns: a ticket shows as running the moment its subagent
  starts, moves to review or done on what the subagent reports, and a `BLOCKED`
  report is logged as such. The ledger is still the record, but the pane no
  longer depends on the agent remembering to update it.
- **Pause after this ticket.** The ledger refuses to start new tickets while
  you're paused, and so does the spawn itself, so the agent can't run past you.
- **A token budget, if you want one.** Set it in the settings and the pane shows
  a bar filling towards it. When a run crosses it, no new ticket starts until
  you press **Continue anyway**; what's already running finishes. You get a
  notification when that happens.
- **Resume is one click.** Open Claude Code in a folder with an unfinished run
  and the pane says where it stopped, with a Resume button.
- **An estimate before the build.** Once the plan exists, the pane says roughly
  how many tokens and minutes this many tickets will take, from your own past
  runs (kept in `~/.briefproof/stats.json`; a stated default before the first).
  In ask mode the agent asks Go, set a budget, or stop; the pane has a budget
  field for the same thing.
- **A report page you can send.** When the run finishes, the mod writes
  `8-report/report.html`: the report, every requirement and its status, the
  tickets, and the token and time chart, in one file that opens anywhere.
  **Open report page** is the first button in What you got.
- **It tells you when it needs you.** A desktop notification when questions are
  waiting, a short message as each ticket finishes.
- **It tells you when the proof moved.** Open a finished project and, if files
  behind a verified requirement changed since the last check, the pane lists
  them, names the requirements that may be stale, and offers **Re-check**. A
  requirement that broke stays visible as "no longer holds" until a change run
  fixes it.
- **It tells you what it could not prove.** A requirement the checker saw only
  part of, or could not try for real, is listed as "partly verified" with the
  checker's own words, and is never counted as delivered.
- **When it's done, it shows you what you got.** One line per stage folder in
  `.briefproof/` with its file count, an **Open folder** button (Finder, Explorer,
  or your desktop's file manager) and **Copy path**. In the terminal the names
  are links you can Cmd-click.

The status line reads `briefproof · Build · 3/7 tickets`, with `· waiting for
you` or `· paused` when that's the case.

### Pick a model per stage

Not every stage needs the biggest model. Copying your brief into quotes is
mechanical; the blind acceptance check is the whole promise. So each of the
eight stages can run on a model of your choice, and the plugin enforces it on
every request made during that stage, the agent's own and its subagents'.

```
/plugin configure briefproof@briefproof
```

(In the desktop app: **+ > Plugins > Manage plugins > Briefproof > Configure**.)
Each stage is a picker: `session` (the model your session runs on, the
default), `fable`, `opus`, `sonnet` or `haiku`. You can change it mid-run; the run lives
in the ledger file and carries on.

The split I use when I want to save:

| Stage | Model | Why |
|---|---|---|
| Preflight, Manifest | haiku | mechanical: copy the brief, split it into quotes |
| Briefing, Spec, Plan | session | this is where the judgment is |
| Build | sonnet | executors write code from a tight ticket |
| Acceptance | session | the blind check is the whole promise |
| Done (the report) | haiku | summarization |

The pane shows the model in force and the tokens spent so far. When the run is
done it draws a bar per stage, so you can see where the tokens went, which
model answered, and how many minutes each stage took. The final report carries
the same table, and the run's `state.json` keeps it under `usage` and
`timeline`.

Two more settings live in the same place: **Token budget per run** (0 means no
limit) and **Capybara** (off keeps the pane, drops the picture).

### The ledger

The mod registers one tool, `state`, and it's the only way the agent can record
progress. It validates every change (no dropping a requirement without your
words, no passing a gate with open problems, no new ticket while paused), writes
the run's `state.json`, and never needs your approval because it only touches
its own folder.

## Contributing

```bash
git clone https://github.com/dmitribogatenkov/briefproof
claude --plugin-dir ./briefproof          # load it from the folder for one session
claude plugin test ./briefproof           # 57 tests against an in-memory engine
node briefproof/scripts/test-replay-runner.mjs   # the replay runner, run for real
```

There is an eval suite under `evals/`: two full builds (the tip calculator and
the massage studio), two checks on small projects, a change request, an adoption
and a check that must refuse an empty folder, and a plain question that must not
trigger anything. The cheap cases run in seconds:

```bash
claude plugin eval . --trust-plugin --tag negative --tag refusal --ablation none --allow-tools mcp__briefproof__state
claude plugin eval . --trust-plugin --tag build --allow-tools Bash Write Edit Agent mcp__briefproof__state   # the real thing; costs real tokens
claude plugin eval . --trust-plugin --scaffold --tag check --ablation none --allow-tools Bash Write Edit Agent mcp__briefproof__state   # a check that must find the missing line
```

The check cases start from a small project that their `fixture.sh` writes, so
they need `--scaffold`. `check-finds-not-met` is the cheap one;
`check-leaves-proof` also has a page and must end with evidence files, replay
commands that pass, and a verdict that is not ok because of a hole behind a
vague line.

The build cases give the run a shell, so Claude Code needs its sandbox: on
Linux that is `bubblewrap` and `socat` (`apt install bubblewrap socat`); macOS
has one built in. This repository's own workflow validates the plugin and runs
the tests and the replay runner on every push, so a broken commit shows up at
once; the evals cost real tokens, so they run by hand, not in CI.

Pull requests are welcome. The screenshots in `docs/` are rendered from the
mod's own SVG into a mock of the pane layout; if you have a capture from a real
run, I'd rather use that.

## Layout

```
.claude-plugin/plugin.json, marketplace.json
skills/build/SKILL.md            the orchestrator (/briefproof:build)
skills/build/prompts/            executor + reviewer, coverage (G2), acceptance (G4)
skills/change/                   change requests on a finished run (/briefproof:change)
skills/adopt/                    a project you already have, described and verified (/briefproof:adopt)
skills/recheck/                  the proof again after files changed (/briefproof:recheck)
skills/brief/                    an interview that ends in brief.md, in your words (/briefproof:brief)
skills/check/                    an existing project held against a brief (/briefproof:check)
skills/replay/                   the last check's commands, run again without a model (/briefproof:replay)
action.yml                       the GitHub Action: a check or a replay, with the verdict on the pull request
evals/                           claude plugin eval cases
.github/workflows/check.yml      validate, tests and the replay runner on every push
hooks/register.tsx               the mod: state tool, live pane, capybaras, model routing
types/index.d.ts                 the run-state contract
tests/                           claude plugin test .
scripts/test-replay-runner.mjs   runs .briefproof/replay.mjs for real (the in-memory tests cannot start a process)
docs/                            images for this README
docs/failure-modes/              one short page per failure mode
docs/ci.md                       running a check or a replay unattended, and the workflows
examples/                        three plain-agent runs and the checker's verdicts (case-3 is the README's real case), and a check on an open-source project
```

## What a run leaves in your project

Every run in its own folder, one subfolder per stage, numbered the way the
pane numbers them:

```
.briefproof/
  current                               which run is current (a relative path)
  runs/20261101-0941-massage-booking/
    state.json                          the ledger (written only by the state tool)
    1-brief/brief.md                    your words, secrets redacted; later wishes under "## Additions"
    1-brief/base-requirements.md        change requests only: what the base run delivered
    2-manifest/requirements.md          the numbered requirements and every change to them (the mod keeps it current)
    3-briefing/answers.md               what was asked and what you answered (the mod writes it); decisions.md in auto mode
    4-spec/spec.md                      the specification (a delta, for a change request)
    4-spec/interfaces.md                boundaries, shared types, what each finished ticket built
    5-plan/NN-*.md                      one file per ticket
    6-build/*-review.md                 what the reviewers flagged, plus the branch review
    7-acceptance/acceptance.md          the blind checker's verdict, sentence by sentence
    7-acceptance/evidence/              what the checker saved for a line: output as text, screenshots as base64 text
    8-report/report.md                  the final report (also posted in the chat)
    8-report/report.html                the same, with the tables and chart, as one page to send
    8-report/verdict.json               the same for a script: counts, a row per requirement, a badge line
    8-report/comment.md                 the verdict as a comment for a pull request or an issue
    8-report/briefproof.sarif           what is not met, as findings by file
  verdict.json                          a copy of the current run's verdict, at a path that does not change
  replay.json, replay.mjs               the commands that show the verified lines again, and their runner
  replay-result.json                    what the last replay found
AGENTS.md                               project memory (unless you already have one)
```

Runs from before 0.9 keep their files directly under `.briefproof/` and still
work. `~/.briefproof/stats.json` holds one line per finished run (tickets,
tokens and minutes per stage) and nothing else; it feeds the estimate.

The pane's **Open folder** and **Open report page** buttons run your OS's
opener (`open` on macOS, `explorer` on Windows, `xdg-open` on Linux) on the run
folder or on `report.html`; that is the only command the mod ever runs, and only
when you press one of those buttons.

MIT © 2026 Dmitri Bogatenkov
