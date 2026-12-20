import { getLocale } from '../i18n/index.js';
import { PRIVACY_CONTACT_EMAIL, getPrivacyContent } from '../i18n/privacyContent.js';
import { clearAndAppend, el } from './dom.js';

// Splits "{email}" placeholders into text nodes + a mailto link.
function withEmail(text) {
  const parts = String(text).split('{email}');
  const nodes = [];
  parts.forEach((part, i) => {
    if (part) nodes.push(document.createTextNode(part));
    if (i < parts.length - 1) {
      nodes.push(el('a', { href: `mailto:${PRIVACY_CONTACT_EMAIL}`, text: PRIVACY_CONTACT_EMAIL }));
    }
  });
  return nodes;
}

export function mountPrivacyView(container, { rootClassTarget } = {}) {
  if (rootClassTarget) {
    rootClassTarget.classList.remove('mode-morning', 'mode-starlight');
    rootClassTarget.classList.add('mode-golden');
  }
  const content = getPrivacyContent(getLocale());

  const sections = content.sections.map((section) =>
    el('section', { className: 'privacy-section' },
      el('h2', { className: 'font-serif-display privacy-heading', text: section.heading }),
      ...(section.items ? [el('ul', { className: 'privacy-list' }, ...section.items.map((item) => el('li', {}, ...withEmail(item))))] : []),
      ...(section.paragraphs || []).map((p) => el('p', { className: 'privacy-text' }, ...withEmail(p)))
    )
  );

  clearAndAppend(
    container,
    el('article', { className: 'privacy-page glass-panel' },
      el('h1', { className: 'font-serif-display privacy-title', text: content.title }),
      el('p', { className: 'privacy-updated', text: content.updated }),
      el('p', { className: 'privacy-text privacy-intro', text: content.intro }),
      ...sections
    )
  );
  window.scrollTo?.(0, 0);
  return { dispose() {} };
}
