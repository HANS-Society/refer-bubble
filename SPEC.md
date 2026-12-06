# Refer friends

On Earn, the HANS robot has a small chat bubble at his side: "Invite friends, earn 10%". The Factory page has the same
robot, with nothing beside him. This competition gives the Factory's robot that bubble, just like Earn's, and lets it
open in place: a press grows it into a bigger bubble with one line about the referral bonus, the member's own link and
one Copy button. A visitor who is not signed in gets the same line and the page's own Log in. Closed, the bubble bobs
beside the robot with a tail that points at him. It must feel alive and light, never in the way.

Three pieces, one task each:

- RB-1, `site/refer/words.js`: the link check and the bubble's markup (sections 2 and 3);
- RB-2, `site/refer/bubble.css`: the look and the motion (section 4);
- RB-3, `site/refer/mount.js`: the bubble on a page, from the two others (section 5).

RB-1 and RB-2 are built at the same time. RB-3 opens when both are merged. HANS wires the result into the Factory page
afterwards: the member's real link and the page's real Log in.

You work in `site/`, the Factory page's hero with the robot. Look at the page (the task file's step 5 says how to open
it) at `/site/`. Until `mount.js` is built the page says so; `/site/refer/sample.html` shows the bubble's markup in each
state, written out by hand, so the look can be built first. After each merge, a live copy of `main` is at
https://hans-society.github.io/refer-bubble/site/ for people, and for the address in a finding.

## 1. The page and the common rules

B1. The files, and who changes them:

| File | What it is | Changed by |
|---|---|---|
| `site/index.html`, `site/demo.js`, `site/kit/page.css` | the page (B4) | nobody |
| `site/kit/tokens.css` | the kit's tokens (K3) | nobody |
| `site/kit/glass.css` | the kit's glass and buttons (B2) | nobody |
| `site/kit/stage.css` | the Factory's hero, the robot's stage and Earn's bubble (B3) | nobody |
| `site/refer/sample.html` | the bubble written out by hand (W7) | nobody |
| `site/art/hans-mark.svg` | the HANS mark | nobody |
| `reference/refer-bubble.svg` | HANS's picture of the bubble, with its measures | nobody |
| `tests/public/` | the public tests and the stand-in page `fake-dom.mjs` (N2) | nobody |
| `site/refer/words.js` | the link check and the markup | RB-1 |
| `site/refer/bubble.css` | the look and the motion | RB-2 |
| `site/refer/mount.js` | the bubble on a page | RB-3 |

Each build task also adds its own tests in `tests/unit/` (its brief names the file). The files in `site/refer/` start as
stubs: keep their exports as they are.

B2. The real parts. `site/kit/glass.css` is the HANS kit's liquid glass and its buttons, copied from the app as they are
today. The bubble's markup carries the kit's classes (W3): `hv-glass solid` on the bubble and on its panel, exactly as
Earn's bubble has them, and `hv-btn hv-btn-primary` on the Copy button, as the page's own Log in has them. So the glass,
its rim of light and the button's look come from the kit; `bubble.css` places, sizes and moves them, and adds the tail.
The design reference is https://docs.joinhans.io/brandkit/components

B3. The robot. `site/kit/stage.css` is the Factory page's hero and the robot's stage, `.stage`, as the app has them: the
stage is the right half of the hero on a wide window, and a box under the words below 981 pixels. The page shows the
robot as his poster, the still the app shows until his 3D model is ready: it loads from
https://app.joinhans.io/assets/brand/v2/pearl/pearl-poster.webp. On HANS's page the robot moves in the same box. The
bubble depends on the stage's box only, never on what the robot shows. `stage.css` also holds Earn's own bubble, `.say`,
which `sample.html` shows beside yours for comparison: yours must look like it when closed (D2).

