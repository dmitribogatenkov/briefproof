The reply of Briefproof's blind checker on [vercel/ms](https://github.com/vercel/ms) at commit `4ff48ce`: a fresh agent given only the project's README and a clean copy of the repository, with the prompt from `skills/check/prompts/acceptance.md`. The part under "Second pass" is a second fresh checker that was sent five lines the first reply had left out or merged. Unedited.

---

I checked the project against its brief and found it mostly does what it says. Three gaps:
- **Install:** `npm install ms` gets the old 2.1.3 from npm, not this 4.0.0, and `import { ms } from 'ms'` then fails. Only 4.0.0 nightly builds exist on npm.
- **Type-level spacing:** `parseStrict` lets a double space (`'2  minutes'`) through, so spacing is not fully enforced.
- **Docs:** two README code samples don't compile, and the `npm link` steps fail without a build step the README never mentions.

The README in the copy is the brief, word for word. I installed and built inside the copy and did everything else in my work folder. My two background processes, the local web server and headless Chromium, have both stopped.

**RUNS:** yes. In the copy, `pnpm install --frozen-lockfile`, `pnpm test`, `pnpm build`, `pnpm typecheck`, `pnpm lint` and `pnpm attw` all succeeded. The command that fails as the README gives it is `npm install ms` (see R50).

