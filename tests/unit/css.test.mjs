import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// RB-2's own tests: the D and M rules of SPEC.md section 4 that the file states in words a test can read.
const CSS = readFileSync(new URL('../../site/refer/bubble.css', import.meta.url), 'utf8');
const PHONE = '(max-width:640px)';
const REDUCED = '@media(prefers-reduced-motion:reduce)';

/** The rules: { selectors, decls: Map, within: [at-rule preludes, spaces taken out] }, comments taken out. */
function read(css) {
  const text = css.replace(/\/\*[\s\S]*?\*\//g, ' ');
  const rules = [];
  const frames = new Map();
  const walk = (body, within, frame) => {
    let i = 0;
    while (i < body.length) {
      const open = body.indexOf('{', i);
      if (open < 0) return;
      const prelude = body.slice(i, open).trim();
      let depth = 0;
      let end = open;
      for (; end < body.length; end += 1) {
        if (body[end] === '{') depth += 1;
        else if (body[end] === '}' && (depth -= 1) === 0) break;
      }
      const inner = body.slice(open + 1, end);
      if (prelude.startsWith('@keyframes')) {
        const name = prelude.slice(10).trim();
        frames.set(name, []);
        walk(inner, within, name);
      } else if (prelude.startsWith('@')) walk(inner, [...within, prelude.replace(/\s+/g, '')], null);
      else {
        const decls = new Map(inner.split(';').map((d) => d.trim()).filter(Boolean)
          .map((d) => [d.slice(0, d.indexOf(':')).trim(), d.slice(d.indexOf(':') + 1).trim().replace(/\s+/g, ' ')]));
        const selectors = prelude.split(',').map((x) => x.trim().replace(/\s+/g, ' '));
        if (frame) frames.get(frame).push({ at: prelude, decls });
        else rules.push({ selectors, decls, within });
      }
      i = end + 1;
    }
  };
  walk(text, [], null);
  return { rules, frames };
}
const sheet = read(CSS);
/** The last value `prop` gets for `selector`, in rules whose at-rules all pass `where`. */
function get(selector, prop, where = (within) => within.length === 0) {
  const found = sheet.rules.filter((r) => r.selectors.includes(selector) && where(r.within) && r.decls.has(prop));
  return found.at(-1)?.decls.get(prop);
}
const phone = (within) => within.length === 1 && within[0] === `@media${PHONE}`;
/** An animation value as { name, ms, delay, rest }: times in milliseconds. */
function motion(value) {
  const words = value.replace(/var\([^)]*\)/g, (v) => v.replace(/\s/g, '')).split(' ');
  const times = words.filter((w) => /^(?:\d*\.)?\d+m?s$/.test(w))
    .map((w) => (w.endsWith('ms') ? Number.parseFloat(w) : Number.parseFloat(w) * 1000));
  const rest = words.filter((w) => !/^(?:\d*\.)?\d+m?s$/.test(w));
  return { name: rest[0], ms: times[0], delay: times[1] ?? 0, rest: rest.slice(1) };
}
/** The frames of the @keyframes an animation names, as { at: decls }. */
const KEY = { from: '0%', to: '100%' };
const framesOf = (value) => Object.fromEntries(sheet.frames.get(motion(value).name)
  .flatMap((f) => f.at.split(',').map((at) => [KEY[at.trim()] ?? at.trim(), Object.fromEntries(f.decls)])));
/** The items of an animation value, each as motion() reads it. */
const items = (value) => (value ?? '').split(/,(?![^(]*\))/).map((v) => motion(v.trim()));
const has = (value, parts) => parts.every((part) => (value ?? '').includes(part));

/** A padding or margin shorthand as its four sides. */
function box(value) {
  const [a, b = a, c = a, d = b] = (value ?? '').split(' ');
  return [a, b, c, d].join(' ');
}


const reduced = (within) => within.length === 1 && within[0] === REDUCED;
const narrow = (within) => within.length === 1 && within[0] === '@media(max-width:980px)';
const open = (rest) => `.rfb[data-state="open"] ${rest}`;
/** The insides and the band animate only while open, so an open during the close plays them again (RB-A2-1). */
const live = (rest) => `.rfb[data-state="open"] ${rest}`;
/** An em length as pixels at `base`, to a tenth of a pixel. */
const px = (value, base) => Math.round(Number.parseFloat(value) * base * 10) / 10;
const near = (value, base, want, what) => assert.ok(Math.abs(px(value, base) - want) <= 0.1,
  `${what}: ${value} at ${base}px is ${px(value, base)}, not ${want}`);
const ms = (value) => motion(value).ms;

