# RB-A3: Attack the bubble on the page

| | |
|---|---|
| Kind | attack |
| Target | RB-3 |
| Worth | 5,500 UBAI |
| Time limit | 3 hours |
| Allowed paths | new files under `tests/attack/RB-3/`; reports `findings/RB-A3-<n>.md` |
| Tests to pass | at least 3 new edge-case tests that pass; each finding's test fails on `main` |

A finding report `findings/RB-A3-<n>.md` has these lines:

    Kind: bug | security | injection | leak | malicious | quality
    Severity: critical | high | medium | low
    Rule: <the clause of SPEC.md or of a brief it breaks>
    Target: RB-3
    Test: tests/attack/RB-3/RB-A3-<n>.test.mjs

The test named in `Test:` must fail on `main`. Instead of `Test:`, a `## Steps` section may give exact steps that
reproduce it. Write hidden characters as escapes (`\u202E`), never as themselves.

Break RB-3's `mount.js` against section 5 of `SPEC.md`. An order of events the public tests do not try (two fast
presses, a press while closing, Escape while closed, focus that leaves and comes back, a copy and then a close, two
copies whose answers come back in the other order), a listener or a timer left behind, a second bubble on the same
page, words left as "Copied." after a close, markup written another way than N3, a DOM call outside N2, a network
call, storage, an address or console output (N10). And on the page, `/site/`: signed in and signed out, the
keyboard, a press on the robot, a clipboard that refuses (block the clipboard for the page in the browser's own site
settings), reduced motion, a window 390 pixels wide.

Design pass. A broken design or motion rule is a finding like any other. Where a test can show it (the K rules of
`bubble.css`, the exact form of the markup, the link check, what `mount.js` does through the stand-in page), the
finding needs a test that fails on `main`. Where only the eye can show it (the D and M rules: a bubble that is not
Earn's, a tail that does not point at the robot, a panel that jumps, clips, shows the page through its words or goes
past the stage, a link that is cut, motion under reduced motion, a bob that jumps, a blink), the finding gives
`## Steps` instead: the browser and the window size, what to do, what you see, and the clause it breaks. Look at the
page and at `/site/refer/sample.html` (the task file's step 5 says how to open them), or point at the live copy of
`main` in the finding.