B4. `site/demo.js` builds the page. When `mount.js` is built, it calls `mountReferBubble` with `root` the stage, and two
buttons on the page's own bar switch between the two people a page can have: `@ada`, signed in, with the link
`https://app.joinhans.io/join?ref=ada0demo`, and a visitor who is not signed in, with the page's own Log in (an
`<a class="hv-btn hv-btn-primary">Log in</a>` that writes `Log in opens here` in the status line). `@ada` and her link
are invented, the hero's numbers and the live strip under it are left empty, and the hero's agent line is a stand-in:
its words only say what the real line is, and its "Copy for your agent" button does nothing. The page says so. Until
`mount.js` is built, the status line says so and links to `refer/sample.html`.

B5. Fonts. The page loads the kit's two fonts from https://app.joinhans.io, Unbounded for display and Space Grotesk for
text: `kit/page.css` holds their `@font-face` rules, so `index.html` and `refer/sample.html` both have them. Offline,
the page falls back to the computer's own fonts. The D rules are judged with the real fonts. `bubble.css` loads nothing.

B6. A line of code is at most 120 characters long (the gate checks every line of every file a task changes).

B7. The common rules of `words.js` and of the checks in `mount.js`:

- a. Each function checks its rules in the order this spec lists them, and when more than one is broken, the first
  decides what is thrown.
- b. A wrong type throws a `TypeError`; a refused value throws a `RangeError`. The message is not part of this spec.
- c. `words.js` is pure: the same arguments give the same answer, and the arguments are left as they were.
- d. A record is an object that is not `null` and not an array. Keys the spec does not name are ignored.

## 2. The link: `checkLink` in `site/refer/words.js` (RB-1)

L1. A member's referral link has one form: `https://app.joinhans.io/join?ref=` followed by exactly eight characters,
each a lower-case letter `a` to `z` or a digit `0` to `9`. As a pattern:
`/^https:\/\/app\.joinhans\.io\/join\?ref=[a-z0-9]{8}$/`. Nothing before it, nothing after it: no space, no slash, no
second `?` or `&`, no `#`.

L2. `checkLink(link)`: `link` is a string, or `TypeError`; it has L1's form, or `RangeError`. It returns the link, the
same string.

L3. Only a link that passed L2 is ever shown. A link that fails gets no bubble: `referMarkup` and `mountReferBubble`
throw, as `checkLink` does.

## 3. The words and the markup: `site/refer/words.js` (RB-1)

W1. The words. `REFER_WORDS` is supplied in the stub and stays exactly as it is. They are the only words the bubble
shows, and each comes from the site: Earn's bubble, Earn's referral line and its button, and the Factory page's own
words for a copy that worked and one the browser refused.

| key | words |
|---|---|
| `say` | `Invite friends, earn` |
| `rate` | `10%` |
| `line` | `Every UBAI bounty they claim earns you a 10% bonus, paid to your primary wallet after their reward is confirmed.` |
| `copy` | `Copy my link` |
| `copied` | `Copied.` |
| `failed` | `Selected. Copy it with ⌘C or Ctrl+C.` |

W2. `referMarkup(link, options)` checks, in this order: `link` is `null` or a string (`TypeError`); a string `link`
passes L2; `options` is a record and its `id` is a string (each a `TypeError`); `id` is `rfb-` followed by a whole
number from 1 to 999999 written with no leading zero, `/^rfb-[1-9][0-9]{0,5}$/` (`RangeError`). A `null` link means
nobody is signed in. It returns the bubble as one string.

W3. The form, exactly: every element, class and attribute in this order, each attribute written `name="value"` with
one space before it (`hidden` is written bare, as here), and nothing between tags, not even a space or a line break. It
is shown here on several lines to be read. `{…}` stands for a value: `{signed}` is `in` for a link and `out` for
`null`, `{id}` is `options.id`, `{link}` is the link, and the words are W1's.

```html
<div class="rfb" data-signed="{signed}" data-state="closed">
  <button class="rfb-say hv-glass solid" type="button" aria-expanded="false" aria-controls="{id}">
    {say} <b>{rate}</b><span class="rfb-tail" aria-hidden="true"></span>
  </button>
  <div class="rfb-panel hv-glass solid" id="{id}" hidden>
    <span class="rfb-tail" aria-hidden="true"></span>
    <p class="rfb-line">{line}</p>
    {ACTION}
  </div>
</div>
```

