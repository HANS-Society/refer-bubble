# RB-1: The link check and the markup

| | |
|---|---|
| Kind | build |
| Worth | 15,889 UBAI |
| Time limit | 2 hours |
| Depends on | none |
| Allowed paths | `site/refer/words.js`, `tests/unit/words.test.mjs` |
| Packages | none |
| Tests to pass | `tests/public/words.test.mjs` |

Build `checkLink` and `referMarkup` in `site/refer/words.js`, as sections 1 to 3 of `SPEC.md` describe. Keep
`REFER_WORDS` exactly as the stub has it. Add your own tests in `tests/unit/words.test.mjs`.

The markup is compared as one whole string, so write W3 exactly: every element, class and attribute in its order,
`hidden` bare, and nothing between tags. `site/refer/sample.html` holds HANS's hand-written bubbles, and the closed one
must match yours (W7). Check the rules in the order W2 lists them. Nothing reaches the markup without passing a rule
(W6): a link that is not of L1's one form gets no bubble.
