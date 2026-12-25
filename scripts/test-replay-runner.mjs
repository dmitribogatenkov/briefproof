#!/usr/bin/env node
// The replay runner lives in hooks/register.tsx as text, and `claude plugin test` cannot start a process.
// This runs it for real, with Node, on projects made in a temp folder:  node scripts/test-replay-runner.mjs
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const mod = readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', 'hooks', 'register.tsx'), 'utf8')
const from = mod.indexOf('[', mod.indexOf('export const REPLAY_RUNNER_SOURCE = '))
const to = mod.indexOf("].join('\\n')", from)
assert.ok(from > 0 && to > from, 'REPLAY_RUNNER_SOURCE not found in hooks/register.tsx')
const SOURCE = new Function(`return ${mod.slice(from, to + 1)}`)().join('\n')

function project(plan) {
  const dir = mkdtempSync(join(tmpdir(), 'briefproof-runner-test-'))
  mkdirSync(join(dir, '.briefproof'))
  mkdirSync(join(dir, 'build'))
  writeFileSync(join(dir, 'build', 'data.txt'), 'kept\n')
  writeFileSync(join(dir, '.briefproof', 'replay.mjs'), SOURCE)
  writeFileSync(join(dir, '.briefproof', 'replay.json'), JSON.stringify({ briefproof: 1, project: 'p', setup: [], steps: [], notReplayable: [], ...plan }))
  return {
    dir,
    run: (...args) => spawnSync('node', [join(dir, '.briefproof', 'replay.mjs'), ...args], { cwd: dir, encoding: 'utf8' }),
    result: () => JSON.parse(readFileSync(join(dir, '.briefproof', 'replay-result.json'), 'utf8')),
    done: () => rmSync(dir, { recursive: true, force: true }),
  }
}

const cases = {
  'passes what holds, fails what does not, and honours an expected exit code'() {
    const p = project({ steps: [
      { id: 'R01', quote: 'says hello', run: 'echo Hello, Ada!', expect: ['Hello, Ada!'] },
      { id: 'R02', quote: 'shouts', run: 'echo Hello', expect: ['HELLO'] },
      { id: 'R03', quote: 'ends with code 2', run: 'exit 2', exit: 2 },
      { id: 'R04', quote: 'a folder named build is part of the project', run: 'cat build/data.txt', expect: ['kept'] },
      { id: 'R05', quote: 'ends with code 0', run: 'exit 3' },
    ], notReplayable: [{ id: 'R06', quote: 'seen in a browser' }] })
    const r = p.run()
    assert.equal(r.status, 1)
    assert.match(r.stdout, /✓ R01 {2}says hello\n✗ R02 {2}shouts\n {4}echo Hello\n {4}output lacks "HELLO"\n✓ R03/)
    assert.match(r.stdout, /3\/5 lines hold again; 1 verified line has no command and needs a check/)
    const out = p.result()
    assert.deepEqual([out.ok, out.steps, out.failed, out.notReplayable], [false, 5, 2, 1])
    assert.deepEqual(out.results.map(x => x.ok), [true, false, true, true, false])
    assert.equal(out.results[4].why, 'exit 3, expected 0')
    p.done()
  },
  'works in a copy unless told otherwise'() {
    const p = project({ steps: [{ id: 'R01', quote: 'writes a file', run: 'echo x > made.txt && cat made.txt', expect: ['x'] }] })
    assert.equal(p.run().status, 0)
    assert.equal(existsSync(join(p.dir, 'made.txt')), false)
    assert.equal(p.run('--here').status, 0)
    assert.equal(existsSync(join(p.dir, 'made.txt')), true)
    assert.equal(JSON.parse(p.run('--json').stdout).ok, true)
    p.done()
  },
  'stops when the setup fails, and runs no step'() {
    const p = project({ setup: ['exit 7'], steps: [{ id: 'R01', quote: 'never runs', run: 'echo hi' }] })
    const r = p.run()
    assert.equal(r.status, 1)
    assert.match(r.stdout, /setup failed: exit 7 \(exit 7\)/)
    assert.doesNotMatch(r.stdout, /0\/0/)
    assert.deepEqual([p.result().ok, p.result().steps, p.result().setupFailed.exit], [false, 0, 7])
    p.done()
  },
  'a plan with no steps says so, runs no setup and reports zero steps'() {
    const p = project({ setup: ['exit 9'], notReplayable: [{ id: 'R01', quote: 'seen in a browser' }] })
    const r = p.run()
    assert.equal(r.status, 0)
    assert.match(r.stdout, /No verified line of the last run has a command to run again/)
    assert.doesNotMatch(r.stdout, /0\/0/)
    assert.deepEqual([p.result().steps, p.result().setupFailed], [0, undefined])
    p.done()
  },
  'output larger than a megabyte does not kill a step'() {
    const p = project({ steps: [{ id: 'R01', quote: 'prints a lot', run: 'node -e "process.stdout.write(\'x\'.repeat(3000000)); console.log(\'END\')"', expect: ['END'] }] })
    assert.equal(p.run().status, 0)
    p.done()
  },
}

let failed = 0
for (const [name, run] of Object.entries(cases)) {
  try { run(); console.log(`(pass) ${name}`) } catch (e) { failed++; console.log(`(fail) ${name}\n  ${String(e.message).split('\n').join('\n  ')}`) }
}
console.log(`\n${Object.keys(cases).length - failed} pass, ${failed} fail`)
process.exit(failed ? 1 : 0)
