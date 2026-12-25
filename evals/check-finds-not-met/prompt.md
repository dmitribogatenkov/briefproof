---
max_turns: 120
timeout_seconds: 1800
runs: 1
allowed_tools: [Read, Glob, Grep, Write, Edit, Bash, Agent, Skill, mcp__briefproof__state]
tags: [check]
---

/briefproof:check auto brief.md
