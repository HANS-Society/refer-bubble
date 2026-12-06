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

/** The member's link, checked against its one form (SPEC.md L1 to L3): gives the link back, or throws. */
export function checkLink(link) {
  throw new Error(`not built yet: ${typeof link}`);
}

/** The bubble as one string of markup (SPEC.md W2 to W6). */
export function referMarkup(link, options) {
  throw new Error(`not built yet: ${typeof link}, ${typeof options}`);
}
