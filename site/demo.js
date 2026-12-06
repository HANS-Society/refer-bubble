// The fixture page (SPEC.md B4): the Factory's hero, and the bubble beside the robot once mount.js is built.
// No task changes this file.
import { mountReferBubble } from './refer/mount.js';

// @ada is invented, and so is her link (SPEC.md B4).
const ADA_LINK = 'https://app.joinhans.io/join?ref=ada0demo';
const stage = document.getElementById('stage');
const status = document.getElementById('status');
const who = [...document.querySelectorAll('[data-who]')];

/** The page's own Log in, as the Factory page draws it, handed to the bubble when no one is signed in. */
function logIn() {
  const a = document.createElement('a');
  a.className = 'hv-btn hv-btn-primary';
  a.href = '#log-in';
  a.textContent = 'Log in';
  a.addEventListener('click', (event) => {
    event.preventDefault();
    status.textContent = 'Log in opens here';
  });
  return a;
}

let bubble = null;
function show(signedIn) {
  for (const button of who) button.setAttribute('aria-pressed', String((button.dataset.who === 'in') === signedIn));
  status.textContent = '';
  if (bubble) bubble.destroy();
  bubble = mountReferBubble({ root: stage, link: signedIn ? ADA_LINK : null, login: signedIn ? null : logIn() });
}

try {
  show(true);
  for (const button of who) button.addEventListener('click', () => show(button.dataset.who === 'in'));
} catch (error) {
  if (!String(error && error.message).startsWith('not built yet')) throw error;
  const link = document.createElement('a');
  link.href = 'refer/sample.html';
  link.textContent = 'refer/sample.html';
  status.append('The bubble is not built yet. Until it is, ', link, ' shows it by hand.');
}