test('D1, K8: the layer above the robot takes no press; the bubble and the panel do', () => {
  assert.equal(get('.rfb', 'z-index'), '4');
  assert.equal(get('.rfb', 'pointer-events'), 'none');
  assert.equal(get('.rfb-say', 'pointer-events'), 'auto');
  assert.equal(get('.rfb-panel', 'pointer-events'), 'auto');
});

test('D2, D3: Earn\'s bubble, measure for measure, in its place', () => {
  const size = get('.rfb-say', 'font-size');
  near(size, 16, 14, 'words');
  const at = px(size, 16);
  assert.equal(get('.rfb-say', 'font-family'), 'var(--hv-body)');
  assert.equal(get('.rfb-say', 'line-height'), '1.35');
  assert.equal(get('.rfb-say', 'color'), 'var(--hv-ice2)');
  assert.equal(get('.rfb-say', 'white-space'), 'nowrap');
  const [padTop, padRight] = box(get('.rfb-say', 'padding')).split(' ');
  near(padTop, at, 13, 'padding above');
  near(padRight, at, 16, 'padding at the sides');
  near(get('.rfb-say', 'border-radius'), at, 20, 'corners');
  near(get('.rfb-say', 'min-height'), at, 45, 'height');
  assert.equal(get('.rfb-say b', 'color'), 'var(--hv-amount)');
  assert.equal(get('.rfb-say', 'right'), '0');
  near(get('.rfb-say', 'top'), at, 120, 'top from 981');
  near(get('.rfb-say', 'top', narrow), at, 10, 'top below 981');
});

test('D4: the tail, 13 by 10, 20 from the left end, its point 3 further left, in the glass and its hairline', () => {
  const base = 14 * Number.parseFloat(get('.rfb-say .rfb-tail', 'font-size'));
  assert.equal(get('.rfb-say .rfb-tail', 'top'), '100%');
  const left = px(get('.rfb-say .rfb-tail', 'left'), base);
  const points = get('.rfb-say .rfb-tail::after', 'clip-path').match(/-?(?:\d*\.)?\d+(?:em)?/g)
    .map((v) => px(v, base));
  const xs = [points[0], points[2], points[4]].map((x) => x + left);
  const ys = [points[1], points[3], points[5]];
  assert.deepEqual(xs.map(Math.round), [20, 33, 17], 'the left side at 20, 13 wide, the point 3 to the left');
  assert.deepEqual(ys.map(Math.round), [0, 0, 10], 'from the edge, 10 down');
  assert.equal(get('.rfb-say .rfb-tail::before', 'background'), 'rgba(10, 24, 58, .78)');
  assert.equal(get('.rfb-say .rfb-tail::after', 'background'), 'rgba(207, 227, 255, .2)');
});

test('D5: the open panel under the bubble, 336 wide at most, its fill raised, still hidden when hidden', () => {
  near(get('.rfb-panel', 'top'), 16, 173, 'top from 981');
  near(get('.rfb-panel', 'top', narrow), 16, 63, 'top below 981');
  assert.equal(get('.rfb-panel', 'right'), '0');
  assert.equal(get('.rfb-panel', 'width'), 'min(21em, 100%)');
  near(get('.rfb-panel', 'padding'), 16, 18, 'padding');
  near(get('.rfb-panel', 'border-radius'), 16, 22, 'corners');
  near(get('.rfb-panel', 'gap'), 16, 12, '12 between');
  assert.equal(get('.rfb .rfb-panel', 'background'), 'var(--hv-glass-hi), rgba(10, 24, 58, .94)');
  assert.equal(get('.rfb-panel[hidden]', 'display'), 'none');
  assert.equal(get('.rfb-panel .rfb-tail', 'display'), 'none');
});

test('D6, D7: the line, and the link in its well', () => {
  near(get('.rfb-line', 'font-size'), 16, 14, 'the line');
  assert.equal(get('.rfb-line', 'line-height'), '1.45');
  assert.equal(get('.rfb-line', 'color'), 'var(--hv-muted)');
  assert.equal(get('.rfb-line', 'margin'), '0');
  const font = get('.rfb-link', 'font');
  assert.ok(has(font, ['500', '/1.4', 'var(--hv-body)']), font);
  near(font.split(' ')[1], 16, 13, 'the link');
  assert.equal(get('.rfb-link', 'color'), 'var(--hv-ice2)');
  assert.equal(get('.rfb-link', 'background'), 'rgba(2, 5, 13, .45)');
  assert.equal(get('.rfb-link', 'box-shadow'), 'inset 0 0 0 1px var(--hv-line)');
  near(get('.rfb-link', 'border-radius'), 13, 12, 'corners');
  const [above, side] = box(get('.rfb-link', 'padding')).split(' ');
  near(above, 13, 10, 'padding above');
  near(side, 13, 12, 'padding at the sides');
  assert.equal(get('.rfb-link', 'overflow-wrap'), 'anywhere');
  assert.equal(get('.rfb-link', 'user-select'), 'all');
});

