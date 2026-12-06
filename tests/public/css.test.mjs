import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

// SPEC.md section 4: the K rules, read from site/refer/bubble.css as text. The D and M rules are judged by eye.
const FILE = new URL('../../site/refer/bubble.css', import.meta.url);
const TOKENS = new URL('../../site/kit/tokens.css', import.meta.url);

/**
 * K: the text with every comment taken out and every string emptied, so neither can hide or fake a rule. A value in
 * a selector's brackets made only of letters, digits, - and _ stays: [data-state="open"] is not [data-state="closing"].
 */
function clean(css) {
  let out = '';
  let brackets = 0;
  for (let i = 0; i < css.length; i += 1) {
    const c = css[i];
    if (c === '/' && css[i + 1] === '*') {
      const end = css.indexOf('*/', i + 2);
      i = end === -1 ? css.length : end + 1;
      out += ' ';
    } else if (c === '"' || c === '\'') {
      let k = i + 1;
      while (k < css.length && css[k] !== c && css[k] !== '\n') k += css[k] === '\\' ? 2 : 1;
      const inside = css.slice(i + 1, k);
      out += brackets > 0 && css[k] === c && /^[\w-]*$/.test(inside) ? c + inside + c : c + c;
      i = k;
    } else {
      if (c === '[') brackets += 1;
      else if (c === ']') brackets = Math.max(0, brackets - 1);
      else if ('{};'.includes(c)) brackets = 0;
      out += c;
    }
  }
  return out;
}

/** The parts of `text` between the separators `ch` that stand outside brackets. */
function split(text, ch) {
  const parts = [];
  let depth = 0;
  let from = 0;
  for (let i = 0; i < text.length; i += 1) {
    if ('(['.includes(text[i])) depth += 1;
    else if (')]'.includes(text[i])) depth -= 1;
    else if (text[i] === ch && depth === 0) {
      parts.push(text.slice(from, i));
      from = i + 1;
    }
  }
  parts.push(text.slice(from));
  return parts.map((p) => p.trim()).filter(Boolean);
}

function closing(text, from) {
  let depth = 0;
  for (let i = from; i < text.length; i += 1) {
    if (text[i] === '{') depth += 1;
    else if (text[i] === '}' && (depth -= 1) === 0) return i;
  }
  return text.length;
}