W4. `{ACTION}`: for a link, `<code class="rfb-link">{link}</code>` then
`<button class="rfb-copy hv-btn hv-btn-primary" type="button" aria-live="polite">{copy}</button>`; for `null`,
`<div class="rfb-login" data-slot="login"></div>`, the place where the page's own Log in goes (N3).

W5. For the link `https://app.joinhans.io/join?ref=ada0demo` and `{ id: 'rfb-1' }`, the answer is these lines joined
with nothing between them:

```html
<div class="rfb" data-signed="in" data-state="closed">
<button class="rfb-say hv-glass solid" type="button" aria-expanded="false" aria-controls="rfb-1">Invite friends, earn <b>10%</b><span class="rfb-tail" aria-hidden="true"></span></button>
<div class="rfb-panel hv-glass solid" id="rfb-1" hidden><span class="rfb-tail" aria-hidden="true"></span>
<p class="rfb-line">Every UBAI bounty they claim earns you a 10% bonus, paid to your primary wallet after their reward is confirmed.</p>
<code class="rfb-link">https://app.joinhans.io/join?ref=ada0demo</code>
<button class="rfb-copy hv-btn hv-btn-primary" type="button" aria-live="polite">Copy my link</button></div></div>
```

W6. No escaping. Every value that reaches the markup has passed a rule (a link has one fixed form of letters, digits
and `:/.?=`; an id is `rfb-` and digits) or is this spec's own words, so the markup needs no escaping and `referMarkup`
adds none.

W7. `site/refer/sample.html` holds the bubble in each state, written out by HANS inside a stage of its own: Earn's
bubble today, for comparison; closed; open, signed in; open, just copied; open, after the clipboard refused; open,
signed out with the page's Log in in its place. Each is exactly `referMarkup` of the invented link (or `null`) with ids
`rfb-1` to `rfb-5`, then changed only as `mount.js` changes it in that state (section 5): `data-state`,
`aria-expanded`, `hidden`, the Copy button's words and its `data-copy`, and the page's element in the place. The page
uses `<base href="../">`, so its paths work from `refer/`.

## 4. The look and the motion: `site/refer/bubble.css` (RB-2)

The file styles the markup of W3 in the states `mount.js` gives it (N5 to N8): `data-state` on `.rfb` is `closed`,
`open` or `closing`, and `data-copy` on `.rfb-copy` is missing, `done` or `failed`. The K rules are read from the file
as text, by the tests; the D and M rules are judged by eye. The tests take out every comment and empty every string
first, except a value in a selector's brackets made only of letters, digits, `-` and `_`, which stays as it is (so
`[data-state="open"]` and `[data-state="closing"]` stay apart): what a comment or any other string says counts for
nothing. A rule is a list of selectors and a block of declarations.

Measures below are given in pixels at the bubble's own 16 pixels (K8) so they can be checked with a ruler; write them
in `em` (K4). Mind that an `em` in a rule that also sets a smaller `font-size` is that rule's own size: the bubble's
text is 14 pixels, so its 120 pixels are `8.5714em`.

K1. Scope. Every name of this bubble starts with `rfb`. Every selector, inside `@media` and `@supports` too, starts with
a class that is `rfb` or begins with `rfb-`: `.rfb`, `.rfb-say`, `.rfb[data-state="open"] .rfb-say`,
`.rfb-login .hv-btn`. After a sibling combinator (`+` or `~`, outside brackets) the next part starts with such a class
too. So the file cannot touch the page, the stage, the robot or the kit: no `:root`, `html`, `body`, `*`, `.stage` or
`.hv-…` at the start of a selector.

