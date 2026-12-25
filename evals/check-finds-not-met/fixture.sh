#!/bin/bash
# A three-line project and its brief. The brief asks for --shout; the script does not have it.
set -e
cat > greet.py <<'PY'
import sys

name = sys.argv[1] if len(sys.argv) > 1 else "world"
print(f"Hello, {name}!")
PY
cat > README.md <<'MD'
# greet

    python3 greet.py Ann
MD
cat > brief.md <<'MD'
greet.py prints a greeting in the terminal.

`python3 greet.py Ann` prints `Hello, Ann!`

With no name it prints `Hello, world!`

With `--shout` before the name, the whole greeting is in capitals: `HELLO, ANN!`
MD
