# A check on a project I did not build: ms

[ms](https://github.com/vercel/ms) is a small package that turns "2 days" into
milliseconds and back. I picked it because its README is mostly exact examples,
which a checker can try one by one.

- **Project:** `vercel/ms`, version 4.0.0, commit
  [`4ff48ce`](https://github.com/vercel/ms/tree/4ff48cec099f0514c3e9bbca18706c9c21122bfb).
- **Brief:** the project's own
  [README.md](https://github.com/vercel/ms/blob/4ff48cec099f0514c3e9bbca18706c9c21122bfb/README.md)
  at that commit, word for word. It is not copied here.
- **Command:** `/briefproof:check auto README.md`, in a fresh clone, on
  2026-11-23.
- **Result:** 58 requirements. 54 hold, 4 partly verified, none not met.

| File | What it is |
|---|---|
| [acceptance.md](acceptance.md) | The checker's reply, one line per requirement, with what it ran and saw |
| [report.md](report.md) | The report the check wrote at the end |
| [verdict.json](verdict.json) | The same as a file a script can read, with the badge line. From before the file had `cost`, `concerns` and `replayable` |

## The four partly verified lines

Two are the checker's own limits: it had no Deno or Bun to try, and it ran the
Edge Runtime in a local VM without deploying to Vercel.

Two are places where the README says a little more than the code does:

- "The casing and spacing is enforced at a type level if you use `parseStrict`."
  Casing is. Spacing is not: the compiler accepts `parseStrict('2  minutes')`
  with two spaces.
- The example commented "Handle any errors from invalid values" calls
  `example('any value')` inside a try/catch. `ms('any value')` returns `NaN` and
  does not throw, so the catch never runs.

Both were run again, separately from the checker, against the built package
with TypeScript 5.8.3 and Node 24, with the same result.

## What it noticed outside the requirements

The check does not count install steps as requirements, so these are in the
report under "Running it" and not among the 58. The checker split the
README its own way, into 69 lines, and in its reply the `npm install` line is
marked `✗`:

- `npm install ms` installs 2.1.3, which is what npm serves as `latest`. The
  README at this commit describes 4.0.0, which is on npm only as a nightly, so
  `import { ms } from 'ms'` fails after the documented install.
- Two code samples in the README do not compile as written. Both already have
  fixes waiting upstream, in pull requests
  [#286](https://github.com/vercel/ms/pull/286) and
  [#294](https://github.com/vercel/ms/pull/294), which were open when this was
  run. The checker knew nothing about them; it found the same two lines by
  compiling the samples.

None of this is a bug in ms. Every example in its README returns exactly what
the README says.
