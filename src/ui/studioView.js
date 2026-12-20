import { t } from '../i18n/index.js';
import {
  addToTray,
  createCatalogTrayItem,
  getTray,
  onTrayChange,
  removeFromTray,
  updateTrayItem
} from '../state/giftTray.js';
import {
  buildValidatedGiftPayload,
  getGiftDraft,
  saveLocalPreviewGift,
  updateGiftDraft
} from '../state/giftDraft.js';
import { createStudioEnvelopeSection } from './studioEnvelopeSection.js';
import { createStudioBouquetSection } from './studioBouquetSection.js';
import { createShareModal } from './shareModal.js';
import { publishGift } from '../api/giftsClient.js';
import { clearAndAppend, el } from './dom.js';

export function mountStudioView(container, { onNavigate, rootClassTarget } = {}) {
  let activeStep = 'envelope';
  let activeBouquetIdx = 0;
  let scene = null;
  let disposed = false;
  let loadedPins = [];
  let loadedSignature = '';

  const stageEl = el('div', { className: 'three-stage studio-three-stage' });
  const pinsLayer = el('div', { className: 'pins-layer' });
  const loadingBadge = el('span', { className: 'glass-pill stage-loading-badge', hidden: true, text: t('builder.loadingPreview') });
  const statusEl = el('p', { className: 'builder-status studio-status', role: 'status', 'aria-live': 'polite' });
  const previewBtn = el('button', {
    type: 'button',
    className: 'btn-primary-action',
    text: t('studio.previewGift'),
    onClick: () => handlePreviewGift()
  });
  const shareBtn = el('button', {
    type: 'button',
    className: 'btn-ghost-action',
    text: t('studio.shareBtn'),
    onClick: (e) => handleShareGift(e.currentTarget)
  });
  let lastPublishedSlug = 'onizleme';
  const shareModal = createShareModal({ onOpenGift: () => onNavigate?.(`/g/${lastPublishedSlug}`) });

  const stepHost = el('div', { className: 'studio-step-host' });
  const stepTabsRow = el('div', { className: 'chip-row studio-step-tabs', role: 'tablist' });
  const pinNodeMap = new Map();

  function applyRootMood(mood) {
    if (!rootClassTarget) return;
    rootClassTarget.classList.remove('mode-morning', 'mode-golden', 'mode-starlight');
    rootClassTarget.classList.add(`mode-${mood}`);
  }

  function renderProjectedPins(projected) {
    const items = getTray();
    const activeItem = items[activeBouquetIdx];
    const seen = new Set();
    for (const entry of projected) {
      const id = entry.pin.id;
      seen.add(id);
      let chip = pinNodeMap.get(id);
      if (!chip) {
        chip = el('button', {
          type: 'button',
          className: 'stage-pin-chip glass-pill',
          onClick: () => { if (entry.pin.camera) scene?.focusCameraOn(entry.pin.camera); }
        });
        pinNodeMap.set(id, chip);
        pinsLayer.appendChild(chip);
      }
      const metaPin = activeItem?.pins?.find((p) => p.id === id);
      chip.textContent = `✦ ${metaPin?.label || id}`;
      chip.hidden = !entry.visible;
      chip.classList.toggle('is-behind', Boolean(entry.behind));
      chip.style.left = `${entry.x}px`;
      chip.style.top = `${entry.y}px`;
    }
    for (const [id, chip] of pinNodeMap.entries()) {
      if (!seen.has(id)) {
        chip.remove();
        pinNodeMap.delete(id);
      }
    }
  }

  function syncValidationStatus() {
    const res = buildValidatedGiftPayload(getGiftDraft(), getTray());
    previewBtn.disabled = !res.success;
    shareBtn.disabled = !res.success;
    statusEl.textContent = res.success ? t('studio.readyStatus') : t('studio.invalidStatus');
    statusEl.classList.toggle('is-error', !res.success);
    return res;
  }

  function handlePreviewGift() {
    const res = syncValidationStatus();
    if (!res.success) return;
    saveLocalPreviewGift('onizleme', res.data);
    onNavigate?.('/g/onizleme');
  }

  async function handleShareGift(triggerEl) {
    const res = syncValidationStatus();
    if (!res.success) return;
    saveLocalPreviewGift('onizleme', res.data);
    shareBtn.disabled = true;
    const apiRes = await publishGift(res.data);
    shareBtn.disabled = false;
    const origin = typeof window !== 'undefined' ? window.location.origin : '';

    if (apiRes.ok && apiRes.data?.slug) {
      lastPublishedSlug = apiRes.data.slug;
      shareModal.open(`${origin}/g/${apiRes.data.slug}`, apiRes.data.slug, triggerEl);
      return;
    }
    if (apiRes.status === 403 && apiRes.data?.error === 'premium_entitlement_required') {
      statusEl.textContent = t('studio.premiumRequired');
      statusEl.classList.add('is-error');
      return;
    }
    // Graceful fallback to local preview when API server is not running
    lastPublishedSlug = 'onizleme';
    shareModal.open(`${origin}/g/onizleme`, 'onizleme', triggerEl);
  }

  async function ensureSceneAndLoad(item) {
    if (!item || disposed) return;
    const draft = getGiftDraft();
    if (!scene) {
      const { createConservatoryScene } = await import('../three/sceneManager.js');
      if (disposed) return;
      scene = createConservatoryScene(stageEl, {
        initialMood: draft.atmosphere.defaultMood,
        onPinsProject: renderProjectedPins,
        onLoadingChange: (loading) => { loadingBadge.hidden = !loading; }
      });
      scene.setSnow(Boolean(draft.atmosphere.defaultSnow));
    }
    const sig = item.kind === 'catalog'
      ? `cat:${item.bouquetId}`
      : `cus:${JSON.stringify(item.recipe)}`;
    if (sig === loadedSignature) {
      scene.setMood(draft.atmosphere.defaultMood);
      scene.setSnow(Boolean(draft.atmosphere.defaultSnow));
      return;
    }
    loadedSignature = sig;
    const { loadBouquetItem } = await import('../three/bouquets/index.js');
    if (disposed) return;
    const ok = await scene.loadBouquet(async () => {
      const built = await loadBouquetItem(item);
      loadedPins = built.pins || [];
      return built;
    });
    if (!ok) return;
    scene.setMood(draft.atmosphere.defaultMood);
    scene.setSnow(Boolean(draft.atmosphere.defaultSnow));
  }

  function renderStepTabs() {
    const tabs = [
      { key: 'envelope', label: t('studio.stepEnvelope') },
      { key: 'bouquets', label: t('studio.stepBouquets') }
    ];
    clearAndAppend(stepTabsRow, ...tabs.map((tab) =>
      el('button', {
        type: 'button',
        className: `choice-chip${activeStep === tab.key ? ' is-active' : ''}`,
        'aria-pressed': String(activeStep === tab.key),
        text: tab.label,
        onClick: () => { activeStep = tab.key; renderActiveStep(); }
      })
    ));
  }

  function renderActiveStep() {
    renderStepTabs();
    const items = getTray();
    const draft = getGiftDraft();
    if (activeBouquetIdx >= items.length) activeBouquetIdx = Math.max(0, items.length - 1);

    if (activeStep === 'envelope') {
      clearAndAppend(stepHost, createStudioEnvelopeSection({
        draft,
        trayCount: items.length,
        onPatch: (patch) => {
          const next = updateGiftDraft(patch);
          scene?.setSnow(Boolean(next.atmosphere.defaultSnow));
          syncValidationStatus();
        },
        onMoodChange: (mood) => {
          applyRootMood(mood);
          scene?.setMood(mood);
        }
      }));
    } else {
      clearAndAppend(stepHost, createStudioBouquetSection({
        items,
        activeIndex: activeBouquetIdx,
        onSelectIndex: (idx) => {
          activeBouquetIdx = idx;
          renderActiveStep();
          ensureSceneAndLoad(getTray()[activeBouquetIdx]);
        },
        onUpdateItem: (idx, patch) => {
          updateTrayItem(idx, patch);
          syncValidationStatus();
        },
        onRemoveItem: (idx) => {
          removeFromTray(idx);
          activeBouquetIdx = Math.max(0, idx - 1);
          renderStudio();
        },
        onFocusPin: (pinId) => {
          const match = loadedPins.find((p) => p.id === pinId);
          if (match?.camera) scene?.focusCameraOn(match.camera);
        },
        onAddMore: () => onNavigate?.('/dukkan')
      }));
    }
    syncValidationStatus();
  }

  function renderEmptyState() {
    scene?.dispose();
    scene = null;
    loadedSignature = '';
    clearAndAppend(container, el(
      'div',
      { className: 'page-container' },
      el('section', { className: 'placeholder-card glass-panel' },
        el('h1', { className: 'font-serif-display shop-title', text: t('studio.emptyTitle') }),
        el('p', { className: 'shop-subtitle', text: t('studio.emptyBody') }),
        el('div', { className: 'landing-cta-row' },
          el('button', { type: 'button', className: 'btn-primary-action', text: t('nav.shop'), onClick: () => onNavigate?.('/dukkan') }),
          el('button', { type: 'button', className: 'btn-ghost-action', text: t('nav.builder'), onClick: () => onNavigate?.('/tasarla') }),
          el('button', {
            type: 'button', className: 'btn-ghost-action', text: t('studio.startSample'),
            onClick: () => { addToTray(createCatalogTrayItem('pembe-zambak-gul')); renderStudio(); }
          })
        )
      )
    ));
  }

  function renderStudio() {
    const items = getTray();
    if (items.length === 0) {
      renderEmptyState();
      return;
    }
    const draft = getGiftDraft();
    applyRootMood(draft.atmosphere.defaultMood);

    const stageCol = el('div', { className: 'studio-stage-col' },
      el('section', { className: 'stage-card glass-panel' },
        el('div', { className: 'preview-stage-box' }, stageEl, pinsLayer, loadingBadge)
      ),
      el('div', { className: 'studio-publish-bar glass-panel' }, statusEl, shareBtn, previewBtn)
    );
    const editorCol = el('div', { className: 'studio-editor-col' }, stepTabsRow, stepHost);
    const shell = el('div', { className: 'studio-container' },
      el('header', { className: 'shop-header studio-header' },
        el('h1', { className: 'font-serif-display shop-title', text: t('studio.title') }),
        el('p', { className: 'shop-subtitle', text: t('studio.subtitle') })
      ),
      el('div', { className: 'studio-grid' }, stageCol, editorCol)
    );
    clearAndAppend(container, shell);
    renderActiveStep();
    ensureSceneAndLoad(items[activeBouquetIdx]);
  }

  const unsubTray = onTrayChange(() => { syncValidationStatus(); });
  renderStudio();

  return {
    dispose() {
      disposed = true;
      unsubTray();
      shareModal.dispose();
      scene?.dispose();
      scene = null;
    }
  };
}
