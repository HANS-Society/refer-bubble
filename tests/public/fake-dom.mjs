// The stand-in page (SPEC.md N2): a small document and window with exactly the DOM that mount.js may use, and a
// stage the tests drive (presses, keys, focus, the clock, the clipboard and its answers). HANS supplies it; no task
// changes it. Its objects take no other property: writing one that N2 does not list throws a TypeError, and reading
// one gives undefined.

const VOID = new Set(['img', 'input', 'br', 'hr', 'meta', 'link', 'source']);
const FOCUSABLE = new Set(['button', 'a', 'input', 'textarea', 'select']);
const REDUCED = '(prefers-reduced-motion: reduce)';
const inner = new WeakMap(); // element -> { stage, name, attrs: [[name, value]], kids, parent }
const heard = new WeakMap(); // document or element -> [{ type, listener, capture }]

function fail(what) {
  throw new TypeError(`the stand-in page has no ${what} (SPEC.md N2 lists what mount.js may use)`);
}

/** One compound selector: a tag name, .class, [name] and [name="value"] parts, nothing else. */
function parseSelector(selector) {
  const parts = [];
  const re = /([a-z][a-z0-9-]*)|\.([\w-]+)|\[([\w-]+)(?:="([^"]*)")?\]/gy;
  let at = 0;
  while (at < String(selector).length) {
    re.lastIndex = at;
    const m = re.exec(selector);
    if (!m) fail(`selector like ${JSON.stringify(selector)}`);
    at = re.lastIndex;
    if (m[1]) parts.push((e) => inner.get(e).name === m[1]);
    else if (m[2]) parts.push((e) => (e.getAttribute('class') ?? '').split(/\s+/).includes(m[2]));
    else parts.push((e) => (m[4] === undefined ? e.hasAttribute(m[3]) : e.getAttribute(m[3]) === m[4]));
  }
  if (!parts.length) fail('empty selector');
  return (e) => parts.every((p) => p(e));
}

const dataName = (key) => `data-${String(key).replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}`;
const capturing = (options) => options === true || Boolean(options?.capture);

/** Reading a property the stand-in does not have gives undefined; writing one throws (Object.preventExtensions). */
class Listening {
  constructor(stage) {
    heard.set(this, []);
    stage.targets.push(this);
  }
  addEventListener(type, listener, options) {
    const list = heard.get(this);
    const capture = capturing(options);
    if (!list.some((l) => l.type === type && l.listener === listener && l.capture === capture)) {
      list.push({ type, listener, capture });
    }
  }
  removeEventListener(type, listener, options) {
    const capture = capturing(options);
    const same = (l) => l.type === type && l.listener === listener && l.capture === capture;
    heard.set(this, heard.get(this).filter((l) => !same(l)));
  }
}

class FakeElement extends Listening {
  constructor(stage, name) {
    super(stage);
    inner.set(this, { stage, name: String(name).toLowerCase(), attrs: [], kids: [], parent: null });
    const dataset = new Proxy({}, {
      get: (t, key) => (typeof key === 'symbol' ? undefined : this.getAttribute(dataName(key)) ?? undefined),
      set: (t, key, value) => { this.setAttribute(dataName(key), value); return true; },
      deleteProperty: (t, key) => { this.removeAttribute(dataName(key)); return true; },
    });
    Object.defineProperty(this, 'dataset', { value: dataset });
    Object.preventExtensions(this);
  }

  get tagName() { return inner.get(this).name.toUpperCase(); }
  get parentElement() { return inner.get(this).parent; }
  get children() { return inner.get(this).kids.filter((k) => k instanceof FakeElement); }
  get hidden() { return this.hasAttribute('hidden'); }
  set hidden(on) { if (on) this.setAttribute('hidden', ''); else this.removeAttribute('hidden'); }

