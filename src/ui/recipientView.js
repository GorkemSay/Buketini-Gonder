import { getBouquetById } from '../../shared/catalog.js';
import { createChimeEngine } from '../audio/chimes.js';
import { formatPercent, t } from '../i18n/index.js';
import { buildValidatedGiftPayload, DEFAULT_GIFT_DRAFT, loadLocalPreviewGift } from '../state/giftDraft.js';
import { createCatalogTrayItem } from '../state/giftTray.js';
import { fetchGiftBySlug, submitAbuseReport, unlockGiftBySlug } from '../api/giftsClient.js';
import { getTurnstileToken } from '../utils/turnstileClient.js';
import { createCrestLogo } from './crestLogo.js';
import { createEnvelopeOverlay, createLetterDialog } from './recipientOverlays.js';
import { createRecipientDetailsCard } from './recipientDetails.js';
import { createShareModal } from './shareModal.js';
import { clearAndAppend, el } from './dom.js';

function resolveDemoGift() {
  const res = buildValidatedGiftPayload(DEFAULT_GIFT_DRAFT, [
    createCatalogTrayItem('pembe-zambak-gul'),
    createCatalogTrayItem('gunesli-aycicegi-papatya'),
    createCatalogTrayItem('isiltili-gece-laleleri')
  ]);
  return res.success ? res.data : null;
}

function renderRecipientNotFound(container, onNavigate) {
  clearAndAppend(
    container,
    el('div', { className: 'page-container' },
      el('section', { className: 'placeholder-card glass-panel' },
        createCrestLogo({ size: 48 }),
        el('h1', { className: 'font-serif-display shop-title', text: t('recipient.notFoundTitle') }),
        el('p', { className: 'shop-subtitle', text: t('recipient.notFoundBody') }),
        el('button', { type: 'button', className: 'btn-primary-action', text: t('recipient.backHome'), onClick: () => onNavigate?.('/') })
      )
    )
  );
}

export function mountRecipientView(container, { slug, onNavigate, rootClassTarget } = {}) {
  const localGift = loadLocalPreviewGift(slug) || (slug === 'ornek' ? resolveDemoGift() : null);
  let activeDisposer = () => {};
  let cancelled = false;

  if (localGift) {
    return mountResolvedGift(container, { slug, gift: localGift, onNavigate, rootClassTarget });
  }

  clearAndAppend(
    container,
    el('div', { className: 'page-container' },
      el('section', { className: 'placeholder-card glass-panel' },
        createCrestLogo({ size: 44 }),
        el('p', { className: 'shop-subtitle', text: t('recipient.loadingGift') })
      )
    )
  );

  (async () => {
    const res = await fetchGiftBySlug(slug);
    if (cancelled) return;
    if (!res.ok || !res.data) {
      renderRecipientNotFound(container, onNavigate);
      return;
    }
    if (res.data.locked) {
      const lockedMood = res.data.atmosphere?.defaultMood || 'golden';
      if (rootClassTarget) {
        rootClassTarget.classList.remove('mode-morning', 'mode-golden', 'mode-starlight');
        rootClassTarget.classList.add(`mode-${lockedMood}`);
      }
      const envOnly = createEnvelopeOverlay({
        gift: {
          envelope: res.data.envelope,
          atmosphere: { defaultMood: lockedMood },
          lock: { hint: res.data.lockHint || '' }
        },
        onMoodChange: (m) => {
          if (!rootClassTarget) return;
          rootClassTarget.classList.remove('mode-morning', 'mode-golden', 'mode-starlight');
          rootClassTarget.classList.add(`mode-${m}`);
        },
        onVerifyLock: async (secret) => {
          const unlockRes = await unlockGiftBySlug(slug, secret);
          if (!unlockRes.ok || !unlockRes.data?.gift) return false;
          if (!cancelled) {
            activeDisposer = mountResolvedGift(container, {
              slug, gift: unlockRes.data.gift, onNavigate, rootClassTarget, skipEnvelope: true
            }).dispose;
          }
          return true;
        },
        onBreakSeal: () => {}
      });
      clearAndAppend(container, envOnly.el);
      return;
    }
    activeDisposer = mountResolvedGift(container, {
      slug, gift: res.data.gift, onNavigate, rootClassTarget
    }).dispose;
  })();

  return {
    dispose() {
      cancelled = true;
      activeDisposer();
    }
  };
}

