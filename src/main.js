import './styles/base.css';
import './styles/builder.css';
import { getLocale, t } from './i18n/index.js';
import { el } from './ui/dom.js';
import { mountCustomBuilderView } from './ui/customBuilderView.js';

function mountApp() {
  const root = document.getElementById('app');
  if (!root) return;

  document.documentElement.lang = getLocale();
  document.title = t('meta.title');

  const shell = el('div', { className: 'conservatory-root mode-golden' });
  const header = el(
    'header',
    { className: 'site-header' },
    el(
      'div',
      { className: 'header-inner' },
      el(
        'div',
        { className: 'brand-lockup' },
        el('span', { className: 'site-title font-serif-display', text: t('brand.name') }),
        el('span', { className: 'site-dedication', text: t('brand.conservatory') })
      )
    )
  );
  const main = el('main');
  shell.append(header, main);
  root.replaceChildren(shell);

  mountCustomBuilderView(main, { rootClassTarget: shell });
}

mountApp();
