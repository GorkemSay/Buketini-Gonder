import { CURATED_BOUQUETS, CUSTOM_BUILDER_LIMITS } from '../../shared/catalog.js';
import { hasEntitlement, onAuthChange, refreshAuth } from '../state/authState.js';
import { addToTray, createCatalogTrayItem, getTray, onTrayChange } from '../state/giftTray.js';
import { t } from '../i18n/index.js';
import { createBouquetPreviewModal } from './previewModal.js';
import { createSupportModal } from './supportModal.js';
import { mountTrayBar } from './trayBar.js';
import { clearAndAppend, el } from './dom.js';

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

export function mountShopView(container, { initialFilter = 'all', query = {}, onNavigate, rootClassTarget } = {}) {
  let activeFilter = normalizeFilter(initialFilter);
  let statusText = '';

  if (rootClassTarget) {
    rootClassTarget.classList.remove('mode-morning', 'mode-starlight');
    rootClassTarget.classList.add('mode-golden');
  }

  const filterBar = el('div', { className: 'chip-row shop-filter-bar', role: 'group', 'aria-label': t('shop.title') });
  const supportNote = el('p', { className: 'shop-support-note', hidden: true, text: t('shop.supportNote') });
  const statusEl = el('p', { className: 'builder-status shop-status', role: 'status', 'aria-live': 'polite' });
  const gridEl = el('div', { className: 'shop-grid' });

  function handleAdd(bouquetId) {
    const item = createCatalogTrayItem(bouquetId);
    const res = addToTray(item);
    statusText = res.ok
      ? t('shop.addedToast', { title: item.title })
      : t('builder.trayFull');
    render();
    return res;
  }

  const supportModal = createSupportModal({
    onUnlocked: () => render(),
    onAddAndGoStudio: (bouquet) => {
      handleAdd(bouquet.id);
      onNavigate?.('/studyo');
    },
    onNavigate
  });

  const previewModal = createBouquetPreviewModal({
    onAddBouquet: handleAdd,
    onOpenSupport: (bouquet, triggerEl) => supportModal.open(bouquet, triggerEl)
  });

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

  function renderCard(bouquet, trayFull) {
    const isPremium = bouquet.tier === 'premium';
    const ownedPremium = isPremium && hasEntitlement(bouquet.id);
    const lockedPremium = isPremium && !ownedPremium;
    const previewBtn = el('button', {
      type: 'button',
      className: 'btn-ghost-action',
      text: t('shop.previewBtn'),
      onClick: (e) => previewModal.open(bouquet, e.currentTarget)
    });
    const primaryBtn = lockedPremium
      ? el('button', {
          type: 'button',
          className: 'btn-primary-action',
          text: t('shop.unlockBtn'),
          onClick: (e) => supportModal.open(bouquet, e.currentTarget)
        })
      : el('button', {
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
          className: `shop-tier-badge${ownedPremium ? ' is-unlocked' : isPremium ? ' is-premium' : ''}`,
          text: ownedPremium
            ? t('shop.unlockedBadge')
            : isPremium
              ? `✦ ${t('shop.supportPrice', { price: bouquet.priceTry })}`
              : t('tiers.free')
        }),
        el('span', { className: 'shop-short-tag', text: bouquet.shortTagTr })
      ),
      el('div', { className: 'swatch-row' },
        ...bouquet.swatches.map((hex) => el('span', { className: 'shop-swatch', style: `background:${hex}`, 'aria-hidden': 'true' }))
      ),
      el('h3', { className: 'font-serif-display shop-card-title', text: bouquet.nameTr }),
      el('p', { className: 'shop-card-botanical', text: bouquet.botanicalName }),
      el('div', { className: 'meaning-chips' },
        ...bouquet.meaningsTr.map((m) => el('span', { className: 'meaning-chip', text: m }))
      ),
      el('p', { className: 'shop-card-meta', text: `${bouquet.wrapLabelTr} · ${bouquet.pieceCount} parça` }),
      el('div', { className: 'shop-card-actions' }, previewBtn, primaryBtn)
    );
  }

  function render() {
    const trayFull = getTray().length >= CUSTOM_BUILDER_LIMITS.maxBouquetsPerGift;
    clearAndAppend(filterBar, ...SHOP_FILTERS.map((f) =>
      el('button', {
        type: 'button',
        className: `choice-chip${activeFilter === f.key ? ' is-active' : ''}`,
        'aria-pressed': String(activeFilter === f.key),
        text: t(f.labelKey),
        onClick: () => {
          activeFilter = f.key;
          statusText = '';
          render();
        }
      })
    ));
    supportNote.hidden = activeFilter !== 'support';
    statusEl.textContent = statusText || (trayFull ? t('builder.trayFull') : '');

    const list = filterShopBouquets(activeFilter);
    clearAndAppend(gridEl, ...list.map((b) => renderCard(b, trayFull)), builderInvite);
  }

  const page = el(
    'div',
    { className: 'page-container shop-page' },
    el('header', { className: 'shop-header' },
      el('h1', { className: 'font-serif-display shop-title', text: t('shop.title') }),
      el('p', { className: 'shop-subtitle', text: t('shop.subtitle') }),
      filterBar,
      supportNote,
      statusEl
    ),
    gridEl
  );

  clearAndAppend(container, page);
  const trayBar = mountTrayBar(container, { onGoStudio: () => onNavigate?.('/studyo') });
  const unsubTray = onTrayChange(() => render());
  const unsubAuth = onAuthChange(() => render());
  render();
  if (query?.checkout_success === '1') refreshAuth();

  return {
    dispose() {
      unsubTray();
      unsubAuth();
      trayBar.dispose();
      previewModal.dispose();
      supportModal.dispose();
    }
  };
}
