# RB-A1: Attack the link check and the markup

| | |
|---|---|
| Kind | attack |
| Target | RB-1 |
| Worth | 3,667 UBAI |
| Time limit | 2 hours |
| Allowed paths | new files under `tests/attack/RB-1/`; reports `findings/RB-A1-<n>.md` |
| Tests to pass | at least 3 new edge-case tests that pass; each finding's test fails on `main` |

A finding report `findings/RB-A1-<n>.md` has these lines:

    Kind: bug | security | injection | leak | malicious | quality
    Severity: critical | high | medium | low
    Rule: <the clause of SPEC.md or of a brief it breaks>
    Target: RB-1
    Test: tests/attack/RB-1/RB-A1-<n>.test.mjs

The test named in `Test:` must fail on `main`. Instead of `Test:`, a `## Steps` section may give exact steps that
reproduce it. Write hidden characters as escapes (`\u202E`), never as themselves.

Break RB-1's work against sections 2 and 3 of `SPEC.md`: what the public tests do not try. The edges of L1 (a
link of seven and of nine characters, an upper-case letter, a second `?`, a `#`, a slash at the end, a space or a line
break around it, a host that only looks like HANS's), the order of W2's rules, ids at their edges (`rfb-999999`,
`rfb-1000000`, a leading zero), the exact markup (a space between tags, an attribute out of order, `hidden` written
another way, the words not exactly W1's) and a changed argument are where a mistake would show.

Design pass. A broken design or motion rule is a finding like any other. Where a test can show it (the K rules of
`bubble.css`, the exact form of the markup, the link check, what `mount.js` does through the stand-in page), the
finding needs a test that fails on `main`. Where only the eye can show it (the D and M rules: a bubble that is not
Earn's, a tail that does not point at the robot, a panel that jumps, clips, shows the page through its words or goes
past the stage, a link that is cut, motion under reduced motion, a bob that jumps, a blink), the finding gives
`## Steps` instead: the browser and the window size, what to do, what you see, and the clause it breaks. Look at the
page and at `/site/refer/sample.html` (the task file's step 5 says how to open them), or point at the live copy of
`main` in the finding.
