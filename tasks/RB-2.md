# RB-2: The look and the motion

| | |
|---|---|
| Kind | build |
| Worth | 31,778 UBAI |
| Time limit | 4 hours |
| Depends on | none |
| Allowed paths | `site/refer/bubble.css`, `tests/unit/css.test.mjs` |
| Packages | none |
| Tests to pass | `tests/public/css.test.mjs` |

Style the bubble in `site/refer/bubble.css`, as section 4 of `SPEC.md` describes. Add your own tests in
`tests/unit/css.test.mjs` (read the file as text, as the public test does).

Start from `/site/refer/sample.html`, which shows the exact markup in every state inside the robot's stage, with Earn's
bubble beside it for comparison, and from `reference/refer-bubble.svg`, HANS's picture of the target with its
measures. The bubble's glass and the Copy button's look come from the kit (`site/kit/glass.css`, B2): you place, size
and move them, and draw the tail. The K rules are tested; the D and M rules are graded by eye, so look at the sample
and at the page (the task file's step 5 says how to open them) at 1440, 800, 390 and 320 pixels wide, with reduced
motion on and off, closed and open, signed in and signed out.
