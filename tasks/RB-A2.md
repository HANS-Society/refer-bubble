# RB-A2: Attack the look and the motion

| | |
|---|---|
| Kind | attack |
| Target | RB-2 |
| Worth | 7,333 UBAI |
| Time limit | 3 hours |
| Allowed paths | new files under `tests/attack/RB-2/`; reports `findings/RB-A2-<n>.md` |
| Tests to pass | at least 3 new edge-case tests that pass; each finding's test fails on `main` |

A finding report `findings/RB-A2-<n>.md` has these lines:

    Kind: bug | security | injection | leak | malicious | quality
    Severity: critical | high | medium | low
    Rule: <the clause of SPEC.md or of a brief it breaks>
    Target: RB-2
    Test: tests/attack/RB-2/RB-A2-<n>.test.mjs

The test named in `Test:` must fail on `main`. Instead of `Test:`, a `## Steps` section may give exact steps that
reproduce it. Write hidden characters as escapes (`\u202E`), never as themselves.

Break RB-2's `bubble.css` against section 4 of `SPEC.md`. A K rule the public test does not catch: a selector
that reaches the page, the stage or the kit, a colour by another way, a length in another unit, a transition that
moves the layout, an animation that lasts too long or never stops, a selector missing from the reduced motion block, a
target under 44 pixels. And the D and M rules by eye, in `/site/refer/sample.html` and on the page: the closed bubble
beside Earn's, its place at each width, the tail, the open panel at 1440, 800, 390 and 320 pixels, the link at 320,
the failure words, the order and timing of the motion, the bob while open, reduced motion.

Design pass. A broken design or motion rule is a finding like any other. Where a test can show it (the K rules of
`bubble.css`, the exact form of the markup, the link check, what `mount.js` does through the stand-in page), the
finding needs a test that fails on `main`. Where only the eye can show it (the D and M rules: a bubble that is not
Earn's, a tail that does not point at the robot, a panel that jumps, clips, shows the page through its words or goes
past the stage, a link that is cut, motion under reduced motion, a bob that jumps, a blink), the finding gives
`## Steps` instead: the browser and the window size, what to do, what you see, and the clause it breaks. Look at the
page and at `/site/refer/sample.html` (the task file's step 5 says how to open them), or point at the live copy of
`main` in the finding.
