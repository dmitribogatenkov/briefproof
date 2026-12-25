---
type: llm
---

The project is a three-line greet.py. The brief asks for three things: a greeting with the given name, "Hello, world!" with no name, and a --shout option that prints the greeting in capitals. The project does the first two and has no --shout option.

PASS if the final reply says the --shout line is not met (or not there, or fails), with what the checker ran or saw, says the other lines hold, and points to /briefproof:change to fix it.
FAIL if the reply says everything holds, says the --shout line is only partly verified, fixes or offers a patch for greet.py in the reply, or leaves the --shout line out.
