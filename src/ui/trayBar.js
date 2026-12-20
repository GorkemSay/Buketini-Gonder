import { CUSTOM_BUILDER_LIMITS, isPremiumBouquetId } from '../../shared/catalog.js';
import { getTray, moveTrayItem, onTrayChange, removeFromTray } from '../state/giftTray.js';
import { t } from '../i18n/index.js';
import { clearAndAppend, el } from './dom.js';

function stemCountForItem(item) {
  if (item.kind !== 'custom') return null;
  return (
    item.recipe.mainFlowers.reduce((s, e) => s + e.count, 0) +
    item.recipe.fillers.reduce((s, e) => s + e.count, 0)
  );
}

function badgeLabelForItem(item) {
  if (item.kind === 'custom') return t('tray.customBadge');
  if (isPremiumBouquetId(item.bouquetId)) return t('tray.supportBadge');
  return t('tray.catalogBadge');
}

export function mountTrayBar(container, { onGoStudio } = {}) {
  const titleEl = el('span', { className: 'tray-title' });
  const listEl = el('div', { className: 'tray-slots' });
  const studioBtn = el('button', {
    type: 'button',
    className: 'btn-primary-action tray-studio-btn',
    text: t('tray.goStudio'),
    onClick: () => onGoStudio?.()
  });

  const bar = el(
    'aside',
    { className: 'tray-bar glass-panel' },
    el('div', { className: 'tray-bar-inner' }, titleEl, listEl, studioBtn)
  );
  container.appendChild(bar);

  function render(items) {
    const max = CUSTOM_BUILDER_LIMITS.maxBouquetsPerGift;
    titleEl.textContent = t('tray.title', { count: items.length, max });
    bar.setAttribute('aria-label', titleEl.textContent);
    studioBtn.disabled = items.length === 0;
    studioBtn.hidden = typeof onGoStudio !== 'function';

    if (items.length === 0) {
      clearAndAppend(listEl, el('span', { className: 'tray-empty', text: t('tray.empty') }));
      return;
    }

    clearAndAppend(listEl, ...items.map((item, idx) => {
      const stems = stemCountForItem(item);
      const isPremium = item.kind === 'catalog' && isPremiumBouquetId(item.bouquetId);
      return el(
        'div',
        { className: `tray-slot${isPremium ? ' is-premium' : ''}` },
        el('span', { className: 'tray-slot-badge', text: badgeLabelForItem(item) }),
        el('span', { className: 'tray-slot-title', text: item.title }),
        stems ? el('span', { className: 'tray-slot-meta', text: t('tray.stemCount', { count: stems }) }) : null,
        el('div', { className: 'tray-slot-actions' },
          idx > 0 ? el('button', {
            type: 'button', className: 'tray-icon-btn',
            'aria-label': t('tray.moveLeft', { title: item.title }), text: '‹',
            onClick: () => moveTrayItem(idx, idx - 1)
          }) : null,
          idx < items.length - 1 ? el('button', {
            type: 'button', className: 'tray-icon-btn',
            'aria-label': t('tray.moveRight', { title: item.title }), text: '›',
            onClick: () => moveTrayItem(idx, idx + 1)
          }) : null,
          el('button', {
            type: 'button', className: 'tray-icon-btn tray-remove-btn',
            'aria-label': t('tray.remove', { title: item.title }), text: '✕',
            onClick: () => removeFromTray(idx)
          })
        )
      );
    }));
  }

  render(getTray());
  const unsub = onTrayChange(render);

  return {
    dispose() {
      unsub();
      bar.remove();
    }
  };
}
