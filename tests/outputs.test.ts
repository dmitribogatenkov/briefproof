import { expect, test } from 'claude-code/testing'
import { apply, commentMd, replayFile, reportPage, REPLAY_RUNNER_SOURCE, runVerdict, sarif, summary } from '../hooks/register'

// What a finished check leaves for people and scripts outside the session (0.13.0).

function checked() {
  let s = apply(null, { action: 'init', kind: 'check', project: 'greet' }).next!
  s = apply(s, { action: 'add_requirements', quotes: ['prints "Hello, <name>!"', '--shout prints it in capitals', 'works in the browser | too', 'it is secure'] }).next!
  s = apply(s, { action: 'set_requirement', id: 'R01', status: 'done', files: ['greet.py'], note: 'python3 greet.py Ada printed Hello, Ada!', replay: { run: 'python3 greet.py Ada', expect: ['Hello, Ada!'], exit: 0 }, evidence: ['7-acceptance/evidence/hello.txt'] }).next!
  s = apply(s, { action: 'set_requirement', id: 'R02', status: 'broken', files: ['greet.py'], note: 'unrecognized arguments: --shout' }).next!
  s = apply(s, { action: 'set_requirement', id: 'R03', status: 'done', note: 'opened index.html, saw the greeting', evidence: ['7-acceptance/evidence/page.png.b64'] }).next!
  s = apply(s, { action: 'set_requirement', id: 'R04', status: 'partial', note: 'read "secure" as: no shell injection through the name', concern: 'a name with a backtick runs a command' }).next!
  s = apply(s, { action: 'replay_setup', setup: ['pip install -r requirements.txt'] }).next!
  s = apply(s, { action: 'gate', gate: 'G4', result: 'pass' }).next!
  return apply(s, { action: 'stage', stage: 'done' }).next!
}

test('a real problem on a vague line is a concern: the line stays partly verified and the verdict is not ok', () => {
  let s = apply(null, { action: 'init', kind: 'check', project: 'greet' }).next!
  s = apply(s, { action: 'add_requirements', quotes: ['prints a greeting', 'it is secure'] }).next!
  s = apply(s, { action: 'set_requirement', id: 'R01', status: 'done', note: 'saw it' }).next!
  expect(() => apply(s, { action: 'set_requirement', id: 'R01', status: 'done', concern: 'x' })).toThrow(/concern goes with status partial/)
  s = apply(s, { action: 'set_requirement', id: 'R02', status: 'partial', note: 'read "secure" as safe from injection', concern: 'a backtick in the name runs a command' }).next!
  let v = runVerdict(s)
  expect([v.ok, v.counts.partly, v.counts.concerns, v.badge.color]).toEqual([false, 1, 1, 'orange'])
  expect(v.badge.message).toBe('1/2 verified, 1 partly, 1 to look at')
  expect(s.log.some(l => /R02 to look at: a backtick/.test(l.msg))).toBe(true)
  // Adding evidence afterwards is not a new verdict: the concern stays, and the summary names it.
  s = apply(s, { action: 'set_requirement', id: 'R02', status: 'partial', evidence: ['7-acceptance/evidence/R02-1.txt'] }).next!
  expect(s.requirements[1]!.concern).toBe('a backtick in the name runs a command')
  s = apply(s, { action: 'gate', gate: 'G4', result: 'pass' }).next!
  const finished = apply(s, { action: 'stage', stage: 'done' }).next!
  expect(summary(finished)).toMatch(/to look at: R02 \(a backtick in the name runs a command\)/)
  // The next verdict on the line does not inherit the concern.
  s = apply(s, { action: 'set_requirement', id: 'R02', status: 'partial', note: 'read "secure" as safe from injection: nothing found' }).next!
  v = runVerdict(s)
  expect([v.ok, v.counts.concerns, v.badge.color, s.requirements[1]!.concern]).toEqual([true, 0, 'yellow', undefined])
})