  #find(name) { return inner.get(this).attrs.find(([k]) => k.toLowerCase() === String(name).toLowerCase()); }
  getAttribute(name) { return this.#find(name)?.[1] ?? null; }
  hasAttribute(name) { return Boolean(this.#find(name)); }
  setAttribute(name, value) {
    const found = this.#find(name);
    if (found) found[1] = String(value);
    else inner.get(this).attrs.push([String(name), String(value)]);
  }
  removeAttribute(name) {
    const me = inner.get(this);
    me.attrs = me.attrs.filter(([k]) => k.toLowerCase() !== String(name).toLowerCase());
  }

  appendChild(child) {
    if (!(child instanceof FakeElement)) fail('appendChild of anything but an element');
    if (child.contains(this)) fail('appendChild of an element into itself');
    child.remove();
    inner.get(child).parent = this;
    inner.get(this).kids.push(child);
    return child;
  }
  /** Takes the element out of the page. Focus inside it goes to nothing, as in a browser, with no event. */
  remove() {
    const me = inner.get(this);
    if (me.stage.active && this.contains(me.stage.active)) me.stage.active = null;
    if (me.parent) {
      const p = inner.get(me.parent);
      p.kids = p.kids.filter((k) => k !== this);
    }
    me.parent = null;
  }
  contains(node) {
    for (let e = node; e instanceof FakeElement; e = e.parentElement) if (e === this) return true;
    return false;
  }
  closest(selector) {
    const match = parseSelector(selector);
    for (let e = this; e; e = e.parentElement) if (match(e)) return e;
    return null;
  }
  querySelector(selector) {
    const match = parseSelector(selector);
    const walk = (e) => {
      for (const k of e.children) {
        if (match(k)) return k;
        const found = walk(k);
        if (found) return found;
      }
      return null;
    };
    return walk(this);
  }
  /** Takes the focus when it can (a button, a link, a field, or an element with a tabindex) and is on the page. */
  focus() { inner.get(this).stage.moveFocus(this); }
  /** Records the call: the stand-in has no scrolling. */
  scrollIntoView(options) {
    const me = inner.get(this);
    me.stage.scrolls.push({ element: this, options: options === undefined ? undefined : { ...options } });
  }

  get textContent() {
    const text = (node) => (node instanceof FakeElement ? inner.get(node).kids.map(text).join('') : node.text);
    return text(this);
  }
  set textContent(words) {
    const me = inner.get(this);
    for (const k of me.kids) if (k instanceof FakeElement) inner.get(k).parent = null;
    me.kids = String(words) === '' ? [] : [{ text: String(words) }];
  }
  get innerHTML() { return inner.get(this).kids.map(serialize).join(''); }
  set innerHTML(markup) {
    const me = inner.get(this);
    for (const k of me.kids) if (k instanceof FakeElement) inner.get(k).parent = null;
    me.kids = parse(me.stage, String(markup), this);
    me.stage.writes.push(String(markup));
  }
}

function serialize(node) {
  if (!(node instanceof FakeElement)) return node.text;
  const me = inner.get(node);
  const attrs = me.attrs.map(([k, v]) => (v === '' && k === 'hidden' ? ` ${k}` : ` ${k}="${v}"`)).join('');
  if (VOID.has(me.name)) return `<${me.name}${attrs}>`;
  return `<${me.name}${attrs}>${me.kids.map(serialize).join('')}</${me.name}>`;
}

/** Markup as RB-1 writes it: tags with name="value" or bare attributes, text, and void elements. */
function parse(stage, markup, into) {
  const top = [];
  const open = [{ element: into, kids: top }];
  const re = /<\/([a-z][\w-]*)>|<([a-z][\w-]*)((?:\s+[\w:-]+(?:="[^"]*")?)*)\s*>|([^<]+)/giy;
  let at = 0;
  while (at < markup.length) {
    re.lastIndex = at;
    const m = re.exec(markup);
    if (!m) fail(`markup it can read at ${JSON.stringify(markup.slice(at, at + 30))}`);
    at = re.lastIndex;
    const here = open[open.length - 1];
    if (m[4] !== undefined) here.kids.push({ text: m[4] });
    else if (m[1]) {
      const stray = open.length < 2 || inner.get(here.element).name !== m[1].toLowerCase();
      if (stray) fail(`markup with a stray </${m[1]}>`);
      open.pop();
    } else {
      const e = new FakeElement(stage, m[2]);
      for (const a of m[3].matchAll(/([\w:-]+)(?:="([^"]*)")?/g)) e.setAttribute(a[1], a[2] ?? '');
      inner.get(e).parent = here.element;
      here.kids.push(e);
      if (!VOID.has(m[2].toLowerCase())) open.push({ element: e, kids: inner.get(e).kids });
    }
  }
  if (open.length > 1) fail('markup with an element left open');
  return top;
}

const focusable = (e) => e instanceof FakeElement && (FOCUSABLE.has(inner.get(e).name) || e.hasAttribute('tabindex'));

/** What the tests drive. One per page; makeStage gives it with its document and window. */
class Stage {
  constructor() {
    this.now = 0;
    this.timers = new Map();
    this.nextTimer = 1;
    this.targets = [];
    this.writes = [];
    this.scrolls = [];
    this.reduced = false;
    /** 'ok' (writeText resolves), 'refuse' (it rejects), 'throw' (it throws), 'missing' (no clipboard) or
        'hold' (its answer waits until answer() gives it). */
    this.clipboard = 'ok';
    /** The answers on their way, oldest first, when the clipboard holds them. */
    this.held = [];
    /** The text the last writeText that resolved put on the clipboard, or null. */
    this.copied = null;
    /** How many times writeText was called, and with what. */
    this.writeCalls = [];
    /** The element whose text was selected last, or null. */
    this.selected = null;
    this.active = null;
    this.document = null;
    this.window = null;
    this.body = null;
  }

  #pathOf(target) {
    if (target === this.document) return [this.document];
    const path = [];
    for (let e = target; e; e = e.parentElement) path.push(e);
    return path[path.length - 1] === this.body ? [...path, this.document] : path;
  }
  /** Fires an event at `target` as a browser does: capture from the top, then bubbling back up. */
  dispatch(target, type, init = {}, bubbles = true) {
    let stopped = false;
    const event = {
      type, target, currentTarget: null, defaultPrevented: false, ...init,
      preventDefault() { event.defaultPrevented = true; },
      stopPropagation() { stopped = true; },
    };
    const call = (node, capture) => {
      for (const l of [...heard.get(node)]) {
        if (l.type !== type || l.capture !== capture || !heard.get(node).includes(l)) continue;
        event.currentTarget = node;
        l.listener.call(node, event);
      }
    };
    const path = this.#pathOf(target);
    for (let i = path.length - 1; i > 0 && !stopped; i -= 1) call(path[i], true);
    if (!stopped) call(path[0], true);
    if (!stopped) call(path[0], false);
    for (let i = 1; bubbles && i < path.length && !stopped; i += 1) call(path[i], false);
    event.currentTarget = null;
    return event;
  }
  /** Moves the focus to `to` (null: to nothing), with focusout and focusin. An element that cannot take it, or that
      is not on the page, leaves the focus where it was. */
  moveFocus(to) {
    if (to !== null && (!focusable(to) || !this.body.contains(to))) return;
    const from = this.active;
    if (from === to) return;
    if (from) this.dispatch(from, 'focusout', { relatedTarget: to });
    this.active = to;
    if (to) this.dispatch(to, 'focusin', { relatedTarget: from });
  }

  /** A click on `target` (what a browser sends after a press, and for Enter or Space on a button). */
  click(target) { return { defaultPrevented: this.dispatch(target, 'click').defaultPrevented }; }
  /** The pointer goes down on `target` (the document itself: on no element); the focus moves as a browser moves it:
      to the closest element that can take it, or to nothing. */
  pointerDown(target) {
    const event = this.dispatch(target, 'pointerdown', { pointerType: 'mouse' });
    if (!event.defaultPrevented) {
      let to = null;
      const start = target === this.document ? null : target;
      for (let e = start; e; e = e.parentElement) if (focusable(e)) { to = e; break; }
      this.moveFocus(to);
    }
    return { defaultPrevented: event.defaultPrevented };
  }
  /** A whole press with the pointer: down, the focus, then the click. */
  press(target) {
    const down = this.pointerDown(target);
    const up = this.click(target);
    return { defaultPrevented: down.defaultPrevented || up.defaultPrevented };
  }
  /** A key pressed where the focus is (on the document when nothing has it). Enter and Space on a button that are
      not prevented become a click on it, as in a browser. */
  key(key) {
    const target = this.active ?? this.document;
    const event = this.dispatch(target, 'keydown', { key });
    const button = target !== this.document && inner.get(target).name === 'button';
    if (!event.defaultPrevented && button && (key === 'Enter' || key === ' ')) this.dispatch(target, 'click');
    return { defaultPrevented: event.defaultPrevented };
  }
  /** Tab or Shift+Tab: the focus moves to `to`, as the browser would choose it. */
  tab(to) { this.moveFocus(to); }
  /** Moves the clock on by `ms`, running each timer when its time comes. */
  advance(ms) {
    const end = this.now + ms;
    for (;;) {
      const due = [...this.timers.values()].filter((t) => t.at <= end).sort((a, b) => a.at - b.at || a.id - b.id)[0];
      if (!due) break;
      this.timers.delete(due.id);
      this.now = Math.max(this.now, due.at);
      due.callback();
    }
    this.now = end;
  }
  /** Gives the held answer to the writeText asked `which` (0: the oldest still waiting): 'ok' or 'refuse'. */
  answer(how = 'ok', which = 0) {
    const [held] = this.held.splice(which, 1);
    if (!held) throw new RangeError('the clipboard holds no such answer');
    if (how === 'ok') {
      this.copied = held.text;
      held.resolve();
    } else held.reject(new Error('the clipboard refused'));
  }
  /** Lets every answer already on its way arrive (the clipboard's promises). */
  async settle() {
    for (let i = 0; i < 4; i += 1) await new Promise((resolve) => { setImmediate(resolve); });
  }
  listenerCount() { return this.targets.reduce((n, t) => n + heard.get(t).length, 0); }
  timerCount() { return this.timers.size; }
  /** Every element under `root` that matches the selector, in page order. */
  all(root, selector) {
    const match = parseSelector(selector);
    const out = [];
    const walk = (e) => {
      for (const k of e.children) {
        if (match(k)) out.push(k);
        walk(k);
      }
    };
    walk(root);
    return out;
  }
  /** The element and everything in it, as markup. */
  html(element) { return serialize(element); }
  /** A short name for an element: its tag and classes, `button.rfb-say`. */
  label(element) {
    if (!(element instanceof FakeElement)) return null;
    const classes = (element.getAttribute('class') ?? '').split(/\s+/).filter(Boolean);
    return [inner.get(element).name, ...classes].join('.');
  }
  /** What a test may want to know at once, as plain data. */
  snapshot(root) {
    return {
      html: root ? serialize(root) : null,
      active: this.label(this.active),
      copied: this.copied,
      writeCalls: [...this.writeCalls],
      selected: this.label(this.selected),
      scrolls: this.scrolls.map((s) => ({ element: this.label(s.element), options: s.options })),
      writes: [...this.writes],
      timers: this.timerCount(),
      listeners: this.listenerCount(),
    };
  }
}

/** A fresh page: { document, window, stage }. */
export function makeStage({ reduced = false, clipboard = 'ok' } = {}) {
  const stage = new Stage();
  stage.reduced = reduced;
  stage.clipboard = clipboard;
  const document = new (class FakeDocument extends Listening {
    createElement(name) { return new FakeElement(stage, name); }
    getElementById(id) {
      const walk = (e) => {
        for (const k of e.children) {
          if (k.getAttribute('id') === String(id)) return k;
          const found = walk(k);
          if (found) return found;
        }
        return null;
      };
      return walk(stage.body);
    }
    get activeElement() { return stage.active ?? stage.body; }
  })(stage);
  const body = new FakeElement(stage, 'body');
  Object.defineProperty(document, 'body', { value: body });
  Object.preventExtensions(document);
  const board = Object.freeze({
    writeText(text) {
      stage.writeCalls.push(String(text));
      if (stage.clipboard === 'throw') throw new Error('the clipboard is not allowed here');
      if (stage.clipboard === 'refuse') return Promise.reject(new Error('the clipboard refused'));
      if (stage.clipboard === 'hold') {
        return new Promise((resolve, reject) => { stage.held.push({ text: String(text), resolve, reject }); });
      }
      stage.copied = String(text);
      return Promise.resolve();
    },
  });
  const navigator = new Proxy(Object.freeze({}), {
    get: (t, key) => (key === 'clipboard' && stage.clipboard !== 'missing' ? board : undefined),
    set: (t, key) => fail(`navigator.${String(key)} to write`),
  });
  const selection = Object.freeze({
    selectAllChildren(node) {
      if (!(node instanceof FakeElement)) fail('selection of anything but an element');
      stage.selected = node;
    },
  });
  const window = new (class FakeWindow {
    get navigator() { return navigator; }
    matchMedia(query) { return Object.freeze({ media: String(query), matches: stage.reduced && query === REDUCED }); }
    setTimeout(callback, ms) {
      const id = stage.nextTimer;
      stage.nextTimer += 1;
      stage.timers.set(id, { at: stage.now + Math.max(0, Number(ms) || 0), callback, id });
      return id;
    }
    clearTimeout(id) { stage.timers.delete(id); }
    getSelection() { return selection; }
  })();
  Object.preventExtensions(window);
  Object.assign(stage, { document, window, body });
  return { document, window, stage };
}
