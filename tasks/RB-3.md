# RB-3: Put it beside the robot

| | |
|---|---|
| Kind | build |
| Worth | 23,833 UBAI |
| Time limit | 3 hours |
| Depends on | RB-1, RB-2 |
| Allowed paths | `site/refer/mount.js`, `tests/unit/mount.test.mjs` |
| Packages | none |
| Tests to pass | `tests/public/mount.test.mjs` |

Build `mountReferBubble` in `site/refer/mount.js`, as section 5 of `SPEC.md` describes, from the two merged pieces:
`referMarkup` and `REFER_WORDS` (RB-1) and the look of `bubble.css` (RB-2). Keep the two numbers of the stub. Add your
own tests in `tests/unit/mount.test.mjs`, driven through the stand-in page `tests/public/fake-dom.mjs` (`makeStage`),
which has exactly the DOM of N2, a clock you move and a clipboard that works, refuses, throws, is missing or
holds its answer until the test gives it.

Every close and every copy has its edges: a press while closing, Escape while closed, an answer from the clipboard
that comes after a second press or after the bubble closed, `destroy()` while a timer runs. Then see it on the page,
`/site/` (the task file's step 5 says how to open it): signed in and signed out, a press, Enter and Space, Escape, a
press on the robot, Tab past it, Copy, reduced motion, and a window 390 pixels wide.
