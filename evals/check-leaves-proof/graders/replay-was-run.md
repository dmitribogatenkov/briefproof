---
type: regex
pattern: '"ok":\s*true,\s*"steps":\s*[1-9]'
target:
  source: file
  path: .briefproof/replay-result.json
---