function mountResolvedGift(container, { slug, gift, onNavigate, rootClassTarget, skipEnvelope = false } = {}) {

  let activeIdx = 0;
  let activeMood = gift.atmosphere.defaultMood || 'golden';
  let snowOn = Boolean(gift.atmosphere.defaultSnow);
  let chimesOn = false;
  let autoRotate = true;
  let buildRaf = null;
  let scene = null;
  let disposed = false;
  let loadedPins = [];

  const isPreviewMode = slug === 'onizleme';
  const chimes = createChimeEngine();
  chimes.setSnowMode(snowOn);
  const shareModal = isPreviewMode ? createShareModal() : null;

  const applyRootMood = (mood) => {
    if (!rootClassTarget) return;
    rootClassTarget.classList.remove('mode-morning', 'mode-golden', 'mode-starlight');
    rootClassTarget.classList.add(`mode-${mood}`);
  };
  applyRootMood(activeMood);

  // Stage & Popover
  const stageEl = el('div', { className: 'three-stage recipient-three-stage' });
  const pinsLayer = el('div', { className: 'pins-layer' });
  const stageBadge = el('span', { className: 'glass-pill stage-badge' });
  const popTitle = el('div', { className: 'pin-popover-title' });
  const popText = el('p', { className: 'font-serif-display pin-popover-text' });
  const pinPopover = el('div', { className: 'pin-popover glass-panel', hidden: true },
    el('div', { className: 'pin-popover-inner' },
      el('div', {}, popTitle, popText),
      el('button', { type: 'button', className: 'pin-popover-close', 'aria-label': t('recipient.closePinNote'), text: '✕', onClick: () => { pinPopover.hidden = true; } })
    )
  );
  const loadingBadge = el('span', { className: 'glass-pill stage-loading-badge', hidden: true, text: t('builder.loadingPreview') });
  const autoBtn = el('button', { type: 'button', className: 'glass-pill tool-circle-btn is-active', 'aria-label': t('stage.autoRotate'), text: '⟳' });
  const snowBtn = el('button', { type: 'button', className: `glass-pill icon-pill-btn${snowOn ? ' is-active' : ''}`, 'aria-pressed': String(snowOn) },
    el('span', { 'aria-hidden': 'true', text: '❄' }), el('span', { text: t('moods.snow') })
  );
  const chimesBtn = el('button', { type: 'button', className: 'glass-pill icon-pill-btn', 'aria-pressed': 'false' },
    el('span', { 'aria-hidden': 'true', text: '♪' }), el('span', { text: t('moods.chimes') })
  );
  const moodBtns = ['morning', 'golden', 'starlight'].map((m) =>
    el('button', {
      type: 'button', className: `mood-btn${m === activeMood ? ' is-active' : ''}`,
      dataset: { mood: m }, 'aria-pressed': String(m === activeMood), text: t(`moods.${m}`),
      onClick: () => setMood(m)
    })
  );

  // Build scrubber bar
  const slider = el('input', { type: 'range', min: '0', max: '100', value: '100', className: 'conservatory-slider', 'aria-label': t('stage.buildPercentLabel') });
  const pctEl = el('span', { className: 'build-pct', text: formatPercent(100) });
  const bouquetTabsGrid = el('div', { className: `bouquet-tabs-grid count-${gift.bouquets.length}` });
  const detailsCard = createRecipientDetailsCard({ onFocusPin: (pinMeta) => focusAndShowPin(pinMeta) });
  const pinChipMap = new Map();

  const header = el('header', { className: 'site-header' },
    el('div', { className: 'header-inner' },
      el('div', { className: 'brand-lockup' },
        createCrestLogo({ size: 38 }),
        el('div', { className: 'brand-titles' },
          el('span', { className: 'site-title font-serif-display', text: t('brand.conservatory') }),
          el('span', { className: 'site-dedication', text: gift.envelope.addressedTo })
        )
      ),
      el('div', { className: 'recipient-header-controls' },
        el('div', { className: 'mood-segmented glass-pill', role: 'group' }, ...moodBtns),
        el('div', { className: 'stage-right-tools' },
          isPreviewMode
            ? el('button', {
                type: 'button',
                className: 'glass-pill icon-pill-btn preview-back-btn',
                text: t('recipient.backToStudio'),
                onClick: () => onNavigate?.('/studyo')
              })
            : null,
          snowBtn, chimesBtn,
          el('button', { type: 'button', className: 'glass-pill icon-pill-btn', text: `✉ ${t('envelope.replayLetter')}`, onClick: () => replayEnvelope() }),
          shareModal ? el('button', { type: 'button', className: 'glass-pill icon-pill-btn', text: t('studio.shareBtn'), onClick: (e) => shareModal.open('', slug, e.currentTarget) }) : null
        )
      )
    )
  );

  const stageSection = el('section', { className: 'stage-card glass-panel' },
    el('div', { className: 'preview-stage-box' },
      stageEl, pinsLayer,
      el('div', { className: 'stage-badge-wrap' }, stageBadge),
      el('div', { className: 'stage-camera-tools' },
        autoBtn,
        el('button', { type: 'button', className: 'glass-pill tool-circle-btn', 'aria-label': t('stage.zoomIn'), text: '+', onClick: () => scene?.zoomBy(0.84) }),
        el('button', { type: 'button', className: 'glass-pill tool-circle-btn', 'aria-label': t('stage.zoomOut'), text: '−', onClick: () => scene?.zoomBy(1.18) }),
        el('button', { type: 'button', className: 'glass-pill tool-text-btn', text: t('stage.resetCamera'), onClick: () => { autoRotate = true; autoBtn.classList.add('is-active'); scene?.resetCamera(); } })
      ),
      pinPopover, loadingBadge,
      el('div', { className: 'stage-hint-wrap' },
        el('div', { className: 'glass-pill stage-hint' },
          el('span', { text: t('stage.rotateHint') }),
          el('span', { 'aria-hidden': 'true', text: '·' }),
          el('span', { text: t('stage.pinsHint') })
        )
      )
    )
  );

  const buildBar = el('section', { className: 'build-bar glass-panel' },
    el('button', { type: 'button', className: 'btn-primary-action build-play-btn', text: `❖ ${t('stage.buildBrickByBrick')}`, onClick: () => replayBuild() }),
    el('div', { className: 'build-slider-wrap' }, slider, pctEl)
  );

  const isDemoOrPreview = slug === 'onizleme' || slug === 'ornek';
  const reportBtn = !isDemoOrPreview
    ? el('button', {
        type: 'button',
        className: 'recipient-report-link',
        text: t('recipient.reportBtn'),
        onClick: () => openReportDialog()
      })
    : null;

  let reportDialog = null;
  function openReportDialog() {
    if (!reportDialog) {
      const reasonSelect = el('select', { className: 'builder-input' },
        ...['spam', 'harassment', 'inappropriate', 'other'].map((key) =>
          el('option', { value: key, text: t(`recipient.reportReasons.${key}`) })
        )
      );
      const detailsArea = el('textarea', {
        className: 'builder-input studio-textarea',
        rows: '3',
        maxlength: '500',
        placeholder: t('recipient.reportDetailsPlaceholder')
      });
      const reportStatus = el('p', { className: 'builder-status', role: 'status', 'aria-live': 'polite' });
      const tsSlot = el('div', { className: 'studio-turnstile-slot' });
      const submitBtn = el('button', { type: 'submit', className: 'btn-primary-action', text: t('recipient.reportSubmit') });
      const form = el('form', {
        className: 'share-body',
        onSubmit: async (e) => {
          e.preventDefault();
          submitBtn.disabled = true;
          reportStatus.textContent = t('common.sending');
          const token = await getTurnstileToken(tsSlot, {
            action: 'report_gift',
            onChallenge: () => { reportStatus.textContent = t('common.verifying'); }
          });
          reportStatus.textContent = t('common.sending');
          const res = await submitAbuseReport({ slug, reason: reasonSelect.value, details: detailsArea.value.trim(), turnstileToken: token });
          submitBtn.disabled = false;
          if (res.ok) {
            reportStatus.textContent = t('recipient.reportSuccess');
            detailsArea.value = '';
          } else {
            reportStatus.textContent = t('common.errorGeneric');
          }
        }
      },
      el('h2', { className: 'font-serif-display preview-title', text: t('recipient.reportTitle') }),
      el('label', { className: 'builder-label', text: t('recipient.reportReasonLabel') }),
      reasonSelect, detailsArea, tsSlot,
      el('div', { className: 'share-actions-row' },
        submitBtn,
        el('button', { type: 'button', className: 'btn-ghost-action', text: t('common.close'), onClick: () => reportDialog.close() })
      ),
      reportStatus);
      reportDialog = el('dialog', { className: 'share-dialog glass-panel', closedby: 'any' }, form);
      document.body.appendChild(reportDialog);
    }
    reportDialog.showModal();
  }

  const mainShell = el('div', { className: 'recipient-main-shell', inert: true },
    header,
    el('div', { className: 'recipient-container' }, stageSection, buildBar, bouquetTabsGrid, detailsCard.el),
    el('footer', { className: 'recipient-footer' }, el('span', { text: t('recipient.footerTag') }), reportBtn)
  );

  const letterDialog = createLetterDialog({ gift, onAfterClose: () => { replayBuild(); } });
  const envelope = createEnvelopeOverlay({
    gift,
    onMoodChange: (m) => setMood(m),
    onBackToStudio: isPreviewMode ? () => onNavigate?.('/studyo') : null,
    onVerifyLock: async (input) => Boolean(gift.lock && input === gift.lock.secret),
    onBreakSeal: () => {
      envelope.hide();
      mainShell.inert = false;
      if (gift.atmosphere.defaultChimes && !chimesOn) toggleChimes();
      else chimes.playAccentChime();
      letterDialog.open();
    }
  });

  clearAndAppend(container, mainShell, envelope.el);
  if (skipEnvelope) {
    envelope.hide();
    mainShell.inert = false;
    letterDialog.open();
  }

  function setMood(mood) {
    activeMood = mood;
    applyRootMood(mood);
    scene?.setMood(mood);
    envelope.setMood(mood);
    for (const b of moodBtns) {
      const active = b.dataset.mood === mood;
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-pressed', String(active));
    }
  }

  function toggleChimes() {
    chimesOn = chimes.toggle();
    chimesBtn.classList.toggle('is-active', chimesOn);
    chimesBtn.setAttribute('aria-pressed', String(chimesOn));
  }

  function replayEnvelope() {
    pinPopover.hidden = true;
    mainShell.inert = true;
    envelope.show();
  }

  function updateSlider(val) {
    slider.value = String(val);
    slider.style.setProperty('--progress', `${val}%`);
    pctEl.textContent = formatPercent(val);
  }

  function stopBuild() { if (buildRaf !== null) { cancelAnimationFrame(buildRaf); buildRaf = null; } }
  function replayBuild() {
    stopBuild();
    const start = performance.now();
    const tick = (now) => {
      const frac = Math.min(1, (now - start) / 2300);
      updateSlider(Math.round(frac * 100));
      scene?.setBuildProgress(frac);
      if (frac < 1) buildRaf = requestAnimationFrame(tick); else buildRaf = null;
    };
    buildRaf = requestAnimationFrame(tick);
  }

  function focusAndShowPin(pinMeta) {
    if (!pinMeta) return;
    popTitle.textContent = `✦ ${pinMeta.label}`;
    popText.textContent = pinMeta.text;
    pinPopover.hidden = false;
    const anchor = loadedPins.find((p) => p.id === pinMeta.id);
    if (anchor?.camera) scene?.focusCameraOn(anchor.camera);
    chimes.playAccentChime();
  }

  function renderProjectedPins(projected) {
    const item = gift.bouquets[activeIdx];
    const seen = new Set();
    for (const entry of projected) {
      const id = entry.pin.id;
      seen.add(id);
      const pinMeta = item.pins?.find((p) => p.id === id) || { id, label: id, text: '' };
      let btn = pinChipMap.get(id);
      if (!btn) {
        btn = el('button', { type: 'button', className: 'stage-pin-chip glass-pill', onClick: () => focusAndShowPin(pinMeta) });
        pinChipMap.set(id, btn);
        pinsLayer.appendChild(btn);
      }
      btn.textContent = `✦ ${pinMeta.label}`;
      btn.hidden = !entry.visible;
      btn.classList.toggle('is-behind', Boolean(entry.behind));
      btn.style.left = `${entry.x}px`;
      btn.style.top = `${entry.y}px`;
    }
    for (const [id, btn] of pinChipMap.entries()) {
      if (!seen.has(id)) { btn.remove(); pinChipMap.delete(id); }
    }
  }

  async function selectBouquet(idx) {
    activeIdx = idx;
    pinPopover.hidden = true;
    const item = gift.bouquets[idx];
    const catalogMeta = item.kind === 'catalog' ? getBouquetById(item.bouquetId) : null;
    stageBadge.textContent = `${idx + 1}/${gift.bouquets.length} · ${item.title}`;
    detailsCard.update(item, t(`moods.${activeMood}`));
    clearAndAppend(bouquetTabsGrid, ...gift.bouquets.map((b, i) => {
      const isPrem = b.kind === 'catalog' && getBouquetById(b.bouquetId)?.tier === 'premium';
      return el('button', {
        type: 'button',
        className: `bouquet-tab glass-panel${i === activeIdx ? ' is-active' : ''}${isPrem ? ' is-premium' : ''}`,
        'aria-pressed': String(i === activeIdx),
        onClick: () => selectBouquet(i)
      },
      el('span', { className: 'bouquet-tab-num', text: String(i + 1).padStart(2, '0') }),
      el('span', { className: 'font-serif-display bouquet-tab-title', text: b.title }));
    }));
    if (catalogMeta?.defaultMood && idx !== 0) setMood(catalogMeta.defaultMood);
    if (!scene || disposed) return;
    const { loadBouquetItem } = await import('../three/bouquets/index.js');
    if (disposed || activeIdx !== idx) return;
    await scene.loadBouquet(async () => {
      const built = await loadBouquetItem(item);
      loadedPins = built.pins || [];
      return built;
    });
  }

  autoBtn.addEventListener('click', () => { autoRotate = !autoRotate; autoBtn.classList.toggle('is-active', autoRotate); scene?.setAutoRotate(autoRotate); });
  snowBtn.addEventListener('click', () => { snowOn = !snowOn; snowBtn.classList.toggle('is-active', snowOn); snowBtn.setAttribute('aria-pressed', String(snowOn)); scene?.setSnow(snowOn); chimes.setSnowMode(snowOn); });
  chimesBtn.addEventListener('click', toggleChimes);
  slider.addEventListener('input', (e) => { stopBuild(); const v = Number(e.target.value); updateSlider(v); scene?.setBuildProgress(v / 100); });
  updateSlider(100);

  (async () => {
    const { createConservatoryScene } = await import('../three/sceneManager.js');
    if (disposed) return;
    scene = createConservatoryScene(stageEl, {
      initialMood: activeMood,
      onPinsProject: renderProjectedPins,
      onLoadingChange: (loading) => { loadingBadge.hidden = !loading; }
    });
    scene.setSnow(snowOn);
    await selectBouquet(0);
  })();

  selectBouquet(0);

  return {
    dispose() {
      disposed = true;
      stopBuild();
      chimes.dispose();
      shareModal?.dispose();
      letterDialog.dispose();
      reportDialog?.remove();
      scene?.dispose();
      scene = null;
    }
  };
}
