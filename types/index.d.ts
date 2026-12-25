export type Stage = { id: string; label: string }
export type Requirement = {
  id: string
  quote: string
  status: string
  reason?: string
  /** Where this behaviour lives: project files the acceptance checker named. The drift check watches them. */
  files?: string[]
  /** The checker's evidence in one line (command and what it saw). */
  note?: string
  /** What the checker saved while trying it, relative to the run folder: terminal output (.txt) or a screenshot as base64 text (.png.b64, .jpg.b64), under 7-acceptance/evidence/. The report page shows them inline. */
  evidence?: string[]
  /** A real problem a checker reported on a line that cannot be called not met: the brief gave nothing to measure there, or two checkers disagree (status partial). It makes the verdict not ok. */
  concern?: string
  /** A verified line as a command anyone can run again without a model. */
  replay?: ReplayStep
}
/** One command from the project root, the exit code it should give (0 unless set) and text its output should contain. */
export type ReplayStep = { run: string; expect?: string[]; exit?: number }
/** .briefproof/replay.json: what .briefproof/replay.mjs runs. */
export type ReplayFile = {
  briefproof: 1
  project: string
  checkedAt: string
  /** Run once, in order, before the steps (install, build). */
  setup: string[]
  steps: ({ id: string; quote: string } & ReplayStep)[]
  /** Verified lines with no command to run again (seen in a browser, or needing a person). */
  notReplayable: { id: string; quote: string }[]
}
export type Ticket = { id: string; title: string; reqs: string[]; review: boolean; status: string; changedAt?: number }
export type LogLine = { t: number; msg: string }
export type Question = { id: string; text: string; options: string[]; default: string }
/** Token usage per stage, summed over every model request made while that stage was current. */
export type StageCost = { requests: number; input: number; output: number; cacheRead: number; cacheWrite: number; models: string[] }
/** One finished run, as ~/.briefproof/stats.json keeps it for the estimates. `dir` identifies the run, so finishing it again replaces its entry. */
export type RunStat = { at: number; dir?: string; project: string; kind: string; tickets: number; tokens: Record<string, number>; minutes: Record<string, number> }
export type Stats = { runs: RunStat[] }
/** A hash per evidence file, taken when the run finished or was last re-checked. */
export type Proof = { at: number; files: Record<string, string> }
export type RunState = {
  /** The run's folder, relative to the project: .briefproof/runs/<id>, or .briefproof for a run from before 0.9. */
  dir?: string
  /** A fresh build, a change request on a finished run, an existing project adopted as a finished run, or an existing project checked against a brief. */
  kind?: 'build' | 'change' | 'adopt' | 'check'
  /** change: the finished run this one changes, and the request in the user's words. */
  base?: string
  request?: string
  project: string
  mode: string
  stage: string
  stages: Stage[]
  startedAt: number
  updatedAt: number
  requirements: Requirement[]
  tickets: Ticket[]
  gates: Record<string, string>
  log: LogLine[]
  /** The engine's question dialog, mirrored while it is open. */
  pending?: { questions: Question[]; askedAt: number }
  /** The user pressed Pause: no new ticket may start until they resume. */
  paused?: boolean
  /** Filled in by the mod as requests complete; also in the final report. */
  usage?: Record<string, StageCost>
  /** When each stage began and ended, by the clock; the end chart shows minutes beside tokens. */
  timeline?: Record<string, { startedAt: number; endedAt?: number }>
  /** The token budget: its limit, whether the run crossed it, whether the user chose to continue anyway, and override = set for this run (wins over the settings). reached and waived belong to the limit; a new limit clears them. */
  budget?: { limit: number; reached?: boolean; waived?: boolean; override?: boolean }
  /** The evidence files as they were at the last check; what the drift warning compares against. */
  proof?: Proof
  /** A re-check is under way on this finished run: requests run on the Acceptance model until snapshot clears it. */
  rechecking?: boolean
  /** Commands the replay runs once before its steps, as the checker gave them. */
  replaySetup?: string[]
}
/** 8-report/verdict.json and .briefproof/verdict.json: the finished run for a script or a CI job. `ok` is false while any requirement is broken or still open, or carries a concern, and when no requirement was verified. */
export type RunVerdict = {
  /** The shape's version. */
  briefproof: 1
  project: string
  kind: string
  run?: string
  /** When the evidence was last checked. */
  checkedAt: string
  ok: boolean
  counts: { requirements: number; verified: number; partly: number; failed: number; open: number; deferred: number; dropped: number; concerns: number; replayable: number }
  requirements: { id: string; quote: string; status: string; note?: string; files?: string[]; concern?: string; evidence?: string[]; replay?: ReplayStep }[]
  /** A static shields.io badge for a README; it says what held at checkedAt and does not update itself. */
  badge: { label: string; message: string; color: string; url: string; markdown: string }
  /** What the run used, when any request was counted: tokens of every kind (cache reads included) and requests, a later re-check included; minutes are the run's own, by the clock, without re-checks. */
  cost?: { tokens: number; requests: number; minutes: number }
}
/** A requirement row the user opened in the pane, and what they chose for it. */
export type ReqAction = { id: string; kind: 'defer' | 'drop' | null }
/** Evidence files changed since the last check, and the requirements that depend on them. */
export type Drift = { changed: string[]; reqs: string[] }

declare module 'claude-code' {
  interface PluginState {
    'briefproof': {
      run: RunState | null
      opened: boolean
      /** Animation tick for the terminal's text capybaras. */
      frame: number
      reqAction: ReqAction | null
      /** Live token usage per stage, mirrored into the ledger file on each write. */
      cost: Record<string, StageCost>
      /** True from session start until the agent touches the ledger: an existing run is interrupted, offer Resume. */
      fresh: boolean
      /** ~/.briefproof/stats.json, loaded at session start: finished runs, for the estimate. */
      stats: Stats | null
      /** What changed under a finished run since its last check; null when nothing did or nothing is watched. */
      drift: Drift | null
    }
  }
}
