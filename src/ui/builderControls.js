import {
  CUSTOM_BUILDER_LIMITS,
  FLOWERS,
  FOLIAGE,
  FREE_WRAP_IDS,
  RIBBON_PALETTE,
  getFlowerById,
  getWrapById
} from '../../shared/catalog.js';
import { t } from '../i18n/index.js';
import { localizeFlowerName, localizeItemName, localizeVariantName } from '../i18n/catalogLocale.js';
import { clearAndAppend, el } from './dom.js';

const MAIN_FLOWERS = FLOWERS.filter((f) => f.tier === 'free' && f.role === 'main');
const FILLER_FLOWERS = FLOWERS.filter((f) => f.tier === 'free' && f.role === 'filler');
const FREE_WRAPS = FREE_WRAP_IDS.map((id) => getWrapById(id)).filter(Boolean);

function sumStems(recipe) {
  return (
    recipe.mainFlowers.reduce((s, e) => s + e.count, 0) +
    recipe.fillers.reduce((s, e) => s + e.count, 0)
  );
}

function safePieceEstimate(recipe) {
  const flowerPieces = [...recipe.mainFlowers, ...recipe.fillers].reduce((sum, entry) => {
    const def = getFlowerById(entry.flowerId);
    return sum + (def?.pieceEstimate ?? 14) * entry.count;
  }, 0);
  return flowerPieces > 0 ? 58 + flowerPieces : 0;
}