**REQUIREMENTS:**
- R01 ✓ "convert various time formats to milliseconds": my script ran every README example against the packed build (`ms-4.0.0.tgz`), 240/240 matched.
- R02 ✓ `ms('2 days') // 172800000`: got 172800000.
- R03 ✓ `ms('1d') // 86400000`: got 86400000.
- R04 ✓ `ms('10h') // 36000000`: got 36000000.
- R05 ✓ `ms('2.5 hrs') // 9000000`: got 9000000.
- R06 ✓ `ms('2h') // 7200000`: got 7200000.
- R07 ✓ `ms('1m') // 60000`: got 60000.
- R08 ✓ `ms('5s') // 5000`: got 5000.
- R09 ✓ `ms('1y') // 31557600000`: got 31557600000.
- R10 ✓ `ms('100') // 100`: got 100.
- R11 ✓ `ms('-3 days') // -259200000`: got -259200000.
- R12 ✓ `ms('-1h') // -3600000`: got -3600000.
- R13 ✓ `ms('-200') // -200`: got -200.
- R14 ✓ `ms(60000) // "1m"`: got "1m".
- R15 ✓ `ms(2 * 60000) // "2m"`: got "2m".
- R16 ✓ `ms(-3 * 60000) // "-3m"`: got "-3m".
- R17 ✓ `ms(ms('10 hours')) // "10h"`: got "10h".
- R18 ✓ `ms(60000, { long: true }) // "1 minute"`: got "1 minute".
- R19 ✓ `ms(2 * 60000, { long: true }) // "2 minutes"`: got "2 minutes".
- R20 ✓ `ms(-3 * 60000, { long: true }) // "-3 minutes"`: got "-3 minutes".
- R21 ✓ `ms(ms('10 hours'), { long: true }) // "10 hours"`: got "10 hours".
- R22 ✓ "Years = 'years' | 'year' | 'yrs' | 'yr' | 'y'": all five give 2×31557600000 for '2<unit>'.
- R23 ✓ "Months = 'months' | 'month' | 'mo'": all give 2×y/12.
- R24 ✓ "Weeks = 'weeks' | 'week' | 'w'": all give 1209600000.
- R25 ✓ "Days = 'days' | 'day' | 'd'": all give 172800000.
- R26 ✓ "Hours = 'hours' | 'hour' | 'hrs' | 'hr' | 'h'": all give 7200000.
- R27 ✓ "Minutes = 'minutes' | 'minute' | 'mins' | 'min' | 'm'": all give 120000.
- R28 ✓ "Seconds = 'seconds' | 'second' | 'secs' | 'sec' | 's'": all give 2000.
- R29 ✓ "Milliseconds = 'milliseconds' | 'millisecond' | 'msecs' | 'msec' | 'ms'": all give 2.
- R30 ✓ "can be lowercase (`minutes`)": every unit in lowercase parsed correctly.
- R31 ✓ "uppercase (`MINUTES`)": every unit in uppercase parsed correctly.
- R32 ✓ "or capitalized (`Minutes`)": every unit capitalized parsed correctly.
- R33 ✓ "There can be a space (`2 minutes`)": got 120000.
- R34 ✓ "or not (`2minutes`)": got 120000.
- R35 ✓ "casing … enforced at a type level if you use `parseStrict`": tsc rejects `parseStrict('2 mInutes')` with TS2345.
- R36 ~partial "spacing is enforced at a type level": tsc accepts `parseStrict('2  minutes')` (two spaces), and at runtime it returns 120000.
- R37 ✓ "If no unit is passed (`2`), the unit will default to `Milliseconds`": `ms('2')` gave 2.
- R38 ✓ "Fractional input values like `0.5m`": got 30000.
- R39 ✓ "`-0.5m`": got -30000.
- R40 ✓ "`.5m`": got 30000.
- R41 ✓ "and `-.5m` are supported": got -30000.
- R42 ✓ "Works in … browsers": the built `dist/index.js` loaded as an ES module in headless Chromium and gave the expected values.
- R43 ✓ "server runtimes like Node.js": every example ran under Node v24.22.2.
- R44 ~partial "Deno": Deno is not installed here, so not tried.
- R45 ~partial "or Bun": Bun is not installed here, so not tried.
- R46 ✓ "If a number is supplied to `ms`, a string with a unit is returned": `typeof ms(5000)` is 'string' and `ms(5000)` is "5s".
- R47 ✓ "If a string that contains the number is supplied, it returns it as a number": `ms('100')` gave the number 100.
- R48 ✓ "string with a number and a valid unit, the number of equivalent milliseconds is returned": see R02–R13.
- R49 ✗ "install this package using … npm": `npm install ms` installed 2.1.3. Its `latest` tag on npm is 2.1.3, and `import { ms } from 'ms'` then fails with "SyntaxError: Named export 'ms' not found". The packed 4.0.0 file installs and works with npm.
- R50 ~partial "yarn": `yarn add file:ms-4.0.0.tgz` worked and `ms('1d')` gave 86400000. `yarn add ms` from npm was not run and would get 2.1.3.
- R51 ~partial "pnpm": `pnpm add <tgz>` worked, exporting format, ms, parse and parseStrict. `pnpm add ms` from npm was not run and would get 2.1.3.
- R52 ~partial "deno": `deno add npm:ms` not tried because Deno is not installed.
- R53 ~partial "or bun": `bun add ms` not tried because Bun is not installed.
- R54 ✓ "this package includes TypeScript definitions": the build ships `dist/index.d.ts` and package.json points `types` at it. My example files compiled against it.
- R55 ✓ "ensures that you don't accidentally pass `ms` values that it can't process": tsc gives TS2769 for `ms('any value')` and for `ms(s: string)`.
- R56 ✓ "import the `StringValue` type from `ms`": `import { ms, type StringValue } from 'ms'` compiled, and `example('1 h')` was accepted.
- R57 ~partial "Type Assertion to coerce a `string`": the README snippet fails tsc with TS1196 (`catch (error: Error)`). With a plain catch it compiles. `'any value'` returns NaN rather than throwing, so the snippet's error handling never runs.
- R58 ✓ "create a custom Template Literal Type": `example('5.2 days')` compiled, and tsc rejected `'5 hours'` with TS2345.
- R59 ✓ "you can import `parse` and `format` separately": the named imports work.
- R60 ✓ "`parse('1h'); // 3600000`": got 3600000.
- R61 ✓ "`format(2000); // \"2s\"`": got "2s".
- R62 ✓ "`parseStrict('1h'); // 3600000`": got 3600000.
- R63 ✓ "`parseStrict(str); // tsc error`": a plain string argument gives TS2345. The README snippet as printed errors only because `str` is undefined (TS2304).
- R64 ✓ "`ms` is compatible with the Edge Runtime": the bundle ran in `@edge-runtime/vm` EdgeVM, where `process` is undefined. The README handler returned "Alive since 2h", and `pnpm test:edge` passed 167/167.
- R65 ~partial "used inside … Vercel Edge Functions as follows": not deployed to Vercel and not run in a Next.js app.
- R66 ~partial "Link the package … `npm link`": the link was created (global folder pointed at my work folder), but importing it failed with ERR_MODULE_NOT_FOUND `dist/index.js` until I ran `pnpm build`, which the README does not mention.
- R67 ✓ "`npm link ms` … Node.js will now use your clone": after the build, the linked package gave `ms('1d')` = 86400000.
- R68 ✓ "you can run the tests using: `npm test`": in a fresh clone, `npm test` passed 167 tests under node and 167 under edge. It needs pnpm installed.
- R69 ~partial "Internet Explorer is not supported": not tried. The build targets ES2022 modules, which IE cannot run.

