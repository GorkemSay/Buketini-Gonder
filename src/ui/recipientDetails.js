import { getBouquetById, getFlowerById, getWrapById } from '../../shared/catalog.js';
import { t } from '../i18n/index.js';
import { localizeBouquet, localizeFlowerName, localizeItemName } from '../i18n/catalogLocale.js';
import { clearAndAppend, el } from './dom.js';

function getItemMeta(item) {
  if (item.kind === 'catalog') {
    const b = getBouquetById(item.bouquetId);
    const loc = localizeBouquet(b);
    return {
      botanicalName: b?.botanicalName || '',
      meanings: loc.meanings || [],
      meaningText: loc.meaningText || '',
      wrapLabel: loc.wrapLabel || '',
      pieceCount: b?.pieceCount || 180,
      swatches: b?.swatches || [],
      isPremium: b?.tier === 'premium'
    };
  }
  const names = item.recipe.mainFlowers.map((e) => localizeFlowerName(getFlowerById(e.flowerId))).filter(Boolean);
  const botanical = item.recipe.mainFlowers.map((e) => getFlowerById(e.flowerId)?.botanicalName).filter(Boolean).join(' · ');
  const wrap = getWrapById(item.recipe.wrapId);
  const pieceCount = 58 + [...item.recipe.mainFlowers, ...item.recipe.fillers].reduce(
    (s, e) => s + (getFlowerById(e.flowerId)?.pieceEstimate ?? 14) * e.count, 0
  );
  const swatches = [];
  for (const e of [...item.recipe.mainFlowers, ...item.recipe.fillers]) {
    const f = getFlowerById(e.flowerId);
    const v = e.variantId ? f?.variants.find((x) => x.id === e.variantId) : f?.variants[0];
    if (v?.hex && !swatches.includes(v.hex)) swatches.push(v.hex);
  }
  if (wrap?.hex) swatches.push(wrap.hex);
  swatches.push(item.recipe.ribbonHex);

  return {
    botanicalName: botanical,
    meanings: names.slice(0, 3),
    meaningText: t('details.customBouquetDesc', { flowers: names.join(', ') }),
    wrapLabel: localizeItemName(wrap) || t('details.customWrapFallback'),
    pieceCount,
    swatches: swatches.slice(0, 5),
    isPremium: false
  };
}

export function createRecipientDetailsCard({ onFocusPin }) {
  let psOpen = false;

  const moodBadge = el('span', { className: 'details-mood-badge' });
  const titleEl = el('h2', { className: 'font-serif-display details-title' });
  const botanicalEl = el('p', { className: 'preview-botanical' });
  const meaningsRow = el('div', { className: 'meaning-chips' });
  const meaningText = el('p', { className: 'preview-meaning-text' });
  const specWrap = el('span', { className: 'spec-value' });
  const specPieces = el('span', { className: 'spec-value' });
  const swatchesRow = el('div', { className: 'swatch-row' });

  const noteQuote = el('p', { className: 'font-serif-display personal-note-quote' });
  const psLabel = el('span', { text: t('details.openSecretNote') });
  const psChevron = el('span', { 'aria-hidden': 'true', text: '▾' });
  const psContent = el('div', { className: 'secret-ps-content font-serif-display', hidden: true });
  const psTrigger = el(
    'button',
    {
      type: 'button',
      className: 'secret-ps-trigger',
      'aria-expanded': 'false',
      onClick: () => {
        psOpen = !psOpen;
        psTrigger.setAttribute('aria-expanded', String(psOpen));
        psLabel.textContent = psOpen ? t('details.closeSecretNote') : t('details.openSecretNote');
        psChevron.textContent = psOpen ? '▴' : '▾';
        psContent.hidden = !psOpen;
      }
    },
    el('span', { className: 'secret-ps-left' }, el('span', { 'aria-hidden': 'true', text: '✉' }), psLabel),
    psChevron
  );
  const psWrap = el('div', { className: 'secret-ps-wrap' }, psTrigger, psContent);
  const pinIndexList = el('div', { className: 'pin-index-list' });

  const card = el(
    'section',
    { className: 'details-card glass-panel', 'aria-label': t('details.eyebrow') },
    el('div', { className: 'details-grid' },
      el('div', { className: 'details-left' },
        el('div', { className: 'details-eyebrow-row' },
          el('span', { className: 'landing-eyebrow', text: t('details.eyebrow') }),
          moodBadge
        ),
        titleEl, botanicalEl, meaningsRow, meaningText,
        el('div', { className: 'details-specs-grid' },
          el('div', { className: 'spec-box' }, el('span', { className: 'spec-label', text: t('details.wrapAndRibbon') }), specWrap),
          el('div', { className: 'spec-box' }, el('span', { className: 'spec-label', text: t('details.pieceCount') }), specPieces),
          el('div', { className: 'spec-box spec-box-wide' }, el('span', { className: 'spec-label', text: t('details.colorPalette') }), swatchesRow)
        )
      ),
      el('div', { className: 'details-right' },
        el('div', { className: 'personal-note-box' },
          el('div', { className: 'personal-note-header' }, el('span', { text: t('details.personalNote') }), el('span', { 'aria-hidden': 'true', text: '♡' })),
          noteQuote
        ),
        psWrap,
        el('div', { className: 'pin-index-wrap' },
          el('div', { className: 'pin-index-header' },
            el('span', { text: t('details.hiddenPinsTitle') }),
            el('span', { className: 'builder-hint', text: t('details.hiddenPinsHint') })
          ),
          pinIndexList
        )
      )
    )
  );

  function update(item, activeMoodLabel = '') {
    const meta = getItemMeta(item);
    moodBadge.textContent = meta.isPremium ? `✦ ${t('tiers.premium')}` : activeMoodLabel;
    moodBadge.classList.toggle('is-premium', meta.isPremium);
    titleEl.textContent = item.title;
    botanicalEl.textContent = meta.botanicalName;
    clearAndAppend(meaningsRow, ...meta.meanings.map((m) => el('span', { className: 'meaning-chip', text: m })));
    meaningText.textContent = meta.meaningText;
    specWrap.textContent = meta.wrapLabel;
    specPieces.textContent = String(meta.pieceCount);
    clearAndAppend(swatchesRow, ...meta.swatches.map((hex) => el('span', { className: 'shop-swatch', style: `background:${hex}`, 'aria-hidden': 'true' })));
    noteQuote.textContent = item.personalNote || '';

    psOpen = false;
    psTrigger.setAttribute('aria-expanded', 'false');
    psLabel.textContent = t('details.openSecretNote');
    psChevron.textContent = '▾';
    psContent.hidden = true;
    psContent.textContent = item.secretPs || '';
    psWrap.hidden = !item.secretPs;

    const pins = Array.isArray(item.pins) ? item.pins : [];
    clearAndAppend(pinIndexList, ...pins.map((pin) =>
      el('button', {
        type: 'button',
        className: 'pin-index-btn',
        onClick: () => onFocusPin?.(pin)
      },
      el('span', { className: 'pin-index-star', text: '✦' }),
      el('span', { text: pin.label }))
    ));
  }

  return { el: card, update };
}