const declarations = (body) => split(body, ';').map((d) => {
  const colon = d.indexOf(':');
  const name = (colon < 0 ? d : d.slice(0, colon)).trim();
  return { name, prop: name.toLowerCase(), value: colon < 0 ? '' : d.slice(colon + 1).trim() };
});
const atName = (prelude) => prelude.slice(1).split(/[\s({]/)[0].toLowerCase();
const selectorText = (s) => s.replace(/\s+/g, ' ').replace(/\s*([>+~])\s*/g, '$1').trim();

/**
 * The sheet: style rules ({ selectors, body, declarations, within: the at-rule preludes around it, order }), at-rules,
 * keyframe frames and keyframe names, and any text that is neither.
 */
function read(css) {
  const sheet = { rules: [], atRules: [], frames: [], keyframes: new Set(), stray: [] };
  let order = 0;
  const walk = (text, within, frameOf) => {
    let i = 0;
    while (i < text.length) {
      const next = text.slice(i).search(/[{};]/);
      if (next === -1) {
        if (text.slice(i).trim()) sheet.stray.push(text.slice(i).trim());
        return;
      }
      const at = i + next;
      const prelude = text.slice(i, at).trim();
      if (text[at] !== '{') {
        if (prelude.startsWith('@')) sheet.atRules.push({ name: atName(prelude), prelude });
        else if (prelude || text[at] === '}') sheet.stray.push(prelude + text[at]);
        i = at + 1;
        continue;
      }
      const end = closing(text, at);
      const body = text.slice(at + 1, end);
      order += 1;
      if (frameOf) sheet.frames.push({ keyframes: frameOf, at: prelude, declarations: declarations(body) });
      else if (prelude.startsWith('@')) {
        const name = atName(prelude);
        sheet.atRules.push({ name, prelude, order });
        if (name.endsWith('keyframes')) {
          const called = prelude.replace(/^@[\w-]+/, '').trim();
          sheet.keyframes.add(called);
          walk(body, within, called);
        } else walk(body, [...within, prelude.replace(/\s+/g, '').toLowerCase()], null);
      } else {
        const selectors = split(prelude, ',').map(selectorText);
        sheet.rules.push({ selectors, body, declarations: declarations(body), within, order });
      }
      i = end + 1;
    }
  };
  walk(css, [], null);
  return sheet;
}

function bubble() {
  assert.ok(existsSync(FILE), 'site/refer/bubble.css is missing');
  return readFileSync(FILE, 'utf8');
}
function sheet() {
  const s = read(clean(bubble()));
  assert.ok(s.rules.length > 0, 'bubble.css has no rules yet: RB-2 builds it');
  return s;
}
const top = (s, selector) => s.rules.filter((r) => r.within.length === 0 && r.selectors.includes(selector));
/** The value the last declaration of `prop` in these rules gives, or undefined. */
const value = (rules, prop) => rules.flatMap((r) => r.declarations).filter((d) => d.prop === prop).at(-1)?.value;
const everyDeclaration = (s) => [...s.rules.flatMap((r) => r.declarations.map((d) => ({ ...d, rule: r }))),
  ...s.frames.flatMap((f) => f.declarations.map((d) => ({ ...d, frame: f })))];
/** A value with its custom property names and rfb- names taken out, and every function call as F. */
const plain = (v) => v.replace(/--[\w-]+/g, ' ').replace(/(?<![\w-])rfb-[\w-]+/g, ' ');
function flat(v) {
  let s = v;
  while (/\([^()]*\)/.test(s)) s = s.replace(/[\w-]*\([^()]*\)/g, 'F');
  return s;
}

const SCOPED = /^\.rfb(?:-[\w-]+)?(?![\w-])/;
const TRIPLES = new Set(['2,5,13', '7,16,39', '12,26,61', '31,79,184', '61,123,255', '98,160,255', '148,195,255',
  '207,227,255', '234,243,255', '238,244,255', '179,196,226', '125,144,182', '90,108,146', '220,235,255', '143,192,255',
  '0,0,0', '255,255,255', '235,244,255', '160,200,255', '10,22,52', '10,24,58', '120,170,255']);
const NAMED = new Set(('aliceblue antiquewhite aqua aquamarine azure beige bisque black blanchedalmond blue blueviolet '
  + 'brown burlywood cadetblue chartreuse chocolate coral cornflowerblue cornsilk crimson cyan darkblue darkcyan '
  + 'darkgoldenrod darkgray darkgreen darkgrey darkkhaki darkmagenta darkolivegreen darkorange darkorchid darkred '
  + 'darksalmon darkseagreen darkslateblue darkslategray darkslategrey darkturquoise darkviolet deeppink deepskyblue '
  + 'dimgray dimgrey dodgerblue firebrick floralwhite forestgreen fuchsia gainsboro ghostwhite gold goldenrod gray '
  + 'green greenyellow grey honeydew hotpink indianred indigo ivory khaki lavender lavenderblush lawngreen '
  + 'lemonchiffon lightblue lightcoral lightcyan lightgoldenrodyellow lightgray lightgreen lightgrey lightpink '
  + 'lightsalmon lightseagreen lightskyblue lightslategray lightslategrey lightsteelblue lightyellow lime limegreen '
  + 'linen magenta maroon mediumaquamarine mediumblue mediumorchid mediumpurple mediumseagreen mediumslateblue '
  + 'mediumspringgreen mediumturquoise mediumvioletred midnightblue mintcream mistyrose moccasin navajowhite navy '
  + 'oldlace olive olivedrab orange orangered orchid palegoldenrod palegreen paleturquoise palevioletred papayawhip '
  + 'peachpuff peru pink plum powderblue purple rebeccapurple red rosybrown royalblue saddlebrown salmon sandybrown '
  + 'seagreen seashell sienna silver skyblue slateblue slategray slategrey snow springgreen steelblue tan teal '
  + 'thistle tomato turquoise violet wheat white whitesmoke yellow yellowgreen accentcolor accentcolortext activetext '
  + 'buttonborder buttonface buttontext canvas canvastext field fieldtext graytext highlight highlighttext linktext '
  + 'mark marktext selecteditem selecteditemtext visitedtext').split(' '));
const RGB = /^rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*(?:,\s*[\d.]+%?\s*)?\)/i;
const COLOUR_FUNCTIONS = new Set(['hsl', 'hsla', 'hwb', 'lab', 'lch', 'oklab', 'oklch', 'color', 'color-mix',
  'light-dark', 'device-cmyk', 'contrast-color']);
const UNITS = new Set(['em', '%', 'deg', 'turn', 's', 'ms', 'fr']);
const MOVES = new Set(['opacity', 'transform', 'filter']);
const TIMING = new Set(['ease', 'linear', 'ease-in', 'ease-out', 'ease-in-out', 'step-start', 'step-end', 'F']);
const ANIMATION_WORDS = new Set([...TIMING, 'normal', 'reverse', 'alternate', 'alternate-reverse', 'none', 'forwards',
  'backwards', 'both', 'running', 'paused']);
const REDUCED = '@media(prefers-reduced-motion:reduce)';

test('K1: every selector starts with .rfb or a .rfb- class, and a sibling step lands on one too', () => {
  for (const rule of sheet().rules) {
    for (const selector of rule.selectors) {
      assert.match(selector, SCOPED, `"${selector}" does not start with .rfb or .rfb-…`);
      let depth = 0;
      for (let i = 0; i < selector.length; i += 1) {
        if ('(['.includes(selector[i])) depth += 1;
        else if (')]'.includes(selector[i])) depth -= 1;
        else if (depth === 0 && '+~'.includes(selector[i])) {
          const next = selector.slice(i + 1).trim();
          assert.match(next, SCOPED, `"${selector}": after ${selector[i]} it leaves the bubble`);
        }
      }
    }
  }
});

test('K2: only @keyframes, @media and @supports; rfb- keyframes; nothing loaded, forced, escaped or nested', () => {
  const css = clean(bubble());
  const s = sheet();
  for (const a of s.atRules) {
    assert.ok(['keyframes', 'media', 'supports'].includes(a.name), `@${a.name} is not allowed`);
  }
  for (const name of s.keyframes) assert.match(name, /^rfb-[\w-]+$/, `@keyframes ${name}`);
  const loads = /\b(?:url|src|image|image-set|cross-fade|element|paint)\s*\(/i;
  assert.doesNotMatch(css, loads, 'the bubble loads nothing of its own');
  assert.doesNotMatch(css, /!\s*important/i);
  assert.ok(!css.includes('\\'), 'no escape outside a string');
  for (const r of s.rules) assert.ok(!r.body.includes('{'), `${r.selectors.join(', ')}: a rule inside a rule`);
  assert.deepEqual(s.stray, [], 'text that is neither a rule nor an at-rule');
});

test('K3: colours only from the kit: tokens, listed rgb() triples, transparent, currentColor, inherit', () => {
  const tokens = new Set([...clean(readFileSync(TOKENS, 'utf8')).matchAll(/(--hv-[\w-]+)\s*:/g)].map((m) => m[1]));
  for (const d of everyDeclaration(sheet())) {
    const where = `${d.name}: ${d.value}`;
    if (d.name.startsWith('--')) assert.match(d.name, /^--rfb-[\w-]+$/, `${where}: its own properties are --rfb-`);
    for (const m of d.value.matchAll(/var\(\s*(--[\w-]+)/g)) {
      assert.ok(tokens.has(m[1]) || m[1].startsWith('--rfb-'), `${where}: ${m[1]} is not a kit token`);
    }
    assert.ok(!d.value.includes('#'), `${where}: no hex colour`);
    for (const m of d.value.matchAll(/([\w-]+)\(/g)) {
      assert.ok(!COLOUR_FUNCTIONS.has(m[1].toLowerCase()), `${where}: ${m[1]}() is not allowed`);
    }
    assert.doesNotMatch(d.value, /(?:hue-rotate|invert)\s*\(/i, `${where}: a filter that changes the colours`);
    for (const m of d.value.matchAll(/\brgba?\(/gi)) {
      const call = RGB.exec(d.value.slice(m.index));
      assert.ok(call, `${where}: rgb() and rgba() are written with commas and whole numbers`);
      const triple = `${call[1]},${call[2]},${call[3]}`;
      assert.ok(TRIPLES.has(triple), `${where}: ${triple} is not a listed triple`);
    }
    for (const m of plain(d.value).matchAll(/(?<![\w-])([a-z][a-z-]*)(?![\w(-])/gi)) {
      assert.ok(!NAMED.has(m[1].toLowerCase()), `${where}: ${m[1]} is a colour name`);
    }
  }
});

test('K4: em, % or 0; px only for 1px hairlines and the one font-size: 16px on .rfb', () => {
  const s = sheet();
  const sixteen = (d) => d.rule && d.prop === 'font-size' && d.value === '16px' && d.rule.within.length === 0
    && d.rule.selectors.length === 1 && d.rule.selectors[0] === '.rfb';
  for (const d of everyDeclaration(s)) {
    if (sixteen(d)) continue;
    for (const m of plain(d.value).matchAll(/(?<![\w.-])(-?(?:\d*\.)?\d+(?:e[+-]?\d+)?)([a-z]+|%)?/gi)) {
      if (!m[2]) continue;
      const unit = m[2].toLowerCase();
      const ok = UNITS.has(unit) || (unit === 'px' && (m[1] === '1' || m[1] === '-1'));
      assert.ok(ok, `${d.name}: ${d.value}: ${m[0]} is not allowed`);
      assert.ok(!(unit === 'em' && Number(m[1]) === 0), `${d.name}: ${d.value}: a zero length is written 0`);
    }
  }
  assert.equal(everyDeclaration(s).filter(sixteen).length, 1, '.rfb sets font-size: 16px once');
});

test('K5: keyframes and transitions move only opacity, transform and filter', () => {
  const s = sheet();
  for (const f of s.frames) {
    for (const d of f.declarations) {
      const ok = MOVES.has(d.prop) || d.prop === 'animation-timing-function';
      assert.ok(ok, `@keyframes ${f.keyframes} ${f.at}: ${d.prop}`);
    }
  }
  for (const d of everyDeclaration(s)) {
    const longhand = ['transition-property', 'transition-duration'].includes(d.prop);
    assert.ok(!longhand, `${d.prop} is written in the transition shorthand`);
    if (d.prop !== 'transition' || d.value === 'none') continue;
    for (const item of split(d.value, ',')) {
      const words = flat(item).split(/\s+/).filter((w) => /^[a-z-]+$/i.test(w) && !TIMING.has(w)
        && !['normal', 'allow-discrete'].includes(w.toLowerCase()));
      assert.equal(words.length, 1, `transition: ${item} names one property`);
      assert.ok(MOVES.has(words[0]), `transition: ${item}`);
    }
  }
});

test('K5: every animation names a keyframes of the file and lasts as long as it may', () => {
  const s = sheet();
  for (const d of everyDeclaration(s)) {
    if (/^animation-(?:name|duration|iteration-count|timeline|range|range-start|range-end|composition)$/.test(d.prop)) {
      assert.fail(`${d.prop} is written in the animation shorthand`);
    }
    if (d.prop !== 'animation' || d.value === 'none') continue;
    for (const item of split(d.value, ',')) {
      const words = flat(item).split(/\s+/);
      const times = words.filter((w) => /^(?:\d*\.)?\d+m?s$/.test(w));
      const counts = words.filter((w) => w === 'infinite' || /^(?:\d*\.)?\d+$/.test(w));
      const names = words.filter((w) => !times.includes(w) && !counts.includes(w) && !ANIMATION_WORDS.has(w));
      assert.equal(names.length, 1, `animation: ${item} names one @keyframes`);
      assert.ok(s.keyframes.has(names[0]), `animation: ${item}: no @keyframes ${names[0]} in the file`);
      assert.ok(times.length > 0, `animation: ${item} has a duration`);
      const ms = times[0].endsWith('ms') ? Number.parseFloat(times[0]) : Number.parseFloat(times[0]) * 1000;
      assert.ok(counts.length === 0 || counts[0] === 'infinite' || Number(counts[0]) === 1, `animation: ${item}`);
      if (counts[0] === 'infinite') assert.ok(ms >= 3000 && ms <= 8000, `animation: ${item}: 3 to 8 seconds`);
      else assert.ok(ms >= 120 && ms <= 800, `animation: ${item}: 120 to 800 milliseconds`);
    }
  }
});

/** The last compound of a selector: what follows its last combinator outside brackets. */
function lastPart(selector) {
  let depth = 0;
  let from = 0;
  for (let i = 0; i < selector.length; i += 1) {
    if ('(['.includes(selector[i])) depth += 1;
    else if (')]'.includes(selector[i])) depth -= 1;
    else if (depth === 0 && ' >+~'.includes(selector[i])) from = i + 1;
  }
  return selector.slice(from);
}
const ANSWER = /\[\s*data-copy\s*=\s*(["']?)(?:done|failed)\1\s*\]/;
const PSEUDO_ELEMENT = /::|:(?:before|after|first-line|first-letter)(?![\w-])/i;
/** K5d: the last part has [data-copy="done"] or [data-copy="failed"] (outside :not()) and no pseudo-element. */
const answers = (selector) => {
  const last = lastPart(selector);
  return !PSEUDO_ELEMENT.test(last) && ANSWER.test(last.replace(/:not\([^()]*\)/g, ''));
};

test('K5d: the swell and the nudge are added to M4\'s arrival, never put in its place (M8)', () => {
  const s = sheet();
  const moving = (r) => {
    const v = value([r], 'animation');
    return v === undefined || v === 'none' ? undefined : v;
  };
  const named = (v) => split(v, ',').flatMap((item) => flat(item).split(/\s+/).filter((w) => s.keyframes.has(w)));
  const elsewhere = new Set(s.rules.filter((r) => !r.selectors.some(answers) && moving(r))
    .flatMap((r) => named(moving(r))));
  for (const r of s.rules.filter((x) => x.selectors.some(answers) && moving(x))) {
    const where = `${r.selectors.join(', ')} { animation: ${moving(r)} }`;
    assert.ok(split(moving(r), ',').length >= 2, `${where}: M4's arrival, then the answer`);
    assert.ok(named(moving(r)).some((n) => elsewhere.has(n)), `${where}: one of them is M4's arrival`);
  }
});

test('K6: with reduced motion, nothing moves', () => {
  const s = sheet();
  const inside = s.rules.filter((r) => r.within.includes(REDUCED));
  assert.ok(inside.length > 0, 'an @media (prefers-reduced-motion: reduce) block');
  const stops = (selector, prop) => inside.some((r) => r.selectors.includes(selector) && value([r], prop) === 'none');
  for (const selector of ['.rfb', '.rfb *']) {
    for (const prop of ['animation', 'transition']) assert.ok(stops(selector, prop), `${selector} { ${prop}: none }`);
  }
  for (const r of s.rules.filter((x) => !x.within.includes(REDUCED))) {
    for (const prop of ['animation', 'transition']) {
      const v = value([r], prop);
      if (v === undefined || v === 'none') continue;
      for (const selector of r.selectors) {
        const later = inside.some((i) => i.order > r.order && i.selectors.includes(selector)
          && value([i], prop) === 'none');
        assert.ok(later, `${selector} has ${prop}; the reduced motion block (after it) sets ${prop}: none for it`);
      }
    }
  }
});

test('K7: the bubble and the Copy button are big enough to press, and show their focus', () => {
  const s = sheet();
  for (const selector of ['.rfb-say', '.rfb-copy']) {
    const rules = s.rules.filter((r) => r.within.length === 0 && r.selectors.includes(selector));
    const size = /^((?:\d*\.)?\d+)em$/.exec(value(rules, 'font-size') ?? '');
    const tall = /^((?:\d*\.)?\d+)em$/.exec(value(rules, 'min-height') ?? '');
    assert.ok(size && tall, `${selector}: font-size and min-height in em`);
    assert.ok(Number(size[1]) * Number(tall[1]) >= 2.75, `${selector}: ${size[0]} × ${tall[0]} is under 2.75em`);
    const outline = value(top(s, `${selector}:focus-visible`), 'outline');
    const unseen = (o) => o.split(/\s+/).some((w) => ['0', 'none', 'hidden'].includes(w.toLowerCase()));
    assert.ok(outline && !unseen(outline), `${selector}:focus-visible { outline: ${outline} }`);
  }
});

test('K7: no fixed position, and a panel given a display still hides', () => {
  const s = sheet();
  for (const d of everyDeclaration(s).filter((x) => x.prop === 'position')) {
    assert.match(d.value, /^[a-z-]+$/, `position: ${d.value} is written out`);
    assert.notEqual(d.value, 'fixed', 'position: fixed');
  }
  const shows = s.rules.some((r) => value([r], 'display') !== undefined
    && r.selectors.some((x) => x.includes('.rfb-panel') && !x.includes('[hidden]')));
  const hides = value(top(s, '.rfb-panel[hidden]'), 'display');
  if (shows) assert.equal(hides, 'none', '.rfb-panel[hidden] { display: none }');
});

test('K8: the layer lies over the stage at 16px, and the file is at most 9,000 bytes', () => {
  const layer = top(sheet(), '.rfb');
  assert.equal(value(layer, 'position'), 'absolute');
  assert.equal(value(layer, 'inset'), '0');
  assert.equal(value(layer, 'font-size'), '16px');
  const bytes = readFileSync(FILE).length;
  assert.ok(bytes <= 9000, `${bytes} bytes`);
});
