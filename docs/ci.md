# Running a check or a replay without anyone at the keyboard

A check costs real tokens (see the README for what the example runs cost), so
it is not something to run on every push. It fits before a release, or once a
night.

## On your own machine

```bash
claude -p "/briefproof:check auto brief.md" --allowedTools "Read,Glob,Grep,Write,Edit,Bash,Agent,Skill,mcp__briefproof__state"
jq -e .ok .briefproof/verdict.json
```

The first command runs the check and writes `.briefproof/verdict.json`. The
second exits with 1 when any requirement is not met or still open, which is
what stops a script.

`ok` stays true when some requirements are only partly verified, and is false
when none was verified: a checker that could not open your page has proved
nothing. For a stricter stop:

```bash
jq -e '.ok and .counts.partly == 0' .briefproof/verdict.json
```

A line of the brief that gives nothing to measure ("secure", "fast") ends as
partly verified at most. If the checker found a real problem while trying it,
the line is marked "to look at", it is counted in `counts.concerns`, and `ok`
is false. Make the line concrete in the brief and it is judged like any other.

## A replay: no model, no key

A check leaves `.briefproof/replay.json` and `.briefproof/replay.mjs`: the
commands the checker used for the lines it verified, and a runner that needs
only Node. Commit those two files and a replay can run on every push:

```bash
node .briefproof/replay.mjs
```

It copies the project to a temporary folder, runs the setup commands and then
each step, and exits with 1 if a step fails. `--here` runs in the project
itself; `--json` prints the result as JSON. The result is also written to
`.briefproof/replay-result.json`.

A replay covers the lines that have a command. Lines the checker saw in a
browser, and lines that were never verified, are not in it; the last line of
the output says how many verified lines it leaves out. The commands were
written by a model, so read `replay.json` before you commit it.

## In GitHub Actions

I have not run either workflow on a hosted runner yet. Both use the action in
this repository.

On every pull request, a replay, with the result as a comment:

```yaml
name: briefproof replay

on:
  pull_request:

permissions:
  contents: read
  pull-requests: write

jobs:
  replay:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
      - uses: dmitribogatenkov/briefproof@main
        with:
          mode: replay
```

Before a release or once a night, a full check:

```yaml
name: briefproof check

on:
  workflow_dispatch:
  schedule:
    - cron: "0 3 * * *"

jobs:
  check:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
        with:
          persist-credentials: false
      - uses: dmitribogatenkov/briefproof@main
        env:
          ANTHROPIC_API_KEY: ${{ secrets.ANTHROPIC_API_KEY }}
        with:
          brief: brief.md
      - name: Keep the report
        if: always()
        uses: actions/upload-artifact@v4
        with:
          name: briefproof
          path: .briefproof/
          include-hidden-files: true
```

The action's inputs:

| Input | Default | What it does |
|---|---|---|
| `mode` | `check` | `check` sends a blind checker; `replay` runs `.briefproof/replay.mjs` |
| `brief` | `README.md` | check only: a file, a spec folder, or an issue such as `"#12"` (quoted, or YAML reads it as a comment) |
| `comment` | `true` | on a pull request, one comment with the verdict, updated on later runs |
| `strict` | `false` | check only: also fail when a line is only partly verified |
| `twice` | `false` | check only: two checkers on different models, about twice the tokens |

A replay with no steps is not a pass: the job fails and says there was
nothing to replay.

It sets two outputs, `ok` and `summary`, writes the verdict to the job summary,
and fails the job when the verdict is not ok.

The check step is not given the job's GitHub token, since the checker runs the
project's own code; `persist-credentials: false` keeps the checkout from
leaving it in the workspace. An issue of a public repository is read without
it; for a private one, paste the issue into a file and pass that as the brief.

`@main` follows the latest version. To stay on one, put a release tag there
instead.

What I expect to differ from a laptop:

- A fresh runner has no headless browser, so the checker has to install one or
  mark what needs a browser as partly verified.
- A check is billed to the API key in the secret, at API prices. A pull request
  from a fork does not get the secret, so only a replay can run there.
- On a pull request from a fork the job's token cannot write a comment; the
  verdict is still in the job summary.