test('a verified line carries the command that shows it again; any other verdict drops it', () => {
  let s = apply(null, { action: 'init', kind: 'check', project: 'greet' }).next!
  s = apply(s, { action: 'add_requirements', quotes: ['prints a greeting'] }).next!
  expect(() => apply(s, { action: 'set_requirement', id: 'R01', status: 'broken', note: 'no', replay: { run: 'true' } })).toThrow(/replay goes with status done/)
  expect(replayFile(s)).toBeNull()
  s = apply(s, { action: 'set_requirement', id: 'R01', status: 'done', note: 'saw it', replay: { run: 'python3 greet.py Ada', expect: ['Hello'], exit: 0 } }).next!
  expect(s.requirements[0]!.replay).toEqual({ run: 'python3 greet.py Ada', expect: ['Hello'] })
  // A re-check that passes without a new command keeps the old one; a failure removes it.
  s = apply(s, { action: 'set_requirement', id: 'R01', status: 'done', note: 'still there' }).next!
  expect(s.requirements[0]!.replay?.run).toBe('python3 greet.py Ada')
  s = apply(s, { action: 'set_requirement', id: 'R01', status: 'broken', note: 'gone' }).next!
  expect(s.requirements[0]!.replay).toBeUndefined()
  // A command that did not show the line when run again is taken away with {}; the line stays verified.
  s = apply(s, { action: 'set_requirement', id: 'R01', status: 'done', note: 'saw it', replay: { run: 'python3 greet.py Ada' } }).next!
  s = apply(s, { action: 'set_requirement', id: 'R01', status: 'done', replay: {} }).next!
  expect([s.requirements[0]!.status, s.requirements[0]!.replay]).toEqual(['done', undefined])
})

