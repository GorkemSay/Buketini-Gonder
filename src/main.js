import './styles/base.css';
import { getLocale, t } from './i18n/index.js';

function createTextElement(tag, className, text) {
  const element = document.createElement(tag);
  if (className) {
    element.className = className;
  }
  if (text !== undefined) {
    element.textContent = text;
  }
  return element;
}

function mountScaffold() {
  const root = document.getElementById('app');
  if (!root) {
    return;
  }

  document.documentElement.lang = getLocale();
  document.title = t('meta.title');

  const shell = createTextElement('main', 'scaffold-shell');
  const card = createTextElement('section', 'scaffold-card');
  card.setAttribute('aria-label', t('brand.conservatory'));

  const eyebrow = createTextElement('p', 'scaffold-eyebrow', t('brand.name'));
  const title = createTextElement('h1', 'scaffold-title', t('scaffold.title'));
  const description = createTextElement('p', 'scaffold-subtitle', t('scaffold.description'));
  const badge = createTextElement('span', 'scaffold-meta', t('scaffold.statusBadge'));

  card.append(eyebrow, title, description, badge);
  shell.append(card);
  root.replaceChildren(shell);
}

mountScaffold();
