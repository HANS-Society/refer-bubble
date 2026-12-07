// RB-1 builds this (tasks/RB-1.md). Keep the three exports as they are: the words are HANS's (SPEC.md W1).

/** The bubble's words (SPEC.md W1). The words, as written here, are the only words the bubble shows. */
export const REFER_WORDS = Object.freeze({
  say: 'Invite friends, earn',
  rate: '10%',
  line: 'Every UBAI bounty they claim earns you a 10% bonus, paid to your primary wallet after their reward is '
    + 'confirmed.',
  copy: 'Copy my link',
  copied: 'Copied.',
  failed: 'Selected. Copy it with ⌘C or Ctrl+C.',
});

const LINK = /^https:\/\/app\.joinhans\.io\/join\?ref=[a-z0-9]{8}$/;
const ID = /^rfb-[1-9][0-9]{0,5}$/;

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

/** The member's link, checked against its one form (SPEC.md L1 to L3): gives the link back, or throws. */
export function checkLink(link) {
  if (typeof link !== 'string') throw new TypeError('Invalid type for link');
  if (!LINK.test(link)) throw new RangeError('Invalid value for link');
  return link;
}

/** The bubble as one string of markup (SPEC.md W2 to W6). */
export function referMarkup(link, options) {
  if (link !== null && typeof link !== 'string') throw new TypeError('Invalid type for link');
  if (link !== null) checkLink(link);
  if (!isRecord(options)) throw new TypeError('Invalid type for options');
  const { id } = options;
  if (typeof id !== 'string') throw new TypeError('Invalid type for id');
  if (!ID.test(id)) throw new RangeError('Invalid value for id');
  const w = REFER_WORDS;
  const tail = '<span class="rfb-tail" aria-hidden="true"></span>';
  const action = link === null
    ? '<div class="rfb-login" data-slot="login"></div>'
    : `<code class="rfb-link">${link}</code>`
      + `<button class="rfb-copy hv-btn hv-btn-primary" type="button" aria-live="polite">${w.copy}</button>`;
  return `<div class="rfb" data-signed="${link === null ? 'out' : 'in'}" data-state="closed">`
    + `<button class="rfb-say hv-glass solid" type="button" aria-expanded="false" aria-controls="${id}">`
    + `${w.say} <b>${w.rate}</b>${tail}</button>`
    + `<div class="rfb-panel hv-glass solid" id="${id}" hidden>${tail}<p class="rfb-line">${w.line}</p>${action}</div>`
    + '</div>';
}
