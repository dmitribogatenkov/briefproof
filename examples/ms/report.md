The report `/briefproof:check` wrote at the end of the run on [vercel/ms](https://github.com/vercel/ms) at commit `4ff48ce`. Unedited.

---

# ms · checked against README.md

Of the brief's 58 lines, **54 hold**, **4 hold in part**, and **none fail**.

## Not met

None.

## Partly verified

- **R35** "The casing and spacing is enforced at a type level if you use `parseStrict`." Casing is enforced: `parseStrict('2 mInutes')` is a tsc error. Spacing is not: tsc accepts `parseStrict('2  minutes')` with two spaces, and at runtime it returns 120000.
- **R39** "server runtimes like Node.js, Deno, or Bun". Node.js works: every example ran under Node v24. Deno and Bun were not installed, so they were not tried. Check them yourself.
- **R49** "Handle any errors from invalid values." `ms('')`, `undefined`, `null`, `{}`, `Infinity` and strings over 100 characters throw. But `ms('any value')`, the README's own example, returns `NaN` without throwing, so the snippet's catch never runs. The snippet also fails to compile: `catch (error: Error)` gives TS1196.
- **R58** "It can be used inside environments like Vercel Edge Functions as follows:" It was tried only in the Edge Runtime VM (`@edge-runtime/vm`), where the README handler worked. It was not deployed to Vercel or run in a Next.js app.

## Holds

- R01 Use this package to easily convert various time formats to milliseconds.
- R02–R13 All twelve `ms('…')` string examples return the documented numbers.
- R14–R17 All four `ms(<number>)` examples return the documented short strings.
- R18–R21 All four `{ long: true }` examples return the documented long strings.
- R22–R29 Every unit alias works for years, months, weeks, days, hours, minutes, seconds and milliseconds.
- R30–R32 Lowercase, uppercase and capitalized units all parse.
- R33–R34 With a space (`2 minutes`) and without one (`2minutes`).
- R36 No unit defaults to milliseconds (`ms('2')` returns 2).
- R37 Fractional inputs `0.5m`, `-0.5m`, `.5m` and `-.5m` work.
- R38 Works in browsers: the built module ran in headless Chromium.
- R40 A number in returns a string with a unit.
- R41 A numeric string returns a number (`'100'` returns 100).
- R42 A number with a valid unit returns milliseconds.
- R43 TypeScript definitions ship in `dist/index.d.ts`.
- R44 Template Literal Types, checked under TypeScript 4.1.6 and 5.8.3.
- R45 Invalid values such as `ms('any value')` are tsc errors.
- R46 The README examples compile under `--strict` with no casts.
- R47 `StringValue` can be imported.
- R48 A function typed with `StringValue` rejects incompatible strings.
- R50 Custom template literal types work.
- R51 `parse` and `format` can be imported on their own.
- R52 `parse('1h')` returns 3600000.
- R53 `format(2000)` returns "2s".
- R54 `parseStrict` gives strict type checking.
- R55 `parseStrict('1h')` returns 3600000.
- R56 `parseStrict` with a plain `string` is a tsc error.
- R57 Compatible with the Edge Runtime: it ran in EdgeVM, and `pnpm test:edge` passed 167/167.

## Running it

- `pnpm install`, `pnpm test` (167 node tests and 167 edge tests), `pnpm build`, `pnpm typecheck`, `pnpm lint` and `pnpm attw` all pass.
- **The install commands don't install this version.** `npm install ms` installs 2.1.3, which is npm's `latest` tag. With that version, `import { ms } from 'ms'` fails with "Named export 'ms' not found". On npm, 4.0.0 exists only as nightly builds.
- "Caught a Bug?" leaves out `pnpm install` and `pnpm build`. Without them, a linked clone has no `dist/` and fails to import.
- `npm test` calls pnpm, but the README never says pnpm is needed.
- Two README samples don't compile: `catch (error: Error)` gives TS1196, and `parseStrict(str)` uses `str` where the parameter is named `s`.

---

`/briefproof:change <what to fix>` works here now. It verifies the fix and re-checks everything that already holds.
