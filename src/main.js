import './styles/fonts.js';
import './styles/base.css';
import './styles/builder.css';
import './styles/shop.css';
import './styles/studio.css';
import './styles/recipient.css';
import './styles/account.css';
import './styles/dialogs.css';
import { getLocale, onLocaleChange, setLocale, SUPPORTED_LOCALES, t } from './i18n/index.js';
import { getCurrentRoute, navigate, onRouteChange } from './router.js';
import { onAuthChange, refreshAuth } from './state/authState.js';
import { getTray, onTrayChange } from './state/giftTray.js';
import { createCrestLogo } from './ui/crestLogo.js';
import { SOURCE_REPO_URL, SUPPORT_PAGE_URL } from './utils/supportLink.js';
import { mountPrivacyView } from './ui/privacyView.js';
import { el } from './ui/dom.js';
import { mountLandingView } from './ui/landingView.js';
import { mountShopView } from './ui/shopView.js';
import { mountCustomBuilderView } from './ui/customBuilderView.js';
import { mountStudioView } from './ui/studioView.js';
import { mountAccountView } from './ui/accountView.js';
import { mountRecipientView } from './ui/recipientView.js';

const NAV_ITEMS = [
  { routeName: 'shop', path: '/dukkan', labelKey: 'nav.shop' },
  { routeName: 'builder', path: '/tasarla', labelKey: 'nav.builder' },
  { routeName: 'studio', path: '/studyo', labelKey: 'nav.studio', showCount: true },
  { routeName: 'account', path: '/hesabim', labelKey: 'nav.account', showAuthDot: true }
];

function mountApp() {
  const root = document.getElementById('app');
  if (!root) return;

  document.documentElement.lang = getLocale();
  document.title = t('meta.title');

  const countBadge = el('span', { className: 'nav-count-badge', text: String(getTray().length) });
  const authDot = el('span', { className: 'nav-auth-dot', hidden: true, 'aria-hidden': 'true' });
  const navEntries = NAV_ITEMS.map((item) => {
    const labelSpan = el('span', { text: t(item.labelKey) });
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
      labelSpan,
      item.showCount ? countBadge : null,
      item.showAuthDot ? authDot : null
    );
    return { item, link, labelSpan };
  });
  const navLinks = navEntries.map((entry) => entry.link);

  const supportLabel = el('span', { text: t('nav.supportProject') });
  const supportLink = el(
    'a',
    {
      href: SUPPORT_PAGE_URL,
      target: '_blank',
      rel: 'noopener noreferrer',
      className: 'nav-pill nav-support-pill'
    },
    el('span', { 'aria-hidden': 'true', text: '♥' }),
    supportLabel
  );

  const langButtons = SUPPORTED_LOCALES.map((code) =>
    el('button', {
      type: 'button',
      className: `lang-btn${getLocale() === code ? ' is-active' : ''}`,
      'aria-pressed': String(getLocale() === code),
      dataset: { locale: code },
      text: code.toUpperCase(),
      onClick: () => setLocale(code)
    })
  );
  const langSwitcher = el(
    'div',
    { className: 'lang-switcher glass-pill', role: 'group', 'aria-label': t('nav.langSwitchLabel') },
    ...langButtons
  );

  const brandSubEl = el('span', { className: 'site-dedication', text: t('brand.conservatory') });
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
      brandSubEl
    )
  );

  const shell = el('div', { className: 'conservatory-root mode-golden' });
  const header = el('header', { className: 'site-header' },
    el('div', { className: 'header-inner' },
      brandLink,
      el('nav', { className: 'header-nav', 'aria-label': t('brand.name') }, ...navLinks, supportLink, langSwitcher)
    )
  );
  const outlet = el('main');
  const privacyLink = el('a', {
    href: '/gizlilik',
    text: t('nav.privacy'),
    onClick: (e) => { e.preventDefault(); navigate('/gizlilik'); }
  });
  const sourceLink = el('a', { href: SOURCE_REPO_URL, target: '_blank', rel: 'noopener noreferrer', text: t('nav.source') });
  const footer = el('footer', { className: 'site-footer' },
    el('span', { text: `© ${new Date().getFullYear()} ${t('brand.name')}` }),
    privacyLink,
    sourceLink
  );
  shell.append(header, outlet, footer);
  root.replaceChildren(shell);

  let activeView = null;

  function renderRoute(route) {
    activeView?.dispose?.();
    activeView = null;
    header.hidden = route.name === 'gift';
    footer.hidden = route.name === 'gift';
    document.title = route.name === 'gift'
      ? (route.masked ? t('meta.surpriseTitle') : t('meta.giftTitle'))
      : t('meta.title');
    for (const link of navLinks) {
      if (link.dataset.route === route.name) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    }

    if (route.name === 'shop') {
      activeView = mountShopView(outlet, {
        initialFilter: route.query.filter || 'all',
        query: route.query,
        onNavigate: navigate,
        rootClassTarget: shell
      });
    } else if (route.name === 'builder') {
      activeView = mountCustomBuilderView(outlet, {
        onNavigate: navigate,
        rootClassTarget: shell
      });
    } else if (route.name === 'studio') {
      activeView = mountStudioView(outlet, {
        editSlug: route.query.edit || null,
        onNavigate: navigate,
        rootClassTarget: shell
      });
    } else if (route.name === 'privacy') {
      activeView = mountPrivacyView(outlet, { rootClassTarget: shell });
    } else if (route.name === 'account') {
      activeView = mountAccountView(outlet, { onNavigate: navigate, rootClassTarget: shell });
    } else if (route.name === 'gift') {
      activeView = mountRecipientView(outlet, { slug: route.slug, onNavigate: navigate, rootClassTarget: shell });
    } else {
      activeView = mountLandingView(outlet, { onNavigate: navigate, rootClassTarget: shell });
    }
  }

  onTrayChange((items) => { countBadge.textContent = String(items.length); });
  onAuthChange((auth) => { authDot.hidden = !auth.authenticated; });
  onLocaleChange((code) => {
    document.documentElement.lang = code;
    document.title = t('meta.title');
    brandSubEl.textContent = t('brand.conservatory');
    langSwitcher.setAttribute('aria-label', t('nav.langSwitchLabel'));
    for (const entry of navEntries) {
      entry.labelSpan.textContent = t(entry.item.labelKey);
    }
    supportLabel.textContent = t('nav.supportProject');
    privacyLink.textContent = t('nav.privacy');
    sourceLink.textContent = t('nav.source');
    for (const btn of langButtons) {
      const active = btn.dataset.locale === code;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    }
    renderRoute(getCurrentRoute());
  });
  onRouteChange(renderRoute);
  renderRoute(getCurrentRoute());
  refreshAuth();
}

mountApp();