test('D8, D10: the Copy button and the Log in, full width and 44 tall; the focus ring', () => {
  const at = px(get('.rfb-copy', 'font-size'), 16);
  assert.equal(at, 14);
  assert.equal(get('.rfb-copy', 'width'), '100%');
  assert.ok(px(get('.rfb-copy', 'min-height'), at) >= 44);
  assert.equal(get('.rfb-copy', 'white-space'), 'normal');
  assert.equal(get('.rfb-copy', 'text-align'), 'center');
  const login = px(get('.rfb-login .hv-btn', 'font-size'), 16);
  assert.equal(get('.rfb-login .hv-btn', 'width'), '100%');
  assert.ok(px(get('.rfb-login .hv-btn', 'min-height'), login) >= 44);
  for (const sel of ['.rfb-say:focus-visible', '.rfb-copy:focus-visible']) {
    const [width, style, colour] = get(sel, 'outline').split(' ');
    near(width, 14, 2, sel);
    assert.deepEqual([style, colour], ['solid', 'var(--hv-sky)']);
    near(get(sel, 'outline-offset'), 14, 3, sel);
  }
});

test('D9: on a phone the panel lies under the stage, its tail centred and pointing up', () => {
  assert.equal(get('.rfb-panel', 'left', phone), '0');
  assert.equal(get('.rfb-panel', 'width', phone), 'auto');
  assert.equal(get('.rfb-panel', 'top', phone), 'calc(100% + .75em)');
  assert.equal(get('.rfb-panel .rfb-tail', 'display', phone), 'block');
  near(get('.rfb-panel .rfb-tail', 'width', phone), 16, 24, 'tail width');
  near(get('.rfb-panel .rfb-tail', 'height', phone), 16, 12, 'tail height');
  assert.equal(get('.rfb-panel .rfb-tail', 'bottom', phone), '100%');
  assert.equal(get('.rfb-panel .rfb-tail::before', 'background', phone), 'rgba(10, 24, 58, .94)');
  const ring = get('.rfb-panel .rfb-tail::after', 'clip-path', phone)
    .match(/(?:\d*\.)?\d+(?:em)?/g).map((v) => px(v, 16));
  const outer = [];
  for (let i = 6; i < 12; i += 2) outer.push([ring[i], ring[i + 1]]);
  assert.deepEqual(outer, [[24, 12], [12, 0], [0, 12]], 'its point at the top centre, its base on the panel');
});

test('M1, M2: the bob, paused while open; the brightening', () => {
  const bob = get('.rfb-say', 'animation');
  assert.equal(ms(bob), 5000);
  assert.ok(has(bob, ['ease-in-out', 'infinite']));
  near(/translateY\(([^)]*)\)/.exec(framesOf(bob)['50%'].transform)[1], 14, -8, 'the bob');
  assert.equal(get(open('.rfb-say'), 'animation-play-state'), 'paused');
  assert.equal(get('.rfb-say', 'transition'), 'filter 200ms var(--hv-ease)');
  for (const sel of ['.rfb .rfb-say:hover', '.rfb .rfb-say:focus-visible']) {
    assert.equal(get(sel, 'filter'), 'brightness(1.15) drop-shadow(0 0 1em rgba(98, 160, 255, .45))');
  }
  assert.equal(get(open('.rfb-say'), 'filter'), 'brightness(1.08) drop-shadow(0 0 1em rgba(98, 160, 255, .45))');
});

test('M3, M6, M7: the panel grows out of the bubble, rises on a phone, and goes back the way it came', () => {
  const grow = get(open('.rfb-panel'), 'animation');
  assert.equal(ms(grow), 380);
  assert.ok(has(grow, ['var(--hv-spring)']));
  assert.deepEqual(framesOf(grow)['0%'], { opacity: '0', transform: 'translateY(-.75em) scale(.5)' });
  assert.equal(get('.rfb-panel', 'transform-origin'), 'calc(100% - 5.875em) 0');
  const rise = get(open('.rfb-panel'), 'animation', phone);
  assert.ok(ms(rise) === 380 && has(rise, ['var(--hv-spring)']));
  assert.deepEqual(framesOf(rise)['0%'], { opacity: '0', transform: 'translateY(1em) scale(.96)' });
  assert.equal(get('.rfb-panel', 'transform-origin', phone), '50% 0');
  for (const [where, to] of [[undefined, 'translateY(-.5em) scale(.6)'], [phone, 'translateY(.75em)']]) {
    const close = get('.rfb[data-state="closing"] .rfb-panel', 'animation', where);
    assert.ok(ms(close) === 160 && has(close, ['var(--hv-ease)', 'forwards']), close);
    assert.deepEqual(framesOf(close)['100%'], { opacity: '0', transform: to });
  }
});

