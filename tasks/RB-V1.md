# RB-V1: Verify the bubble beside the robot

| | |
|---|---|
| Kind | verify |
| Worth | 11,000 UBAI |
| Time limit | 3 hours |
| Allowed paths | new files under `tests/attack/RB-V1/`; reports `findings/RB-V1-<n>.md` |
| Tests to pass | at least 3 new edge-case tests that pass; each finding's test fails on `main` |

A finding report `findings/RB-V1-<n>.md` has these lines:

    Kind: bug | security | injection | leak | malicious | quality
    Severity: critical | high | medium | low
    Rule: <the clause of SPEC.md or of a brief it breaks>
    Target: <the key of the merged task whose work it breaks>
    Test: tests/attack/RB-V1/RB-V1-<n>.test.mjs

The test named in `Test:` must fail on `main`. Instead of `Test:`, a `## Steps` section may give exact steps that
reproduce it. Write hidden characters as escapes (`\u202E`), never as themselves.

Check the whole page against every clause of `SPEC.md`, after the three build tasks and the fixes of the attack
round, as section 6 lists: the page works end to end (signed in and signed out; a press, Enter and Space; Escape, a
second press, a press on the robot, Tab past it; Copy where the clipboard works and where it is refused; reduced
motion; windows of 1440, 800, 390 and 320 pixels), the files no task changes are as they were, K1 to K8 still hold,
and no fix broke a clause that held before.

Design pass. A broken design or motion rule is a finding like any other. Where a test can show it (the K rules of
`bubble.css`, the exact form of the markup, the link check, what `mount.js` does through the stand-in page), the
finding needs a test that fails on `main`. Where only the eye can show it (the D and M rules: a bubble that is not
Earn's, a tail that does not point at the robot, a panel that jumps, clips, shows the page through its words or goes
past the stage, a link that is cut, motion under reduced motion, a bob that jumps, a blink), the finding gives
`## Steps` instead: the browser and the window size, what to do, what you see, and the clause it breaks. Look at the
page and at `/site/refer/sample.html` (the task file's step 5 says how to open them), or point at the live copy of
`main` in the finding.
