---
name: replay
description: Runs again, without a model, the commands a blind checker used to verify a finished Briefproof run, and says which lines of the brief still hold. Costs no tokens beyond this short turn. Starts only on /briefproof:replay.
disable-model-invocation: true
argument-hint: "(no arguments)"
---

# Briefproof · replay

A replay answers one question cheaply: **do the lines that were verified still
hold?** A check or a build left `.briefproof/replay.json`: for each verified
line that one command can show, that command and what its output must contain.
`.briefproof/replay.mjs` runs them with Node, in a temporary copy of the
project, with no model. You start it and read out the result. You change no
file and you fix nothing.

## Run

1. If `.briefproof/replay.mjs` does not exist, say in one line that no finished
   run here has left commands to replay, offer `/briefproof:check <brief>`, and
   stop. If `node` is not installed, say so and stop.
2. Run `node .briefproof/replay.mjs`. It can take a few minutes: the setup
   commands install what the project needs. Its exit code is 0 when every step
   passed. The same result is in `.briefproof/replay-result.json`.

## Report

Two to six lines in the chat:

- how many lines hold again, out of how many have a command;
- each line that failed: its words from the brief, the command, and what the
  runner said (the exit code, or the text the output lacked);
- how many verified lines have no command (seen in a browser, or needing a
  person), so the user knows what a replay does not cover;
- if anything failed or the setup failed: `/briefproof:recheck` has a checker
  look at it properly, and `/briefproof:change <what to fix>` fixes it.

A failed step is a reason to look, not a verdict: the command may depend on
something this machine lacks. Do not touch the ledger; only a checker changes a
requirement's status.

## Red flags

- You edited `replay.json`, or a source file, so that a step passes.
- You called a line "not met" on the replay alone.
- You ran the steps by hand, one by one, in the project itself. The runner
  works in a copy for a reason.