test('the replay file lists the commands, the setup and the verified lines that have none', () => {
  const f = replayFile(checked())!
  expect(f.setup).toEqual(['pip install -r requirements.txt'])
  expect(f.steps).toEqual([{ id: 'R01', quote: 'prints "Hello, <name>!"', run: 'python3 greet.py Ada', expect: ['Hello, Ada!'] }])
  expect(f.notReplayable).toEqual([{ id: 'R03', quote: 'works in the browser | too' }])
  expect(runVerdict(checked()).counts.replayable).toBe(1)
  // The runner is plain text inside a TypeScript file: nothing in it may need a template string.
  expect(REPLAY_RUNNER_SOURCE).not.toMatch(/`|\$\{/)
  expect(REPLAY_RUNNER_SOURCE.startsWith('#!/usr/bin/env node\n')).toBe(true)
  // No string in it is broken over two lines (a newline written as \n in this file would do that).
  for (const line of REPLAY_RUNNER_SOURCE.split('\n')) if (!line.startsWith('//')) expect((line.match(/"/g) ?? []).length % 2).toBe(0)
})

test('evidence must sit in the run folder and be text; the page shows output and screenshots inline', () => {
  let s = apply(null, { action: 'init', kind: 'check', project: 'greet' }).next!
  s = apply(s, { action: 'add_requirements', quotes: ['prints a greeting'] }).next!
  expect(() => apply(s, { action: 'set_requirement', id: 'R01', status: 'done', evidence: ['/tmp/x.txt'] })).toThrow(/evidence lives under 7-acceptance\/evidence\//)
  expect(() => apply(s, { action: 'set_requirement', id: 'R01', status: 'done', evidence: ['7-acceptance/evidence/../../state.json'] })).toThrow(/evidence lives under/)
  expect(() => apply(s, { action: 'set_requirement', id: 'R01', status: 'done', evidence: ['7-acceptance/evidence/shot.png'] })).toThrow(/base64 text/)
  const html = reportPage(checked(), '', { '7-acceptance/evidence/hello.txt': '$ python3 greet.py Ada\nHello, <Ada>!', '7-acceptance/evidence/page.png.b64': 'iVBORw0KGgo=\n' })
  expect(html).toMatch(/<pre class="ev">\$ python3 greet\.py Ada\nHello, &lt;Ada&gt;!<\/pre>/)
  expect(html).toMatch(/<img class="ev" alt="page\.png\.b64" src="data:image\/png;base64,iVBORw0KGgo=">/)
  expect(html).toMatch(/again, without a model: <code>python3 greet\.py Ada<\/code>/)
  expect(html).toMatch(/<div class="verdict no">2\/4 verified, 1 partly, 1 not met, 1 to look at/)
  expect(html).toMatch(/<span class="pill broken">to look at<\/span>/)
  // Evidence the page could not read is named, not dropped.
  expect(reportPage(checked(), '')).toMatch(/<div class="why"><code>hello\.txt<\/code><\/div>/)
})

test('the pull request comment puts what is not met first and folds away what holds', () => {
  const md = commentMd(checked())
  const lines = md.split('\n')
  expect(lines[0]).toBe('<!-- briefproof -->')
  expect(lines[1]).toBe('### ✗ Briefproof: 2/4 verified, 1 partly, 1 not met, 1 to look at')
  const rows = lines.filter(l => l.startsWith('| ✗') || l.startsWith('| !') || l.startsWith('| ~'))
  expect(rows).toEqual([
    '| ✗ not met | --shout prints it in capitals | unrecognized arguments: --shout |',
    '| ! to look at | it is secure | a name with a backtick runs a command |',
  ])
  expect(md).toMatch(/<details><summary>2 lines hold, 1 of them shown again by a command<\/summary>/)
  expect(md).toContain('- **prints "Hello, &lt;name>!"**<br>python3 greet.py Ada printed Hello, Ada!')
  expect(md).toMatch(/- \*\*works in the browser \\\| too\*\*<br>opened index\.html/)
})

test('SARIF lists what is not met and what needs a look, each at its file', () => {
  const doc = JSON.parse(sarif(checked()))
  expect(doc.version).toBe('2.1.0')
  const results = doc.runs[0].results
  expect(results.map((r: { ruleId: string; level: string }) => [r.ruleId, r.level])).toEqual([['briefproof/not-met', 'error'], ['briefproof/to-look-at', 'warning']])
  expect(results[0].locations[0].physicalLocation.artifactLocation.uri).toBe('greet.py')
  expect(results[1].locations[0].physicalLocation.artifactLocation.uri).toBe('README.md')
})

test('a change run replays what its base verified, unless it restates the line', () => {
  let base = apply(null, { action: 'init', kind: 'check', project: 'greet' }).next!
  base = apply(base, { action: 'add_requirements', quotes: ['prints a greeting', 'prints it three times with --times 3'] }).next!
  base = apply(base, { action: 'set_requirement', id: 'R01', status: 'done', note: 'saw it', replay: { run: 'python3 greet.py Ada', expect: ['Hello'] } }).next!
  base = apply(base, { action: 'set_requirement', id: 'R02', status: 'done', note: 'saw it', replay: { run: 'python3 greet.py Ada --times 3', expect: ['Hello'] } }).next!
  base = apply(base, { action: 'replay_setup', setup: ['pip install -r requirements.txt'] }).next!
  let s = apply(null, { action: 'init', kind: 'check', project: 'greet' }).next!
  s = apply(s, { action: 'add_requirements', quotes: ['prints a greeting', '--shout prints it in capitals'] }).next!
  s = apply(s, { action: 'set_requirement', id: 'R01', status: 'done', note: 'saw it', replay: { run: 'python3 greet.py Bo', expect: ['Hello, Bo'] } }).next!
  s = apply(s, { action: 'set_requirement', id: 'R02', status: 'done', note: 'saw it', replay: { run: 'python3 greet.py Bo --shout', expect: ['HELLO'] } }).next!
  s = apply(s, { action: 'replay_setup', setup: ['pip install -r requirements.txt', 'make build'] }).next!
  const f = replayFile(s, [base])!
  expect(f.steps.map(x => [x.id, x.run])).toEqual([
    ['R02 (base)', 'python3 greet.py Ada --times 3'],
    ['R01', 'python3 greet.py Bo'],
    ['R02', 'python3 greet.py Bo --shout'],
  ])
  expect(f.setup).toEqual(['pip install -r requirements.txt', 'make build'])
})

test('the verdict and the comment say what the run used, when anything was counted', () => {
  const s = checked()
  expect(runVerdict(s).cost).toBeUndefined()
  expect(commentMd(s)).not.toMatch(/tokens/)
  s.usage = { accept: { requests: 18, input: 36, output: 13_040, cacheRead: 1_494_460, cacheWrite: 0, models: ['claude-opus-5-5'] } }
  s.timeline = { done: { startedAt: s.startedAt + 150_000, endedAt: s.startedAt + 152_000 } }
  expect(runVerdict(s).cost).toEqual({ tokens: 1_507_536, requests: 18, minutes: 3 })
  expect(commentMd(s)).toMatch(/<sub>1\.51M tokens in 18 requests, 3 min\.<\/sub>/)
})

test('a run with nothing in scope has proved nothing: the verdict is not ok and not green', () => {
  let s = apply(null, { action: 'init', kind: 'check', project: 'greet' }).next!
  s = apply(s, { action: 'add_requirements', quotes: ['it is fast'] }).next!
  s = apply(s, { action: 'set_requirement', id: 'R01', status: 'deferred', reason: 'later' }).next!
  const v = runVerdict(s)
  expect([v.ok, v.counts.requirements, v.badge.color, v.badge.message]).toEqual([false, 0, 'lightgrey', '0/0 verified'])
})

test('a change run keeps its base setup in order', () => {
  const run = (setup: string[], quote: string) => {
    let s = apply(null, { action: 'init', kind: 'check', project: 'app' }).next!
    s = apply(s, { action: 'add_requirements', quotes: [quote] }).next!
    s = apply(s, { action: 'set_requirement', id: 'R01', status: 'done', note: 'saw it', replay: { run: 'npm test', exit: '0' } }).next!
    return apply(s, { action: 'replay_setup', setup }).next!
  }
  const oldest = run(['npm ci', 'npm run build'], 'it builds')
  const middle = run(['npm ci', 'npm run build', 'npm run seed'], 'it seeds')
  const now = run(['npm ci', 'npm run migrate'], 'it migrates')
  // baseChain gives the nearest base first.
  expect(replayFile(now, [middle, oldest])!.setup).toEqual(['npm ci', 'npm run build', 'npm run seed', 'npm run migrate'])
  // An exit code given as text is still a number; 0 is the default and is not stored.
  expect(now.requirements[0]!.replay).toEqual({ run: 'npm test' })
  let s = apply(now, { action: 'set_requirement', id: 'R01', status: 'done', replay: { run: 'npm run lint', exit: '2' } }).next!
  expect(s.requirements[0]!.replay).toEqual({ run: 'npm run lint', exit: 2 })
})

test('the comment cannot ping anyone, show a remote image or outgrow a comment', () => {
  let s = apply(null, { action: 'init', kind: 'check', project: '@acme/app' }).next!
  s = apply(s, { action: 'add_requirements', quotes: ['mail @octocat when ![x](https://e.example/p.png) loads', ...Array.from({ length: 400 }, (_, i) => `line ${i} ${'word '.repeat(40)}`)] }).next!
  s = apply(s, { action: 'set_requirement', id: 'R01', status: 'broken', note: 'see [here](https://e.example)' }).next!
  for (let i = 2; i <= 401; i++) s = apply(s, { action: 'set_requirement', id: `R${String(i).padStart(2, '0')}`, status: 'done', note: 'saw it' }).next!
  const md = commentMd(s)
  expect(md).not.toMatch(/@octocat|!\[x\]\(|\[here\]\(/)
  expect(md).toContain('mail @\u200boctocat when !\\[x]\u200b(https:\u200b//e.example/p.png) loads')
  // A bare address turns into a link by itself, and a scoped package name is a mention.
  expect(md).not.toMatch(/https:\/\/|@acme/)
  expect(md.length).toBeLessThan(65_536)
  expect(md).toMatch(/400 lines hold; the list is in the report page\./)
})

test('a run where every line is only partly verified has proved nothing: not ok, and grey', () => {
  let s = apply(null, { action: 'init', kind: 'check', project: 'tips' }).next!
  s = apply(s, { action: 'add_requirements', quotes: ['a one-page calculator', 'works offline'] }).next!
  s = apply(s, { action: 'set_requirement', id: 'R01', status: 'partial', note: 'no browser here' }).next!
  s = apply(s, { action: 'set_requirement', id: 'R02', status: 'partial', note: 'no browser here' }).next!
  let v = runVerdict(s)
  expect([v.ok, v.badge.color, v.badge.message]).toEqual([false, 'lightgrey', '0/2 verified, 2 partly'])
  // One line seen to hold is enough for the usual rule: partly verified lines do not stop a script.
  s = apply(s, { action: 'set_requirement', id: 'R01', status: 'done', note: 'saw it' }).next!
  v = runVerdict(s)
  expect([v.ok, v.badge.color]).toEqual([true, 'yellow'])
})