export function createBuilderControls(container, callbacks) {
  const { onRecipeChange, onTitleChange, onAddToTray, onReset } = callbacks;
  const titleInput = el('input', {
    id: 'builderTitleInput',
    type: 'text',
    maxlength: '80',
    className: 'builder-input',
    placeholder: t('builder.customTitlePlaceholder'),
    onInput: (e) => onTitleChange(e.target.value)
  });

  const mainPill = el('span', { className: 'limit-pill' });
  const fillerPill = el('span', { className: 'limit-pill' });
  const stemPill = el('span', { className: 'limit-pill' });
  const piecePill = el('span', { className: 'limit-pill limit-pill-accent' });
  const statusEl = el('p', { className: 'builder-status', role: 'status', 'aria-live': 'polite' });

  const mainGrid = el('div', { className: 'flower-picker-grid' });
  const fillerGrid = el('div', { className: 'flower-picker-grid' });
  const foliageRow = el('div', { className: 'chip-row' });
  const wrapRow = el('div', { className: 'wrap-row' });
  const ribbonRow = el('div', { className: 'swatch-picker-row' });

  const addBtn = el('button', {
    type: 'button',
    className: 'btn-primary-action builder-add-btn',
    text: t('builder.addToTray'),
    onClick: () => onAddToTray()
  });
  const resetBtn = el('button', {
    type: 'button',
    className: 'btn-ghost-action',
    text: t('builder.resetRecipe'),
    onClick: () => onReset()
  });

  const shell = el(
    'div', { className: 'builder-panel glass-panel' },
    el('header', { className: 'builder-header' },
      el('h2', { className: 'font-serif-display builder-title', text: t('builder.title') }),
      el('p', { className: 'builder-subtitle', text: t('builder.subtitle') }),
      el('div', { className: 'limit-pills-row', role: 'status', 'aria-live': 'polite' }, mainPill, fillerPill, stemPill, piecePill)
    ),
    el('div', { className: 'builder-field' },
      el('label', { for: 'builderTitleInput', className: 'builder-label', text: t('builder.customTitleLabel') }),
      titleInput
    ),
    el('section', { className: 'builder-section' },
      el('div', { className: 'builder-section-head' },
        el('h3', { className: 'builder-section-title', text: t('builder.mainFlowersHeading') }),
        el('span', { className: 'builder-hint', text: t('builder.mainFlowersHint', { max: CUSTOM_BUILDER_LIMITS.maxMainVarieties }) })
      ),
      mainGrid
    ),
    el('section', { className: 'builder-section' },
      el('div', { className: 'builder-section-head' },
        el('h3', { className: 'builder-section-title', text: t('builder.fillersHeading') }),
        el('span', { className: 'builder-hint', text: t('builder.fillersHint', { max: CUSTOM_BUILDER_LIMITS.maxFillerVarieties }) })
      ),
      fillerGrid
    ),
    el('section', { className: 'builder-section' },
      el('h3', { className: 'builder-section-title', text: t('builder.foliageHeading') }),
      foliageRow
    ),
    el('section', { className: 'builder-section' },
      el('h3', { className: 'builder-section-title', text: t('builder.wrapHeading') }),
      wrapRow
    ),
    el('section', { className: 'builder-section' },
      el('h3', { className: 'builder-section-title', text: t('builder.ribbonHeading') }),
      ribbonRow
    ),
    el('div', { className: 'builder-actions' }, addBtn, resetBtn),
    statusEl,
    el('p', { className: 'builder-exclusive-note', text: t('builder.exclusiveNote') })
  );
  clearAndAppend(container, shell);

  function renderFlowerCard(flower, role, recipe, totalStems) {
    const listKey = role === 'main' ? 'mainFlowers' : 'fillers';
    const maxVar = role === 'main' ? CUSTOM_BUILDER_LIMITS.maxMainVarieties : CUSTOM_BUILDER_LIMITS.maxFillerVarieties;
    const maxPerVar = role === 'main' ? CUSTOM_BUILDER_LIMITS.maxStemsPerVariety : CUSTOM_BUILDER_LIMITS.maxFillerStemsPerVariety;
    const list = recipe[listKey];
    const entry = list.find((e) => e.flowerId === flower.id);
    const count = entry?.count ?? 0;
    const activeVariantId = entry?.variantId ?? flower.variants[0].id;
    const canAddNew = entry !== undefined || list.length < maxVar;
    const canIncrement = canAddNew && count < maxPerVar && totalStems < CUSTOM_BUILDER_LIMITS.maxTotalStems;

    const mutateList = (nextCount, nextVariantId = activeVariantId) => {
      const next = structuredClone(recipe);
      const idx = next[listKey].findIndex((e) => e.flowerId === flower.id);
      if (nextCount <= 0) {
        if (idx >= 0) next[listKey].splice(idx, 1);
      } else if (idx >= 0) {
        next[listKey][idx] = { flowerId: flower.id, variantId: nextVariantId, count: nextCount };
      } else {
        next[listKey].push({ flowerId: flower.id, variantId: nextVariantId, count: nextCount });
      }
      onRecipeChange(next);
    };

    const flowerName = localizeFlowerName(flower);
    const variantBtns = flower.variants.map((v) => {
      const varName = localizeVariantName(v);
      return el('button', {
        type: 'button',
        className: `variant-dot${v.id === activeVariantId ? ' is-active' : ''}`,
        style: `background:${v.hex}`,
        title: varName,
        'aria-label': `${flowerName} — ${varName}`,
        'aria-pressed': String(v.id === activeVariantId),
        disabled: count === 0 && !canAddNew,
        onClick: () => mutateList(count > 0 ? count : 1, v.id)
      });
    });

    return el(
      'article',
      { className: `flower-card${count > 0 ? ' is-selected' : ''}` },
      el('div', { className: 'flower-card-top' },
        el('div', { className: 'flower-card-names' },
          el('span', { className: 'flower-card-name', text: flowerName }),
          el('span', { className: 'flower-card-botanical', text: flower.botanicalName })
        ),
        el('span', { className: 'flower-count-badge', text: String(count) })
      ),
      el('div', { className: 'flower-card-bottom' },
        el('div', { className: 'variant-dots' }, ...variantBtns),
        el('div', { className: 'stepper' },
          el('button', {
            type: 'button', className: 'stepper-btn', disabled: count <= 0,
            'aria-label': t('builder.removeStem', { name: flowerName }), text: '−',
            onClick: () => mutateList(count - 1)
          }),
          el('button', {
            type: 'button', className: 'stepper-btn', disabled: !canIncrement,
            'aria-label': t('builder.addStem', { name: flowerName }), text: '+',
            onClick: () => mutateList(count + 1)
          })
        )
      )
    );
  }

  function update({ recipe, title, trayCount, statusMessage, isValid }) {
    const totalStems = sumStems(recipe);
    const maxM = CUSTOM_BUILDER_LIMITS.maxMainVarieties;
    const maxF = CUSTOM_BUILDER_LIMITS.maxFillerVarieties;
    const maxS = CUSTOM_BUILDER_LIMITS.maxTotalStems;
    const estPieces = safePieceEstimate(recipe);

    mainPill.textContent = t('builder.mainLimitPill', { count: recipe.mainFlowers.length, max: maxM });
    fillerPill.textContent = t('builder.fillerLimitPill', { count: recipe.fillers.length, max: maxF });
    stemPill.textContent = t('builder.stemLimitPill', { count: totalStems, max: maxS });
    stemPill.classList.toggle('is-warn', totalStems < CUSTOM_BUILDER_LIMITS.minTotalStems);
    piecePill.textContent = estPieces > 0 ? t('builder.pieceEstimate', { count: estPieces }) : '—';
    if (titleInput.value !== title) titleInput.value = title;

    clearAndAppend(mainGrid, ...MAIN_FLOWERS.map((f) => renderFlowerCard(f, 'main', recipe, totalStems)));
    clearAndAppend(fillerGrid, ...FILLER_FLOWERS.map((f) => renderFlowerCard(f, 'filler', recipe, totalStems)));

    clearAndAppend(foliageRow, ...FOLIAGE.map((fol) =>
      el('button', {
        type: 'button',
        className: `choice-chip${recipe.foliageId === fol.id ? ' is-active' : ''}`,
        'aria-pressed': String(recipe.foliageId === fol.id),
        text: localizeItemName(fol),
        onClick: () => onRecipeChange({ ...structuredClone(recipe), foliageId: fol.id })
      })
    ));

    clearAndAppend(wrapRow, ...FREE_WRAPS.map((wrap) =>
      el('button', {
        type: 'button',
        className: `wrap-chip${recipe.wrapId === wrap.id ? ' is-active' : ''}`,
        'aria-pressed': String(recipe.wrapId === wrap.id),
        onClick: () => onRecipeChange({ ...structuredClone(recipe), wrapId: wrap.id })
      },
      el('span', { className: 'wrap-swatch', style: `background:${wrap.hex}`, 'aria-hidden': 'true' }),
      el('span', { text: localizeItemName(wrap) }))
    ));

    const customPicker = el('input', {
      type: 'color',
      className: 'ribbon-color-input',
      value: recipe.ribbonHex,
      'aria-label': t('builder.ribbonPickerLabel'),
      onInput: (e) => onRecipeChange({ ...structuredClone(recipe), ribbonHex: e.target.value })
    });

    clearAndAppend(
      ribbonRow,
      ...RIBBON_PALETTE.map((sw) => {
        const active = recipe.ribbonHex.toLowerCase() === sw.hex.toLowerCase();
        const swName = localizeItemName(sw);
        return el('button', {
          type: 'button',
          className: `ribbon-swatch${active ? ' is-active' : ''}`,
          style: `background:${sw.hex}`,
          title: swName,
          'aria-label': swName,
          'aria-pressed': String(active),
          onClick: () => onRecipeChange({ ...structuredClone(recipe), ribbonHex: sw.hex })
        });
      }),
      customPicker
    );

    const trayFull = trayCount >= CUSTOM_BUILDER_LIMITS.maxBouquetsPerGift;
    addBtn.disabled = !isValid || trayFull;
    statusEl.textContent = statusMessage || (trayFull
      ? t('builder.trayFull')
      : (!isValid ? t('builder.needMinStems', { min: CUSTOM_BUILDER_LIMITS.minTotalStems }) : ''));
  }

  return { update };
}
