import { CUSTOM_BUILDER_LIMITS, isPremiumBouquetId } from '../../shared/catalog.js';
import { t } from '../i18n/index.js';
import { el } from './dom.js';

function ensureThreePins(item) {
  const existing = Array.isArray(item.pins) ? item.pins.map((p) => ({ ...p })) : [];
  while (existing.length < 3) {
    const num = existing.length + 1;
    existing.push({ id: `pin-${num}`, label: `Küçük Not ${num}`, text: 'Çiçeklerin arasına senin için sakladığım küçük bir mesaj.' });
  }
  return existing.slice(0, 5);
}

export function createStudioBouquetSection({
  items,
  activeIndex,
  onSelectIndex,
  onUpdateItem,
  onRemoveItem,
  onFocusPin,
  onAddMore
}) {
  const safeIdx = Math.min(Math.max(0, activeIndex), Math.max(0, items.length - 1));
  const activeItem = items[safeIdx];

  const tabs = items.map((item, idx) =>
    el('button', {
      type: 'button',
      className: `choice-chip${idx === safeIdx ? ' is-active' : ''}`,
      'aria-pressed': String(idx === safeIdx),
      text: `${idx + 1}. ${item.title}`,
      onClick: () => onSelectIndex(idx)
    })
  );

  if (items.length < CUSTOM_BUILDER_LIMITS.maxBouquetsPerGift && onAddMore) {
    tabs.push(
      el('button', {
        type: 'button',
        className: 'choice-chip studio-add-tab',
        text: t('studio.addMoreBouquet'),
        onClick: () => onAddMore()
      })
    );
  }

  if (!activeItem) {
    return el('div', { className: 'chip-row' }, ...tabs);
  }

  const isPremium = activeItem.kind === 'catalog' && isPremiumBouquetId(activeItem.bouquetId);
  const pins = ensureThreePins(activeItem);

  const patchPins = (pinIdx, key, val) => {
    const nextPins = pins.map((p, i) => (i === pinIdx ? { ...p, [key]: val } : { ...p }));
    onUpdateItem(safeIdx, { pins: nextPins });
  };

  const pinRows = pins.map((pin, pi) =>
    el(
      'div',
      { className: 'studio-pin-row' },
      el('div', { className: 'studio-pin-head' },
        el('span', { className: 'studio-pin-badge', text: `✦ ${pi + 1}` }),
        el('input', {
          type: 'text',
          className: 'builder-input studio-pin-label-input',
          maxlength: '60',
          value: pin.label,
          placeholder: t('studio.pinLabelPlaceholder'),
          'aria-label': `Pin ${pi + 1} ${t('studio.pinLabelPlaceholder')}`,
          onInput: (e) => patchPins(pi, 'label', e.target.value)
        }),
        el('button', {
          type: 'button',
          className: 'btn-ghost-action studio-pin-focus-btn',
          text: t('studio.focusPin'),
          onClick: () => onFocusPin?.(pin.id)
        })
      ),
      el('input', {
        type: 'text',
        className: 'builder-input',
        maxlength: '280',
        value: pin.text,
        placeholder: t('studio.pinTextPlaceholder'),
        'aria-label': `Pin ${pi + 1} ${t('studio.pinTextPlaceholder')}`,
        onInput: (e) => patchPins(pi, 'text', e.target.value)
      })
    )
  );

  const removeBtn = items.length > 1
    ? el('button', {
      type: 'button',
      className: 'btn-ghost-action studio-remove-bouquet',
      text: t('common.delete'),
      onClick: () => onRemoveItem(safeIdx)
    })
    : null;

  return el(
    'div',
    { className: 'studio-sections' },
    el('div', { className: 'chip-row studio-bouquet-tabs', role: 'tablist' }, ...tabs),
    el('section', { className: 'studio-card glass-panel' },
      el('div', { className: 'builder-section-head' },
        el('div', { className: 'studio-tier-row' },
          el('h3', { className: 'studio-section-title', text: `${safeIdx + 1}. ${activeItem.title}` }),
          isPremium ? el('span', { className: 'shop-tier-badge is-premium', text: `✦ ${t('tiers.premium')}` }) : null
        ),
        removeBtn
      ),
      el('div', { className: 'studio-field' },
        el('label', { for: 'stBouquetTitle', className: 'builder-label', text: t('studio.bouquetTitleLabel') }),
        el('input', {
          id: 'stBouquetTitle', type: 'text', className: 'builder-input', maxlength: '80',
          value: activeItem.title,
          onInput: (e) => onUpdateItem(safeIdx, { title: e.target.value })
        })
      ),
      el('div', { className: 'studio-field' },
        el('label', { for: 'stPersonalNote', className: 'builder-label', text: t('studio.personalNoteLabel') }),
        el('textarea', {
          id: 'stPersonalNote', className: 'builder-input studio-textarea', rows: '3', maxlength: '800',
          placeholder: 'Bu buketi neden seçtiğini birkaç sıcak cümleyle yaz…',
          value: activeItem.personalNote || '',
          onInput: (e) => onUpdateItem(safeIdx, { personalNote: e.target.value })
        })
      ),
      el('div', { className: 'studio-field' },
        el('label', { for: 'stSecretPs', className: 'builder-label', text: t('studio.secretPsLabel') }),
        el('textarea', {
          id: 'stSecretPs', className: 'builder-input studio-textarea', rows: '2', maxlength: '400',
          placeholder: 'Sadece alıcının açıp okuyacağı küçük bir P.S. notu…',
          value: activeItem.secretPs || '',
          onInput: (e) => onUpdateItem(safeIdx, { secretPs: e.target.value })
        })
      )
    ),
    el('section', { className: 'studio-card glass-panel' },
      el('h3', { className: 'studio-section-title', text: t('studio.pinsHeading') }),
      el('div', { className: 'studio-pins-list' }, ...pinRows)
    )
  );
}