K2. At-rules: only `@keyframes`, `@media` and `@supports`, and a `@keyframes` name starts with `rfb-`. The bubble loads
nothing of its own: no `url(`, `src(`, `image(`, `image-set(`, `cross-fade(`, `element(` or `paint(`. No `!important`,
no `\` outside a string, no rule inside a rule, and nothing that is neither a rule nor an at-rule.

K3. Colours.

- a. A `var()` names a token defined in `site/kit/tokens.css` (`--hv-…`) or a custom property of the file's own, whose
  name starts with `--rfb-`.
- b. No `#` in a value: no hex colour.
- c. No colour function but `rgb()` and `rgba()`: no `hsl()`, `hsla()`, `hwb()`, `lab()`, `lch()`, `oklab()`, `oklch()`,
  `color()`, `color-mix()`, `light-dark()`, `device-cmyk()` or `contrast-color()`.
- d. An `rgb()` or `rgba()` is written with commas, red, green and blue as whole numbers, and an optional alpha (a
  number or a percentage). Its red, green and blue are one of the listed triples below.
- e. No colour name as a word on its own (`white`, `navy`, `red`, a system colour such as `Canvas`). `transparent`,
  `currentColor` and `inherit` are fine.
- f. No `hue-rotate(` and no `invert(`: the bubble stays blue. `brightness()`, `saturate()` and `drop-shadow()` are
  fine.

The listed triples: the kit's colours, and the few that the kit's glass adds.

| red, green, blue | where it comes from |
|---|---|
| 2, 5, 13 | `--hv-bg` |
| 7, 16, 39 | `--hv-navy` |
| 12, 26, 61 | `--hv-navy2` |
| 31, 79, 184 | `--hv-royal` |
| 61, 123, 255 | `--hv-azure` |
| 98, 160, 255 | `--hv-blue` |
| 148, 195, 255 | `--hv-sky` |
| 207, 227, 255 | `--hv-ice` |
| 234, 243, 255 | `--hv-ice2` |
| 238, 244, 255 | `--hv-paper` |
| 179, 196, 226 | `--hv-muted` |
| 125, 144, 182 | `--hv-dim` |
| 90, 108, 146 | `--hv-faint` |
| 220, 235, 255 | `--hv-amount` |
| 143, 192, 255 | `--hv-live` |
| 160, 200, 255 | `--hv-line`, `--hv-line-2` |
| 10, 22, 52 | `--hv-glass` |
| 255, 255, 255 | `--hv-glass-hi`, light |
| 0, 0, 0 | shadows |
| 235, 244, 255 | the kit's glass: the hairline of light |
| 10, 24, 58 | the kit's solid glass (`hv-glass solid`) |
| 120, 170, 255 | the kit's glass: the inner glow |

K4. Lengths. Every number with a unit in a value is in `em`, `%`, `deg`, `turn`, `s`, `ms` or `fr`, or is `1px` or
`-1px` standing on its own, never inside `calc()`, `min()`, `max()` or `clamp()`. No other `px`, no `rem`, `vw`, `vh`,
`cq…` or any other unit. A zero length is written `0`, never `0em` (a zero time, angle or percentage keeps its unit).
The one other `px` is `font-size: 16px` in the rule whose only selector is `.rfb`, outside any at-rule, written once.
K4 reads declarations; the query of an `@media` is not a declaration.

K5. Motion.

- a. A keyframe sets only `opacity`, `transform`, `filter` and `animation-timing-function`.
- b. A transition is written with the `transition` shorthand. Each of its items names exactly one property, written
  out: `opacity`, `transform` or `filter`. Beside it an item has only times, an easing, and `normal` or
  `allow-discrete`, which name no property. `transition: none` is fine.
- c. An animation is written with the `animation` shorthand: `animation-name`, `animation-duration`,
  `animation-iteration-count`, `animation-timeline`, `animation-range` and `animation-composition` are not written on
  their own (`animation-delay`, `animation-play-state`, `animation-fill-mode`, `animation-direction` and
  `animation-timing-function` may be). Each item names one `@keyframes` of the file and has a duration. One that does
  not repeat lasts from 120 to 800 milliseconds; one that repeats forever (`infinite`) lasts from 3 to 8 seconds; there
  is no other count. `animation: none` is fine.
