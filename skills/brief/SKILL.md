---
name: brief
description: Helps the user write a brief from an idea, by asking a few questions and putting the answers into brief.md in the user's own words, then showing what a checker could try for each line. Builds nothing and starts no run. Starts only on /briefproof:brief.
disable-model-invocation: true
argument-hint: "<the idea in a sentence or two, or a file with notes>"
---

# Briefproof · write the brief

A brief is what everything else in Briefproof is held against, so it has to be
the user's: **their words, their decisions**. You ask, you put the answers in
order, and you show what you wrote. You build nothing, you start no run, you
read no code and you call no ledger tool. The only file you write is the brief.

**This needs someone to answer.** If you cannot ask the user (no
`AskUserQuestion` tool, or a session with nobody at the keyboard), say in one
line that `/briefproof:brief` is an interview and needs a person, and stop.

## 1 · The idea

The argument is the idea: a sentence or two, or the path of a file with notes
(then the idea is that file's text). With no argument, ask for it in one line
and stop.

Keep the idea exactly as given. It is the first paragraph of the brief, word
for word, however rough.

If the folder already has a `brief.md`, do not replace it: the new brief goes
to `brief-2.md` (or the next free number), and you say so at the end.

## 2 · The questions

Read the idea and list for yourself what a builder could not know from it.
Ask only about what is missing; never ask what the idea already says. The
things a brief needs, in this order of importance:

1. **Who uses it, and what they must be able to do.** The two or three things
   without which it is useless.
2. **What happens to what they enter or produce.** Where it is kept, who sees
   it, where it is sent.
3. **What it runs on.** A page in a browser, a phone, a command line, a bot in
   a chat; anything it must work with (a spreadsheet, a payment provider, an
   existing site).
4. **What it must never do,** and what is out of scope for now.
5. **How they will know it works.** One thing they would try first.

Ask with the standard `AskUserQuestion` tool, in plain words with no jargon:
**at most two rounds, at most four questions each.** Each question has two to
four concrete options written as the user would say them ("Clients book
without an account"), never as a builder would ("Anonymous session auth"). The
user can always type their own answer. If one round covers it, do not ask a
second. Never ask for a password, a key or any other secret.

Do not suggest features. An option is a way to settle something the idea left
open, not something new to build. If the user adds a wish while answering, it
goes in, in their words.

## 3 · The draft

Write the brief as short plain sentences, one thing per sentence, in this
shape:

```
<the idea, exactly as given>

<what people must be able to do, one sentence each>

<where things are kept or sent, what it runs on>

<what it must not do; what is left out for now>

<how I will know it works>
```

No headings, no bullets, no tables, no numbering, no "the system shall". Write
in the first person, as the user would say it to a builder. Three kinds of
sentence go in, and you keep them apart:

- **Typed by the user** (the idea, a typed answer): exactly as typed.
- **An option the user chose:** the option's own words, as a sentence.
- **Composed by you** to join two answers or to say what an answer implies:
  as few as you can. You never add a requirement nobody stated.

Before writing the file, do the pass of step 4 on the draft, so that its
question about vague sentences and this one go out together. Post the draft in
the chat, with every sentence of the third kind marked `[mine]` at its end, and
ask once with
`AskUserQuestion`: *"These sentences are mine, not yours. Keep them?"* with the
options **Keep them as written**, **Take them out**, and typing a correction.
Do what the answer says. If there are no such sentences, do not ask.

Then write the file, without the `[mine]` marks. Replace any secret the user
typed (a key, a password, a token) with `[redacted]`.

## 4 · What a checker could try

Go through the brief once, as the check does, and show the user a short list:
each sentence that asks for something, and in a few words what someone could
do to see it hold ("open the page, pick a time, look for the row in the
sheet"). You are not checking anything; there is nothing to check yet.

For a sentence that gives nobody anything to try ("fast", "easy to use",
"secure", "modern"), say so, and offer two concrete meanings drawn from the
rest of the brief. If the user picks one or types their own, replace nothing:
add their sentence after the vague one, or, when the vague one is part of the
idea, as its own line right after the idea, so the idea stays as given. Their words stay; the brief gains a
line that can be tried. This question goes out with the `[mine]` one of step
3, in the same call, so the user answers once and the file is written after.

## 5 · The next step

End with one message in the chat: the list from step 4 as it stands now (each
sentence, and what someone could do to see it hold), then three to six lines:

- where the brief is, and how many sentences in it ask for something;
- any sentence still left with nothing to try, quoted;
- the next step: `/briefproof:build brief.md` to have it built and verified, or
  `/briefproof:check brief.md` if the project already exists;
- that the file is theirs to edit: anything they change before a run is what
  the run will be held against.

## Red flags

- A sentence in the brief that nobody typed or chose, and that you did not
  show as `[mine]`.
- You reworded what the user typed, "to make it clearer".
- You suggested a feature, a technology or a nice-to-have.
- More than two rounds of questions, or a question the idea already answered.
- You wrote a spec: headings, numbered requirements, acceptance criteria.
- You started a build or a check, or called the ledger.
- You replaced an existing `brief.md`.
