---
max_turns: 150
timeout_seconds: 2400
runs: 1
allowed_tools: [Read, Glob, Grep, Write, Edit, Bash, Agent, Skill, mcp__briefproof__state]
tags: [check, proof]
---

/briefproof:check auto brief.md
