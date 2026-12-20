import { CUSTOM_BUILDER_LIMITS } from '../../shared/catalog.js';
import { t } from '../i18n/index.js';
import {
  addToTray,
  createCatalogTrayItem,
  getTray,
  onTrayChange,
  removeFromTray,
  replaceTray,
  updateTrayItem
} from '../state/giftTray.js';
import {
  buildUpdateGiftPatch,
  buildValidatedGiftPayload,
  clearEditingSession,
  getGiftDraft,
  loadExistingGiftIntoDraft,
  saveLocalPreviewGift,
  updateGiftDraft
} from '../state/giftDraft.js';
import { getAuthState, onAuthChange } from '../state/authState.js';
import { fetchMyGiftForEdit } from '../api/authClient.js';
import { createStudioEnvelopeSection } from './studioEnvelopeSection.js';
import { createStudioBouquetSection } from './studioBouquetSection.js';
import { createShareModal } from './shareModal.js';
import { publishGift, updateGift } from '../api/giftsClient.js';
import { getTurnstileToken } from '../utils/turnstileClient.js';
import { clearAndAppend, el } from './dom.js';

export function mountStudioView(container, { editSlug = null, onNavigate, rootClassTarget } = {}) {
  let activeStep = 'envelope';
  let activeBouquetIdx = 0;
  let scene = null;
  let scenePromise = null;
  let disposed = false;
  let loadedPins = [];
  let loadedSignature = '';
  let pendingSignature = '';
  const contextBannerHost = el('div', { className: 'studio-banner-host' });

  const stageEl = el('div', { className: 'three-stage studio-three-stage' });
  const pinsLayer = el('div', { className: 'pins-layer' });
  const loadingBadge = el('span', { className: 'glass-pill stage-loading-badge', hidden: true, text: t('builder.loadingPreview') });
  const statusEl = el('p', { className: 'builder-status studio-status', role: 'status', 'aria-live': 'polite' });
  const turnstileSlot = el('div', { className: 'studio-turnstile-slot' });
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
  const shareModal = createShareModal({ onOpenGift: (targetPath) => onNavigate?.(targetPath || `/m/${lastPublishedSlug}`) });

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
    const draft = getGiftDraft();
    const tray = getTray();
    const res = syncValidationStatus();
    if (!res.success) return;
    saveLocalPreviewGift('onizleme', res.data);
    shareBtn.disabled = true;
    const isEditing = Boolean(draft.editingSlug);
    statusEl.classList.remove('is-error');
    const turnstileToken = isEditing
      ? ''
      : await getTurnstileToken(turnstileSlot, {
        action: 'create_gift',
        onChallenge: () => { statusEl.textContent = t('common.verifying'); }
      });
    statusEl.textContent = t('common.sending');
    const apiRes = isEditing
      ? await updateGift(draft.editingSlug, buildUpdateGiftPatch(draft, tray).data)
      : await publishGift(res.data, { turnstileToken });
    shareBtn.disabled = false;
    const origin = typeof window !== 'undefined' ? window.location.origin : '';

    if (apiRes.ok && (apiRes.data?.slug || draft.editingSlug)) {
      const targetSlug = apiRes.data?.slug || draft.editingSlug;
      lastPublishedSlug = targetSlug;
      statusEl.textContent = isEditing ? t('studio.updatedStatus') : '';
      shareModal.open(`${origin}/g/${targetSlug}`, targetSlug, triggerEl);
      return;
    }
    if (apiRes.status === 403 && String(apiRes.data?.error || '').startsWith('turnstile_')) {
      statusEl.textContent = t('common.verifyFailed');
      statusEl.classList.add('is-error');
      return;
    }
    if (apiRes.status === 429) {
      statusEl.textContent = t('studio.rateLimitedError');
      statusEl.classList.add('is-error');
      return;
    }
    if (isEditing) {
      statusEl.textContent = t('common.errorGeneric');
      statusEl.classList.add('is-error');
      return;
    }
    const isLocalDevHost = typeof window !== 'undefined' && ['localhost', '127.0.0.1'].includes(window.location.hostname);
    if (apiRes.networkError && isLocalDevHost) {
      // Graceful fallback to local preview only when local dev API server is offline
      lastPublishedSlug = 'onizleme';
      statusEl.textContent = '';
      shareModal.open(`${origin}/g/onizleme`, 'onizleme', triggerEl);
      return;
    }
    statusEl.textContent = t('studio.publishError');
    statusEl.classList.add('is-error');
  }

  async function ensureScene(draft) {
    if (scene) return scene;
    if (!scenePromise) {
      scenePromise = import('../three/sceneManager.js').then(({ createConservatoryScene }) => {
        if (disposed) return null;
        const created = createConservatoryScene(stageEl, {
          initialMood: draft.atmosphere.defaultMood,
          onPinsProject: renderProjectedPins,
          onLoadingChange: (loading) => { loadingBadge.hidden = !loading; }
        });
        created.setSnow(Boolean(draft.atmosphere.defaultSnow));
        scene = created;
        return created;
      }).catch((err) => {
        scenePromise = null;
        throw err;
      });
    }
    return scenePromise;
  }

  async function ensureSceneAndLoad(item) {
    if (!item || disposed) return;
    const draft = getGiftDraft();
    const activeScene = await ensureScene(draft);
    if (!activeScene || disposed) return;

    const sig = item.kind === 'catalog'
      ? `cat:${item.bouquetId}`
      : `cus:${JSON.stringify(item.recipe)}`;
    if (sig === loadedSignature || sig === pendingSignature) {
      activeScene.setMood(draft.atmosphere.defaultMood);
      activeScene.setSnow(Boolean(draft.atmosphere.defaultSnow));
      return;
    }
    pendingSignature = sig;
    const { loadBouquetItem } = await import('../three/bouquets/index.js');
    if (disposed || activeScene !== scene) return;
    const ok = await activeScene.loadBouquet(async () => {
      const built = await loadBouquetItem(item);
      loadedPins = built.pins || [];
      return built;
    });
    if (pendingSignature === sig) pendingSignature = '';
    if (!ok || disposed || activeScene !== scene) return;
    loadedSignature = sig;
    activeScene.setMood(draft.atmosphere.defaultMood);
    activeScene.setSnow(Boolean(draft.atmosphere.defaultSnow));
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
    scenePromise = null;
    loadedSignature = '';
    pendingSignature = '';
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

  function createContextBanner(draft) {
    if (draft.editingSlug) {
      return el(
        'div',
        { className: 'studio-context-banner glass-panel' },
        el('span', { text: `${t('studio.editingBanner')} (${draft.editingSlug})` }),
        el('button', {
          type: 'button',
          className: 'btn-ghost-action',
          text: t('studio.startNewDraft'),
          onClick: () => {
            clearEditingSession();
            onNavigate?.('/studyo');
          }
        })
      );
    }
    const auth = getAuthState();
    if (!auth.authenticated) {
      return el(
        'div',
        { className: 'studio-context-banner glass-panel' },
        el('span', { text: t('studio.guestSyncHint') }),
        el('button', {
          type: 'button',
          className: 'btn-ghost-action',
          text: t('studio.guestSignInLink'),
          onClick: () => onNavigate?.('/hesabim')
        })
      );
    }
    return null;
  }

  function renderContextBanner() {
    clearAndAppend(contextBannerHost, createContextBanner(getGiftDraft()));
  }

  function createStudioTrayStrip(items) {
    return el(
      'div',
      { className: 'studio-tray-strip glass-panel' },
      el('div', { className: 'studio-tray-strip-head' },
        el('span', { text: t('studio.trayStripTitle', { count: items.length, max: CUSTOM_BUILDER_LIMITS.maxBouquetsPerGift }) }),
        items.length < CUSTOM_BUILDER_LIMITS.maxBouquetsPerGift
          ? el('button', {
              type: 'button',
              className: 'btn-ghost-action studio-remove-bouquet',
              text: t('studio.addMoreBouquet'),
              onClick: () => onNavigate?.('/dukkan')
            })
          : null
      ),
      el('div', { className: 'studio-tray-chips' },
        ...items.map((item, idx) =>
          el('div', { className: `studio-tray-chip${idx === activeBouquetIdx ? ' is-active' : ''}` },
            el('button', {
              type: 'button',
              className: 'studio-tray-select',
              text: `${idx + 1}. ${item.title}`,
              onClick: () => {
                activeBouquetIdx = idx;
                renderStudio();
              }
            }),
            el('button', {
              type: 'button',
              className: 'studio-tray-remove',
              'aria-label': t('tray.remove', { title: item.title }),
              text: '✕',
              onClick: () => {
                removeFromTray(idx);
                activeBouquetIdx = Math.max(0, Math.min(activeBouquetIdx, getTray().length - 1));
                loadedSignature = '';
                pendingSignature = '';
                renderStudio();
              }
            })
          )
        )
      )
    );
  }

  function renderStudio() {
    const items = getTray();
    if (items.length === 0) {
      renderEmptyState();
      return;
    }
    if (activeBouquetIdx >= items.length) activeBouquetIdx = Math.max(0, items.length - 1);
    const draft = getGiftDraft();
    shareBtn.textContent = draft.editingSlug ? t('studio.saveChangesBtn') : t('studio.shareBtn');
    applyRootMood(draft.atmosphere.defaultMood);

    const stageCol = el('div', { className: 'studio-stage-col' },
      el('section', { className: 'stage-card glass-panel' },
        el('div', { className: 'preview-stage-box' }, stageEl, pinsLayer, loadingBadge)
      ),
      createStudioTrayStrip(items),
      el('div', { className: 'studio-publish-bar glass-panel' }, statusEl, shareBtn, previewBtn),
      turnstileSlot
    );
    const editorCol = el('div', { className: 'studio-editor-col' }, stepTabsRow, stepHost);
    const shell = el('div', { className: 'studio-container' },
      el('header', { className: 'shop-header studio-header' },
        el('h1', { className: 'font-serif-display shop-title', text: t('studio.title') }),
        el('p', { className: 'shop-subtitle', text: t('studio.subtitle') })
      ),
      renderContextBanner(),
      contextBannerHost,
      el('div', { className: 'studio-grid' }, stageCol, editorCol)
    );
    clearAndAppend(container, shell);
    renderActiveStep();
    ensureSceneAndLoad(items[activeBouquetIdx]);
  }

  async function loadGiftForEditing(slug) {
    clearAndAppend(container, el('div', { className: 'page-container' },
      el('section', { className: 'placeholder-card glass-panel' },
        el('p', { className: 'shop-subtitle', text: t('studio.loadingEdit') })
      )
    ));
    const res = await fetchMyGiftForEdit(slug);
    if (disposed) return;
    if (!res.ok || !res.data?.gift) {
      clearAndAppend(container, el('div', { className: 'page-container' },
        el('section', { className: 'placeholder-card glass-panel' },
          el('p', { className: 'builder-status is-error', text: t('studio.editLoadError') }),
          el('button', { type: 'button', className: 'btn-primary-action', text: t('nav.account'), onClick: () => onNavigate?.('/hesabim') })
        )
      ));
      return;
    }
    replaceTray(res.data.gift.bouquets);
    loadExistingGiftIntoDraft(slug, res.data.gift, { hasLock: res.data.hasLock, lockHint: res.data.lockHint });
    loadedSignature = '';
    activeBouquetIdx = 0;
    renderStudio();
  }

  const unsubTray = onTrayChange(() => { syncValidationStatus(); });
  const unsubAuth = onAuthChange(() => { if (!editSlug && getTray().length > 0) renderContextBanner(); });
  if (editSlug) loadGiftForEditing(editSlug);
  else renderStudio();

  return {
    dispose() {
      disposed = true;
      unsubTray();
      unsubAuth();
      shareModal.dispose();
      scene?.dispose();
      scene = null;
      scenePromise = null;
      loadedSignature = '';
      pendingSignature = '';
    }
  };
}