test('M4, M5: the insides arrive one after the other and let go; the band crosses the link once', () => {
  for (const [sel, delay] of [['.rfb-line', 60], ['.rfb-link', 120], ['.rfb-login', 120], ['.rfb-copy', 180]]) {
    const [arrive] = items(get(live(sel), 'animation'));
    assert.deepEqual([arrive.ms, arrive.delay], [260, delay], sel);
    assert.ok(arrive.rest.includes('var(--hv-ease)'), sel);
    assert.ok(!arrive.rest.includes('forwards') && !arrive.rest.includes('both'), `${sel} lets go of its transform`);
    const from = framesOf(get(live(sel), 'animation'))['0%'];
    assert.equal(from.opacity, '0');
    near(/translateY\(([^)]*)\)/.exec(from.transform)[1], 14, 5.6, `${sel} from about 6 lower`);
  }
  const band = get(live('.rfb-link::after'), 'animation');
  assert.deepEqual([ms(band), motion(band).delay], [700, 250]);
  assert.ok(has(band, ['var(--hv-ease)']) && !has(band, ['infinite']));
  assert.deepEqual(framesOf(band),
    { '0%': { transform: 'translateX(-100%)' }, '100%': { transform: 'translateX(100%)' } });
  assert.equal(get('.rfb-link::after', 'background'),
    'linear-gradient(110deg, transparent 32%, rgba(207, 227, 255, .28) 48%, transparent 62%)');
  assert.equal(get('.rfb-link', 'overflow'), 'hidden');
});

test('M8: the swell and the nudge, added to the arrival', () => {
  const arrival = get(live('.rfb-copy'), 'animation');
  for (const [copy, ease, frame] of [['done', 'var(--hv-spring)', 'scale(1.04)'], ['failed', 'var(--hv-ease)', null]]) {
    const list = get(live(`.rfb-copy[data-copy="${copy}"]`), 'animation').split(/,(?![^(]*\))/).map((v) => v.trim());
    assert.equal(list[0], arrival, `${copy}: the arrival, the same`);
    assert.equal(ms(list[1]), 300);
    assert.ok(has(list[1], [ease]));
    const frames = Object.values(framesOf(list[1])).map((f) => f.transform);
    if (frame) assert.deepEqual(frames, [frame]);
    else assert.deepEqual(frames.map((t) => px(/translateX\(([^)]*)\)/.exec(t)[1], 14)), [-4, 4]);
  }
});

test('M10: with reduced motion the brightening comes at once and the band never runs', () => {
  assert.equal(get('.rfb-say', 'transition', reduced), 'none');
  assert.equal(get(live('.rfb-link::after'), 'animation', reduced), 'none');
  assert.equal(get(live('.rfb-copy[data-copy="done"]'), 'animation', reduced), 'none');
});

test('M4, M5: an open that comes during the close plays the insides and the band again', () => {
  // A CSS animation plays again only when its name comes back to an element that had none. The close (closing) must
  // therefore give the insides and the band no animation, and the open give them their arrival.
  const parts = ['.rfb-line', '.rfb-link', '.rfb-login', '.rfb-copy', '.rfb-copy[data-copy="done"]',
    '.rfb-copy[data-copy="failed"]', '.rfb-link::after'];
  const animated = (sel) => sheet.rules.filter((r) => r.within.length === 0 && r.decls.has('animation')
    && r.selectors.some((s) => s.endsWith(` ${sel}`)));
  for (const sel of parts) {
    const rules = animated(sel);
    assert.ok(rules.length > 0, sel);
    for (const r of rules) {
      for (const s of r.selectors.filter((x) => x.endsWith(` ${sel}`))) {
        assert.equal(s, open(sel), `${sel} animates only while open, not under ${s}`);
      }
    }
    assert.match(get(open(sel), 'animation'), /^rfb-(?:up|band) /, sel);
  }
  assert.match(get('.rfb[data-state="closing"] .rfb-panel', 'animation'), /^rfb-shrink 160ms/, 'the close still plays');
  // the same holds with reduced motion: nothing moves, and nothing is left under the old open-or-closing selector
  assert.ok(!CSS.replace(/\/\*[\s\S]*?\*\//g, ' ').includes(':not([data-state="closed"])'));
});