- d. M8's swell and nudge are added to M4's arrival, never put in its place. A rule that gives an `animation` other
  than `none` to a selector whose last part has `[data-copy="done"]` or `[data-copy="failed"]` (any quotes or none,
  not inside `:not()`) and no pseudo-element lists two or more animations, and one of them names an `@keyframes` that
  an `animation` of a rule with no such selector names too.

K6. Reduced motion. The file has a block `@media (prefers-reduced-motion: reduce)`. In it, `.rfb` and `.rfb *` each get
`animation: none` and `transition: none`. Every selector that has an `animation` or a `transition` other than `none`
outside the block is also in the block, written the same, with that property `none`, in a rule that comes after it.
The block itself sets no `animation` or `transition` other than `none`.

K7. Targets, focus and hiding.

- a. For each of `.rfb-say` and `.rfb-copy`: among the rules outside any at-rule whose selector list has `.rfb-say`
  itself (for the Copy button, `.rfb-copy` itself), the last `font-size` and the last `min-height` are both in `em`,
  and the two numbers multiplied give at least 2.75 (44 pixels at the bubble's 16).
- b. Rules `.rfb-say:focus-visible` and `.rfb-copy:focus-visible`, outside any at-rule, set an `outline` that can be
  seen: none of its words is `0`, `none` or `hidden`.
- c. A `position` value is a plain word, and never `fixed`.
- d. When a rule sets `display` for a selector that names `.rfb-panel` (other than one with `[hidden]`), a rule
  `.rfb-panel[hidden]`, outside any at-rule, sets `display: none`, so the panel still hides.

K8. The layer. A rule `.rfb`, outside any at-rule, sets `position: absolute`, `inset: 0` and `font-size: 16px`: the
bubble lies over the robot's stage, in its box, at 16 pixels to the `em`. The file is at most 9,000 bytes.

The look, by eye. `reference/refer-bubble.svg` is HANS's picture of the target, with its measures. `sample.html` shows
Earn's bubble beside yours.

D1. The layer. `.rfb` covers the stage exactly, above the robot (`z-index` 4, as Earn's bubble), and takes no press
itself (`pointer-events: none`): only the bubble and the open panel do, so the robot under the rest of the layer can
still be pressed.

D2. The closed bubble is Earn's, measure for measure: the kit's solid glass with its rim of light; the words in the
body font (Space Grotesk: a button does not take the page's font by itself), 14 pixels, line height 1.35, in
`--hv-ice2`, with `10%` bold in `--hv-amount`; padding 13 pixels above and below and 16 at the sides; corners of 20
pixels; 45 pixels tall; on one line, never wrapped or cut.

D3. Its place. From 981 pixels wide: its right edge on the stage's right edge and its top 120 pixels below the stage's
top (Earn's). Below 981: the right edge on the stage's right edge and the top 10 pixels below the stage's top.

D4. The tail. A small triangle of the bubble's glass (`rgba(10, 24, 58, .78)`) with a hairline of
`rgba(207, 227, 255, .2)`, 13 pixels wide and 10 tall, hanging from the bubble's bottom edge with its left side 20
pixels from the bubble's left end, its point 3 pixels left of its left side, 10 below the edge: down and to the left,
towards the robot's head. It is part of the bubble: it moves with it, and it stays while the bubble is open, where at
rest its last 2 pixels sit under the panel (D5), as the picture shows. When the bob paused above its rest place as the
bubble opened, the tail may stand clear of the panel by up to 8 pixels: that is not a finding. The kit's `::before`
and `::after` of `hv-glass` are the glass's own; the tail is the `.rfb-tail` element.

D5. The open panel, from 641 pixels wide: under the bubble, 8 pixels below its bottom at rest (173 pixels below the
stage's top from 981 up, 63 below), right edges aligned; 336 pixels wide, or the stage's width when that is less;
padding 18 pixels; corners of 22 pixels; the kit's solid glass, its fill raised to `rgba(10, 24, 58, .94)` so the
robot and the page behind never show through the words. Inside, one under the other and 12 pixels apart: the line,
the link (or the page's Log in), the Copy button. Its own `.rfb-tail` is not shown here. The panel lies over the
robot's head on a wide window; it never goes past the stage's sides.

D6. The line: 14 pixels, line height 1.45, `--hv-muted`, at most three lines at 336 pixels.

D7. The link: 13 pixels, weight 500, line height 1.4, in the body font (Space Grotesk: a `code` element does not take
it by itself), `--hv-ice2`, in a well of `rgba(2, 5, 13, .45)` with a hairline of `--hv-line` inside it, corners of
12 pixels, padding 10 pixels above and below and 12 at the sides. The invented link sits on one line at 336 pixels.
Any link that does not fit breaks anywhere (`overflow-wrap: anywhere`) and is never cut: it never runs past the well,
at any width. A press on it selects it whole (`user-select: all`).

D8. The Copy button: the kit's primary button, the panel's full width, 44 pixels tall (the kit's 48 lowered, as the
picture), words 14 pixels, centred, allowed to wrap (`white-space: normal`). The words change (N7) without the button
changing width; at a window under 360 pixels the failure words may take two lines, the button grows to hold them, and
nothing overflows. Signed out, the page's Log in takes the same place, the panel's full width and the same 44 pixels.

D9. Phone, up to 640 pixels wide: the bubble stays where D3 puts it. The open panel lies under the robot: its left and
right edges on the stage's, its top 12 pixels below the stage's bottom, over whatever the page has there. Its
`.rfb-tail` shows: a triangle 24 pixels wide and 12 tall, centred on the panel's top edge, pointing up at the robot, in
the panel's glass. Every target is at least 44 pixels tall.

D10. Focus. The bubble and the Copy button show a ring of 2 pixels in `--hv-sky`, 3 pixels away, on keyboard focus.

D11. How close it comes to the house look, Earn's bubble and the reference picture is graded by HANS at the end, by eye.

The motion, by eye. Times and easings are exact; the kit's easings are `--hv-spring` and `--hv-ease`.

M1. The bob. Closed or closing, the bubble with its tail rises 8 pixels and settles back on a loop of 5 seconds,
`ease-in-out`, forever: Earn's `bob`. While open it pauses where it is (`animation-play-state: paused`) and goes on
when the bubble closes, so it never jumps.

M2. Under the pointer and on keyboard focus, the bubble brightens within 200 milliseconds to
`filter: brightness(1.15) drop-shadow(0 0 14px rgba(98, 160, 255, .45))` (the 14 pixels written in `em`, K4), and
dims back the same way. While open it stays a little brighter: `brightness(1.08)` with the same shadow.

M3. Opening, from 641 pixels wide: the panel grows out of the bubble, from opacity 0, 12 pixels higher and a scale of
0.5 to its place and size, in 380 milliseconds with `--hv-spring`, its `transform-origin` 94 pixels left of the
panel's right edge, on its top edge, under the bubble's middle.

M4. Then its insides arrive one after the other: the line, the link (or the page's Log in), the Copy button, each from
about 6 pixels lower and opacity 0, in 260 milliseconds with `--hv-ease`, starting 60, 120 and 180 milliseconds after
the panel. Each lets go of its `transform` when it ends, so the kit's own lift of the button under the pointer still
works.

M5. Each time the panel opens, a soft band of light crosses the link once, left to right, in 700 milliseconds with
`--hv-ease`, starting 250 milliseconds after the panel. The band is `.rfb-link::after`, filled with
`linear-gradient(110deg, transparent 32%, rgba(207, 227, 255, .28) 48%, transparent 62%)` and moved by `transform` from
`translateX(-100%)` to `translateX(100%)`, the link clipping it. The link stays readable under it.

M6. Opening on a phone (D9): the panel rises into place from 16 pixels lower and a scale of 0.96, from opacity 0, in
380 milliseconds with `--hv-spring`, its `transform-origin` at its top centre, the tail. M4 and M5 as above.

M7. Closing (`data-state="closing"`, for 160 milliseconds, N6): the panel goes back the way it came, to opacity 0 and 8
pixels up at a scale of 0.6 (from 641 pixels wide), or to opacity 0 and 12 pixels lower (a phone), in 160
milliseconds with `--hv-ease`, and holds that last frame until `mount.js` hides it.

M8. The Copy button answers a copy: when it worked (`data-copy="done"`) it swells to a scale of 1.04 and settles in 300
milliseconds with `--hv-spring`; when it was refused (`data-copy="failed"`) it nudges about 4 pixels left, 4 right and
back in 300 milliseconds with `--hv-ease`. Its words change at once (N7). The swell and the nudge are added to M4's
animation, never put in its place (`animation: <M4's arrival, the same>, rfb-… 300ms …`; K5d). Then the arrival never
plays again when `data-copy` comes or goes. A second answer of the same kind while its words still show does not swell
or nudge again.

M9. What must never happen: a transition or keyframe that moves anything but `opacity`, `transform` and `filter` (the
panel never animates its width, height, top or left); a visible part that fades under 0.35 opacity and back within half
a second on its own (opening and closing at the member's press are not that); motion that runs on its own other than
M1; any colour but the kit's blues; a jump when the bob pauses or goes on.

M10. With reduced motion: no bob, no growth, no rise, no arrival, no band of light, no swell and no nudge, and the
brightening of M2 comes at once. The panel is simply there on open and gone on close (`mount.js` skips closing, N6).
The words still change.

A hint, not a rule: the kit's `.hv-glass.solid` weighs two classes, so a fill of your own needs a selector that weighs
as much and comes later (`.rfb .rfb-panel`).

## 5. The bubble on a page: `site/refer/mount.js` (RB-3)

N1. `mountReferBubble(options, env)`. `env` is optional: `{ document, window }`, the page's own when missing (so tests
can drive it). The stub's two numbers stay: `CLOSE_MS = 160` and `SAID_MS = 2000`. `options` is checked in this order,
before anything is added to the page:

1. `options` is a record; `root` is an object (the element); `link` is `null` or a string; `login` is `null` or an
   object (an element) (each a `TypeError`);
2. a string `link` passes L2 (`RangeError`); when `link` is `null`, `login` is not `null` (`RangeError`: a visitor who
   is not signed in needs the page's Log in). A `login` given with a link is not used.

It returns `{ destroy }`, a function that works without `this`. It may be called more than once on a page: each call
has its own bubble and its own listeners. The options:

- `root`: the element the bubble lies in: the robot's stage;
- `link`: the member's link, or `null` when nobody is signed in;
- `login`: the page's own Log in element, for a visitor who is not signed in.

N2. The DOM. `mount.js` uses only what this list names. The stand-in page `tests/public/fake-dom.mjs` has exactly this:
writing anything else there throws a `TypeError`, and reading anything else gives `undefined`.

- `document`: `createElement(name)`, `getElementById(id)`, `activeElement`, `addEventListener`,
  `removeEventListener`;
- `window`: `matchMedia(query).matches`, `setTimeout(callback, ms)`, `clearTimeout(id)`,
  `getSelection().selectAllChildren(element)`, `navigator.clipboard.writeText(text)` (which gives a promise);
- an element: `getAttribute`, `setAttribute`, `removeAttribute`, `hasAttribute`, `hidden`, `dataset`, `textContent`,
  `innerHTML`, `children`, `parentElement`, `appendChild`, `remove()`, `contains(node)`, `closest(selector)`,
  `querySelector(selector)`, `focus()`, `scrollIntoView(options)`, `addEventListener`, `removeEventListener`;
- a selector: one compound of a tag name, `.class`, `[name]` and `[name="value"]` parts, such as `.rfb-say` or
  `[data-slot="login"]`;
- an event: `type`, `target`, `key`, `defaultPrevented`, `preventDefault()`;
- the events it listens for: `click`, `keydown`, `pointerdown` and `focusin`.

N3. The markup. One call writes markup once: it makes one element with `document.createElement('div')`, sets its
`innerHTML` to `referMarkup(link, { id })`, and moves the `.rfb` element it holds into `root` with `appendChild`. `id`
is `rfb-` and the smallest whole number from 1 up for which `document.getElementById` finds nothing, so two bubbles on a
page never share an id. For a visitor who is not signed in, the `login` element is then put in the `[data-slot="login"]`
place with `appendChild`. Nothing else is ever written as markup (the stand-in records every write); words change only
through `textContent`, and only to W1's words.

N4. Listeners: on its own `.rfb` element (`click`) and on `document` (`keydown`, `pointerdown`, `focusin`), and nowhere
else. A browser turns Enter and Space on a focused button into a `click`, and so does the stand-in, so a press, Enter
and Space are all the same `click`.

N5. Opening. A `click` whose target is in `.rfb-say` (its `<b>` and its tail included), while the bubble is closed or
closing: any close timer is cleared, the panel's `hidden` is taken away, `.rfb` gets `data-state="open"`, the bubble
gets `aria-expanded="true"`, and the panel is brought into view with
`scrollIntoView({ block: 'nearest', behavior })`, where `behavior` is `'auto'` with reduced motion and `'smooth'`
otherwise. Reduced motion is `window.matchMedia('(prefers-reduced-motion: reduce)').matches`, asked each time. Focus
stays where it is.

N6. Closing. While open, any of these closes it:

- a `click` whose target is in `.rfb-say`;
- a `keydown` of `Escape` that reaches `document`: it is prevented (`preventDefault()`), and after closing, the focus
  goes to the bubble (`.rfb-say`'s `focus()`);
- a `pointerdown` that reaches `document` with a target outside `.rfb` (a press on the robot, the page, anywhere else);
- a `focusin` that reaches `document` with a target outside `.rfb` (Tab past the bubble, or focus moved by the page).

On a close, the bubble gets `aria-expanded="false"` and the Copy button's words go back at once (N7). Then, with
reduced motion, the panel gets `hidden` and `.rfb` gets `data-state="closed"` at once. Otherwise `.rfb` gets
`data-state="closing"`, and a timer of `CLOSE_MS` later the panel gets `hidden` and `data-state="closed"`. A press on
the bubble while closing opens it again at once (N5). Escape, a press or focus outside, while closed or closing, does
nothing, and its key is not prevented. A press or focus outside never moves the focus itself.

N7. Copying (a link only). A `click` whose target is in `.rfb-copy`, while open, calls
`window.navigator.clipboard.writeText(link)` once, with the link exactly.

- When its promise resolves: the button's `textContent` becomes `copied` and it gets `data-copy="done"`.
- When it rejects, when it throws, or when there is no `navigator.clipboard`: the link's text is selected with
  `window.getSelection().selectAllChildren` on `.rfb-link`, so the keyboard can copy it, the button's `textContent`
  becomes `failed` and it gets `data-copy="failed"`.
- Either way, `SAID_MS` later the words go back to `copy` and `data-copy` is removed.
- A new press restarts it: the answer to an earlier press is then ignored, and the two seconds count from the latest
  answer. A press changes nothing on the button by itself: the words, `data-copy` and the timer stay until its own
  answer comes. An answer that arrives after a close (closing or closed), or after `destroy()`, changes nothing.
- Closing puts the words back at once: `copy`, no `data-copy`, no timer.

N8. One timer for closing and one for the words, at most: a new one clears the old one first.

N9. A press inside the open panel (the line, the link, the Log in, the Copy button) never closes it. The page's Log in
is the page's own: `mount.js` adds nothing to it.

N10. Nothing else: no network, no storage, nothing in an address, no console output, no `window` listener. The link is
shown only through `referMarkup` (L3).

N11. `destroy()` takes away every listener the call added, its timers and its `.rfb` element (with the page's Log in in
it). After it nothing reacts and a late clipboard answer changes nothing; a second `destroy()` does nothing.

## 6. Together (RB-V1)

T1. The page works end to end with the three merged pieces: signed in and signed out; a press, Enter and Space;
Escape, a second press, a press on the robot, Tab past it; Copy where the clipboard works and where it is refused;
reduced motion; windows of 1440, 800, 390 and 320 pixels.

T2. The files B1 marks "nobody" are as they were.

T3. K1 to K8 still hold after every fix, and every public test passes.
