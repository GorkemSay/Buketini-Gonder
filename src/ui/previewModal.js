import { CUSTOM_BUILDER_LIMITS } from '../../shared/catalog.js';
import { hasEntitlement } from '../state/authState.js';
import { getTray } from '../state/giftTray.js';
import { t } from '../i18n/index.js';
import { localizeBouquet } from '../i18n/catalogLocale.js';
import { clearAndAppend, el } from './dom.js';

export function createBouquetPreviewModal({ onAddBouquet, onOpenSupport } = {}) {
  let activeScene = null;
  let activeBouquet = null;
  let activeMood = 'golden';
  let snowOn = false;
  let buildRaf = null;
  let openerEl = null;

  const headingEl = el('h2', { id: 'previewDialogTitle', className: 'font-serif-display preview-title' });
  const tierBadge = el('span', { className: 'shop-tier-badge' });
  const botanicalEl = el('p', { className: 'preview-botanical' });
  const meaningEl = el('p', { className: 'preview-meaning-text' });
  const chipsRow = el('div', { className: 'meaning-chips' });
  const swatchRow = el('div', { className: 'swatch-row' });
  const wrapVal = el('span', { className: 'spec-value' });
  const piecesVal = el('span', { className: 'spec-value' });
  const stageEl = el('div', { className: 'preview-three-stage' });
  const loadingBadge = el('span', { className: 'glass-pill stage-loading-badge', hidden: true, text: t('builder.loadingPreview') });
  const statusEl = el('p', { className: 'builder-status', role: 'status', 'aria-live': 'polite' });

  const addBtn = el('button', {
    type: 'button',
    className: 'btn-primary-action preview-add-btn',
    text: t('preview.addToTray'),
    onClick: () => {
      if (!activeBouquet) return;
      const lockedPremium = activeBouquet.tier === 'premium' && !hasEntitlement(activeBouquet.id);
      if (lockedPremium && onOpenSupport) {
        const target = activeBouquet;
        const trigger = openerEl;
        dialog.close();
        onOpenSupport(target, trigger);
        return;
      }
      const res = onAddBouquet?.(activeBouquet.id);
      if (res?.ok) statusEl.textContent = t('shop.addedToast', { title: activeBouquet.nameTr });
      else if (res?.reason === 'tray_full') statusEl.textContent = t('builder.trayFull');
      addBtn.disabled = getTray().length >= CUSTOM_BUILDER_LIMITS.maxBouquetsPerGift;
    }
  });

  const snowBtn = el('button', {
    type: 'button', className: 'glass-pill icon-pill-btn', 'aria-pressed': 'false',
    onClick: () => {
      snowOn = !snowOn;
      snowBtn.classList.toggle('is-active', snowOn);
      snowBtn.setAttribute('aria-pressed', String(snowOn));
      activeScene?.setSnow(snowOn);
    }
  }, el('span', { 'aria-hidden': 'true', text: '❄' }), el('span', { text: t('moods.snow') }));

  const moodBtns = ['morning', 'golden', 'starlight'].map((m) =>
    el('button', {
      type: 'button', className: 'mood-btn', dataset: { mood: m }, text: t(`moods.${m}`),
      onClick: () => applyMood(m)
    })
  );

  const closeBtn = el('button', {
    type: 'button', className: 'preview-close-btn', 'aria-label': t('preview.close'), text: '✕',
    onClick: () => dialog.close()
  });

  const buildBtn = el('button', {
    type: 'button', className: 'btn-ghost-action', text: `❖ ${t('stage.buildBrickByBrick')}`,
    onClick: () => replayBuild()
  });

  const dialog = el(
    'dialog',
    { className: 'preview-dialog glass-panel', closedby: 'any', 'aria-labelledby': 'previewDialogTitle' },
    closeBtn,
    el('div', { className: 'preview-grid' },
      el('div', { className: 'preview-stage-wrap' },
        el('div', { className: 'stage-top-bar' },
          el('div', { className: 'mood-segmented glass-pill', role: 'group' }, ...moodBtns),
          snowBtn
        ),
        el('div', { className: 'preview-stage-box' }, stageEl, loadingBadge),
        el('div', { className: 'preview-stage-foot' }, buildBtn)
      ),
      el('div', { className: 'preview-info' },
        tierBadge, headingEl, botanicalEl, chipsRow, meaningEl,
        el('div', { className: 'preview-specs' },
          el('div', { className: 'spec-box' }, el('span', { className: 'spec-label', text: t('details.wrapAndRibbon') }), wrapVal),
          el('div', { className: 'spec-box' }, el('span', { className: 'spec-label', text: t('details.pieceCount') }), piecesVal)
        ),
        swatchRow,
        el('div', { className: 'preview-cta-row' }, addBtn),
        statusEl
      )
    )
  );

  // Safari fallback for declarative closedby="any" light dismiss
  if (typeof HTMLDialogElement !== 'undefined' && !('closedBy' in HTMLDialogElement.prototype)) {
    dialog.addEventListener('click', (event) => {
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      const inside =
        rect.top <= event.clientY && event.clientY <= rect.top + rect.height &&
        rect.left <= event.clientX && event.clientX <= rect.left + rect.width;
      if (!inside) dialog.close();
    });
  }

  function applyMood(mood) {
    activeMood = mood;
    activeScene?.setMood(mood);
    for (const btn of moodBtns) {
      const isCurrent = btn.dataset.mood === mood;
      btn.classList.toggle('is-active', isCurrent);
      btn.setAttribute('aria-pressed', String(isCurrent));
    }
  }

  function stopBuild() {
    if (buildRaf !== null) { cancelAnimationFrame(buildRaf); buildRaf = null; }
  }

  function replayBuild() {
    stopBuild();
    if (!activeScene) return;
    const start = performance.now();
    const tick = (now) => {
      const frac = Math.min(1, (now - start) / 2100);
      activeScene?.setBuildProgress(frac);
      if (frac < 1) buildRaf = requestAnimationFrame(tick);
      else buildRaf = null;
    };
    buildRaf = requestAnimationFrame(tick);
  }

  function teardownScene() {
    stopBuild();
    activeScene?.dispose();
    activeScene = null;
    stageEl.replaceChildren();
  }

  dialog.addEventListener('close', () => {
    teardownScene();
    activeBouquet = null;
    openerEl?.focus?.();
    openerEl = null;
  });

  document.body.appendChild(dialog);

  async function open(bouquet, triggerEl = null) {
    openerEl = triggerEl;
    activeBouquet = bouquet;
    snowOn = false;
    snowBtn.classList.remove('is-active');
    snowBtn.setAttribute('aria-pressed', 'false');
    statusEl.textContent = '';

    const isPremium = bouquet.tier === 'premium';
    const ownedPremium = isPremium && hasEntitlement(bouquet.id);
    const lockedPremium = isPremium && !ownedPremium;
    tierBadge.textContent = ownedPremium
      ? `${t('shop.unlockedBadge')} · ${t('preview.premiumBadge')}`
      : isPremium
        ? `✦ ${t('preview.premiumBadge')} · ${t('shop.supportPrice', { price: bouquet.priceTry })}`
        : t('preview.freeBadge');
    tierBadge.classList.toggle('is-premium', lockedPremium);
    tierBadge.classList.toggle('is-unlocked', ownedPremium);
    const loc = localizeBouquet(bouquet);
    headingEl.textContent = loc.name;
    botanicalEl.textContent = bouquet.botanicalName;
    meaningEl.textContent = loc.meaningText;
    wrapVal.textContent = loc.wrapLabel;
    piecesVal.textContent = String(bouquet.pieceCount);
    clearAndAppend(chipsRow, ...loc.meanings.map((m) => el('span', { className: 'meaning-chip', text: m })));
    clearAndAppend(swatchRow, ...bouquet.swatches.map((hex) => el('span', { className: 'shop-swatch', style: `background:${hex}`, 'aria-hidden': 'true' })));
    addBtn.textContent = lockedPremium ? `✦ ${t('shop.unlockBtn')} (₺${bouquet.priceTry})` : t('preview.addToTray');
    addBtn.disabled = !lockedPremium && getTray().length >= CUSTOM_BUILDER_LIMITS.maxBouquetsPerGift;

    dialog.showModal();
    teardownScene();

    try {
      const [{ createConservatoryScene }, { loadCatalogBouquet }] = await Promise.all([
        import('../three/sceneManager.js'),
        import('../three/bouquets/index.js')
      ]);
      if (!dialog.open || activeBouquet?.id !== bouquet.id) return;

      teardownScene();
      activeScene = createConservatoryScene(stageEl, {
        initialMood: bouquet.defaultMood,
        onLoadingChange: (loading) => { loadingBadge.hidden = !loading; }
      });
      applyMood(bouquet.defaultMood);
      await activeScene.loadBouquet(() => loadCatalogBouquet(bouquet.id));
    } catch {
      loadingBadge.hidden = true;
      statusEl.textContent = t('stage.webglError');
      statusEl.classList.add('is-error');
    }
  }

  return {
    open,
    dispose() {
      teardownScene();
      if (dialog.open) dialog.close();
      dialog.remove();
    }
  };
}
