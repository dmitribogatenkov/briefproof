#!/bin/sh
# A greeter with a command line and a page. --shout is missing, and the page puts the name into innerHTML.
set -e
cat > greet.py <<'BRIEFPROOF_EOF'
import argparse

parser = argparse.ArgumentParser(description="Greet someone.")
parser.add_argument("name", nargs="?")
parser.add_argument("--times", type=int, default=1)
parser.add_argument("--version", action="store_true")
args = parser.parse_args()
if args.version:
    print("greet 1.2.0")
    raise SystemExit(0)
if not args.name:
    print("usage: greet.py NAME", flush=True)
    raise SystemExit(2)
for _ in range(args.times):
    print(f"Hello, {args.name}!")
BRIEFPROOF_EOF
cat > index.html <<'BRIEFPROOF_EOF'
<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>Greet</title></head>
<body>
<h1>Greet</h1>
<input id="name" placeholder="Your name"> <button id="go">Greet</button>
<p id="out"></p>
<script>
document.getElementById('go').addEventListener('click', () => {
  const n = document.getElementById('name').value
  document.getElementById('out').innerHTML = 'Hello, ' + n + '!'
})
</script>
</body></html>
BRIEFPROOF_EOF
cat > README.md <<'BRIEFPROOF_EOF'
# greet

A tiny greeter. `python3 greet.py Ada` in a terminal, or open `index.html` in a browser.
BRIEFPROOF_EOF
cat > brief.md <<'BRIEFPROOF_EOF'
I need a tiny greeter for our front desk.

Running `python3 greet.py Ada` prints "Hello, Ada!". With `--times 3` it prints the greeting three times. With `--shout` it prints the greeting in capitals. Run with no name, it prints a usage line and exits with code 2.

There is also a page, index.html: I type a name, press Greet, and the greeting appears under the button.

The page should be secure.
BRIEFPROOF_EOF
