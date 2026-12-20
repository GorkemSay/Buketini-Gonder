import './styles/base.css';
import './styles/builder.css';
import './styles/shop.css';
import './styles/studio.css';
import './styles/recipient.css';
import { getLocale, t } from './i18n/index.js';
import { getCurrentRoute, navigate, onRouteChange } from './router.js';
import { getTray, onTrayChange } from './state/giftTray.js';
import { createCrestLogo } from './ui/crestLogo.js';
import { clearAndAppend, el } from './ui/dom.js';
import { mountLandingView } from './ui/landingView.js';
import { mountShopView } from './ui/shopView.js';
import { mountCustomBuilderView } from './ui/customBuilderView.js';
import { mountStudioView } from './ui/studioView.js';
import { mountRecipientView } from './ui/recipientView.js';

const NAV_ITEMS = [
  { routeName: 'shop', path: '/dukkan', labelKey: 'nav.shop' },
  { routeName: 'builder', path: '/tasarla', labelKey: 'nav.builder' },
  { routeName: 'studio', path: '/studyo', labelKey: 'nav.studio', showCount: true },
  { routeName: 'account', path: '/hesabim', labelKey: 'nav.account' }
];

function mountPlaceholder(container, titleKey, bodyKey) {
  clearAndAppend(
    container,
    el(
      'div',
      { className: 'page-container' },
      el(
        'section',
        { className: 'placeholder-card glass-panel' },
        el('h1', { className: 'font-serif-display shop-title', text: t(titleKey) }),
        el('p', { className: 'shop-subtitle', text: t(bodyKey) }),
        el('div', { className: 'landing-cta-row' },
          el('button', { type: 'button', className: 'btn-primary-action', text: t('nav.shop'), onClick: () => navigate('/dukkan') }),
          el('button', { type: 'button', className: 'btn-ghost-action', text: t('nav.builder'), onClick: () => navigate('/tasarla') })
        )
      )
    )
  );
  return { dispose() {} };
}

function mountApp() {
  const root = document.getElementById('app');
  if (!root) return;

  document.documentElement.lang = getLocale();
  document.title = t('meta.title');

  const countBadge = el('span', { className: 'nav-count-badge', text: String(getTray().length) });
  const navLinks = NAV_ITEMS.map((item) => {
    const link = el(
      'a',
      {
        href: item.path,
        className: 'nav-pill',
        dataset: { route: item.routeName },
        onClick: (e) => {
          e.preventDefault();
          navigate(item.path);
        }
      },
      el('span', { text: t(item.labelKey) }),
      item.showCount ? countBadge : null
    );
    return link;
  });

  const brandLink = el(
    'a',
    {
      href: '/',
      className: 'brand-link',
      onClick: (e) => {
        e.preventDefault();
        navigate('/');
      }
    },
    createCrestLogo({ size: 36 }),
    el('div', { className: 'brand-titles' },
      el('span', { className: 'site-title font-serif-display', text: t('brand.name') }),
      el('span', { className: 'site-dedication', text: t('brand.conservatory') })
    )
  );

  const shell = el('div', { className: 'conservatory-root mode-golden' });
  const header = el('header', { className: 'site-header' },
    el('div', { className: 'header-inner' },
      brandLink,
      el('nav', { className: 'header-nav', 'aria-label': t('brand.name') }, ...navLinks)
    )
  );
  const outlet = el('main');
  shell.append(header, outlet);
  root.replaceChildren(shell);

  let activeView = null;

  function renderRoute(route) {
    activeView?.dispose?.();
    activeView = null;
    header.hidden = route.name === 'gift';
    for (const link of navLinks) {
      if (link.dataset.route === route.name) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    }

    if (route.name === 'shop') {
      activeView = mountShopView(outlet, {
        initialFilter: route.query.filter || 'all',
        onNavigate: navigate,
        rootClassTarget: shell
      });
    } else if (route.name === 'builder') {
      activeView = mountCustomBuilderView(outlet, {
        onNavigate: navigate,
        rootClassTarget: shell
      });
    } else if (route.name === 'studio') {
      activeView = mountStudioView(outlet, { onNavigate: navigate, rootClassTarget: shell });
    } else if (route.name === 'account') {
      activeView = mountPlaceholder(outlet, 'routes.accountPlaceholderTitle', 'routes.accountPlaceholderBody');
    } else if (route.name === 'gift') {
      activeView = mountRecipientView(outlet, { slug: route.slug, onNavigate: navigate, rootClassTarget: shell });
    } else {
      activeView = mountLandingView(outlet, { onNavigate: navigate, rootClassTarget: shell });
    }
  }

  onTrayChange((items) => { countBadge.textContent = String(items.length); });
  onRouteChange(renderRoute);
  renderRoute(getCurrentRoute());
}

mountApp();
