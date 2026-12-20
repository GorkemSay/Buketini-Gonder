import { CURATED_BOUQUETS, CUSTOM_BUILDER_LIMITS } from '../../shared/catalog.js';
import { addToTray, createCatalogTrayItem, getTray, onTrayChange } from '../state/giftTray.js';
import { t } from '../i18n/index.js';
import { localizeBouquet } from '../i18n/catalogLocale.js';
import { createBouquetPreviewModal } from './previewModal.js';
import { mountTrayBar } from './trayBar.js';
import { clearAndAppend, el } from './dom.js';
import { SUPPORT_PAGE_URL } from '../utils/supportLink.js';

export const SHOP_FILTERS = Object.freeze([
  { key: 'all', labelKey: 'shop.filterAll' },
  { key: 'partner', labelKey: 'shop.filterPartner' },
  { key: 'mother', labelKey: 'shop.filterMother' },
  { key: 'sister-friend', labelKey: 'shop.filterSisterFriend' },
  { key: 'support', labelKey: 'shop.filterSupport' }
]);

export function filterShopBouquets(filterKey = 'all') {
  if (!filterKey || filterKey === 'all') return CURATED_BOUQUETS;
  if (filterKey === 'sister-friend') {
    return CURATED_BOUQUETS.filter(
      (b) => b.occasions.includes('sister') || b.occasions.includes('friend')
    );
  }
  if (filterKey === 'support') {
    return CURATED_BOUQUETS.filter((b) => b.tier === 'premium' || b.occasions.includes('support'));
  }
  return CURATED_BOUQUETS.filter((b) => b.occasions.includes(filterKey));
}

function normalizeFilter(key) {
  return SHOP_FILTERS.some((f) => f.key === key) ? key : 'all';
}

export function mountShopView(container, { query = {}, onNavigate, rootClassTarget } = {}) {
  let statusText = '';

  if (rootClassTarget) {
    rootClassTarget.classList.remove('mode-morning', 'mode-starlight');
    rootClassTarget.classList.add('mode-golden');
  }

  const statusEl = el('p', { className: 'builder-status shop-status', role: 'status', 'aria-live': 'polite' });
  const gridEl = el('div', { className: 'shop-grid' });

  function handleAdd(bouquetId) {
    const item = createCatalogTrayItem(bouquetId);
    const res = addToTray(item);
    const bouquetDef = CURATED_BOUQUETS.find((b) => b.id === bouquetId);
    const displayTitle = bouquetDef ? localizeBouquet(bouquetDef).name : item.title;
    statusText = res.ok
      ? t('shop.addedToast', { title: displayTitle })
      : t('builder.trayFull');
    render();
    return res;
  }

  const previewModal = createBouquetPreviewModal({ onAddBouquet: handleAdd });

  const builderInvite = el(
    'article',
    { className: 'shop-card shop-builder-card glass-panel' },
    el('span', { className: 'shop-tier-badge', text: t('tiers.free') }),
    el('h3', { className: 'font-serif-display shop-card-title', text: t('shop.builderCardTitle') }),
    el('p', { className: 'shop-card-desc', text: t('shop.builderCardBody') }),
    el('button', {
      type: 'button',
      className: 'btn-primary-action',
      text: t('shop.builderCardCta'),
      onClick: () => onNavigate?.('/tasarla')
    })
  );

  const supportCard = el(
    'article',
    { className: 'shop-card shop-builder-card shop-support-card glass-panel' },
    el('span', { className: 'shop-tier-badge', text: '♥' }),
    el('h3', { className: 'font-serif-display shop-card-title', text: t('nav.supportProject') }),
    el('p', { className: 'shop-card-desc', text: t('shop.supportNote') }),
    el('a', {
      href: SUPPORT_PAGE_URL,
      target: '_blank',
      rel: 'noopener noreferrer',
      className: 'btn-ghost-action',
      text: t('nav.supportProject')
    })
  );

  function renderCard(bouquet, trayFull) {
    const isPremium = bouquet.tier === 'premium';
    const previewBtn = el('button', {
      type: 'button',
      className: 'btn-ghost-action',
      text: t('shop.previewBtn'),
      onClick: (e) => previewModal.open(bouquet, e.currentTarget)
    });
    const primaryBtn = el('button', {
      type: 'button',
      className: 'btn-primary-action',
      disabled: trayFull,
      text: t('shop.addBtn'),
      onClick: () => handleAdd(bouquet.id)
    });

    return el(
      'article',
      { className: `shop-card glass-panel${isPremium ? ' is-premium' : ''}` },
      el('div', { className: 'shop-card-top' },
        el('span', {
          className: `shop-tier-badge${isPremium ? ' is-premium' : ''}`,
          text: isPremium ? `✦ ${t('tiers.premium')}` : t('tiers.free')
        })
      ),
      el('div', { className: 'swatch-row' },
        ...bouquet.swatches.map((hex) => el('span', { className: 'shop-swatch', style: `background:${hex}`, 'aria-hidden': 'true' }))
      ),
      el('h3', { className: 'font-serif-display shop-card-title', text: localizeBouquet(bouquet).name }),
      el('p', { className: 'shop-card-botanical', text: bouquet.botanicalName }),
      el('p', { className: 'shop-card-meta', text: `${localizeBouquet(bouquet).wrapLabel} · ${t('builder.pieceEstimate', { count: bouquet.pieceCount })}` }),
      el('div', { className: 'shop-card-actions' }, previewBtn, primaryBtn)
    );
  }

  function render() {
    const trayFull = getTray().length >= CUSTOM_BUILDER_LIMITS.maxBouquetsPerGift;
    statusEl.textContent = statusText || (trayFull ? t('builder.trayFull') : '');
    clearAndAppend(gridEl, ...CURATED_BOUQUETS.map((b) => renderCard(b, trayFull)), builderInvite, supportCard);
  }

  const page = el(
    'div',
    { className: 'page-container shop-page' },
    el('header', { className: 'shop-header' },
      el('h1', { className: 'font-serif-display shop-title', text: t('shop.title') }),
      el('p', { className: 'shop-subtitle', text: t('shop.subtitle') }),
      statusEl
    ),
    gridEl
  );

  clearAndAppend(container, page);
  const trayBar = mountTrayBar(container, { onGoStudio: () => onNavigate?.('/studyo') });
  const unsubTray = onTrayChange(() => render());
  render();

  return {
    dispose() {
      unsubTray();
      trayBar.dispose();
      previewModal.dispose();
    }
  };
}