**FILES:**
- R01–R21 (examples), R46–R48: src/index.ts, src/index.test.ts, src/parse.test.ts, src/format.test.ts
- R22–R34, R37–R41 (units, casing, spacing, fractions): src/index.ts, src/parse.test.ts
- R35–R36 (type-level checks): src/index.ts, src/parse-strict.test.ts
- R42–R45 (runtimes): src/index.ts, tsdown.config.ts, package.json
- R49–R53 (install): package.json
- R54–R58 (TypeScript): src/index.ts, tsconfig.json, tsdown.config.ts
- R59–R61 (parse, format): src/index.ts, src/parse.test.ts, src/format.test.ts
- R62–R63 (parseStrict): src/index.ts, src/parse-strict.test.ts
- R64–R65 (Edge): src/index.ts, package.json, jest.config.ts
- R66–R67 (npm link): package.json, tsdown.config.ts
- R68 (npm test): package.json, jest.config.ts
- R69 (IE): tsconfig.json, tsdown.config.ts

**DOCS:**
- The install commands fetch ms 2.1.3 from npm, whose CommonJS API does not match this README.
- "Caught a Bug?" leaves out `pnpm install` and `pnpm build`, so a linked clone has no `dist/` and fails to import.
- `npm test` calls `pnpm run …`, but the README never says pnpm is required.
- Two code samples don't compile: `catch (error: Error)` (TS1196), and `parseStrict(str)` where the parameter is named `s`.
- The type-assertion example implies errors get thrown, but invalid strings return NaN. Also, "enforced at a type level" is not true for spacing.

## Second pass

REQUIREMENTS:
✓ For added safety, we're using [Template Literal Types](https://www.typescriptlang.org/docs/handbook/2/template-literal-types.html) (added in [TypeScript 4.1](https://www.typescriptlang.org/docs/handbook/release-notes/typescript-4-1.html)). — `pnpm build` produced `dist/index.d.ts` with ``StringValue = `${number}` | `${number}${UnitAnyCase}` | `${number} ${UnitAnyCase}` ``. Checked under typescript@4.1.6 and 5.8.3: `'1 h'` and `'5 Minutes'` compile, `'any value'` gives TS2345.
✓ This won't require you to do anything special in most situations — the packed tarball was installed into a fresh consumer. Every README example (`ms('2 days')`, `ms(60000)`, `ms(60000,{long:true})`, `ms(ms('10 hours'))`…) passed `tsc --strict` with exit 0, no annotations or casts needed.
✓ This function will only accept a string compatible with `ms`. — `example(value: StringValue)` accepted `'1 h'`, `'2 days'`, `'-3 days'`, `'2.5 hrs'` and `'5 MINUTES'` (exit 0). It rejected `'any value'`, `'1 lightyear'` and a plain `string` variable with TS2345.
~partial Handle any errors from invalid values. — at runtime, `ms('')`, a 101-character string, `undefined`, `null`, `{}` and `Infinity` throw, and try/catch catches them. But `ms('any value')` and `ms('1 lightyear')` return `NaN` without throwing, so the README's own example value never reaches the catch. The README snippet also fails tsc: `catch (error: Error)` gives TS1196.
✓ If you want strict type checking for the input value, you can use `parseStrict`. — `parseStrict('1h')` returned 3600000. `parseStrict(s: string)` and `parseStrict('1 hour later')` both gave TS2345 under `tsc --strict`.

FILES:
For added safety: src/index.ts, tsdown.config.ts, package.json
This won't require: src/index.ts, package.json
This function will: src/index.ts
Handle any errors: src/index.ts
If you want strict: src/index.ts
