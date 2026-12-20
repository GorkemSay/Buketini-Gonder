import { CUSTOM_BUILDER_LIMITS } from '../../shared/catalog.js';
import { customBouquetRecipeSchema } from '../../shared/schemas.js';
import { createConservatoryScene } from '../three/sceneManager.js';
import { formatPercent, t } from '../i18n/index.js';
import {
  addToTray,
  cloneDefaultRecipe,
  createCustomTrayItem,
  getTray,
  moveTrayItem,
  onTrayChange,
  removeFromTray
} from '../state/giftTray.js';
import { createBuilderControls } from './builderControls.js';
import { clearAndAppend, el } from './dom.js';

function stemCountForItem(item) {
  if (item.kind !== 'custom') return null;
  return (
    item.recipe.mainFlowers.reduce((s, e) => s + e.count, 0) +
    item.recipe.fillers.reduce((s, e) => s + e.count, 0)
  );
}

export function mountCustomBuilderView(container, { rootClassTarget = null } = {}) {
  let recipe = cloneDefaultRecipe();
  let customTitle = '';
  let statusMessage = '';
  let autoRotate = true;
  let snowEnabled = false;
  let activeMood = 'golden';
  let buildRaf = null;
  let buildTimer = null;

  const loadingBadge = el('span', { className: 'glass-pill stage-loading-badge', hidden: true, text: t('builder.loadingPreview') });
  const stageEl = el('div', { className: 'three-stage' });
  const slider = el('input', {
    id: 'builderBuildSlider', type: 'range', min: '0', max: '100', value: '100',
    className: 'conservatory-slider', 'aria-label': t('stage.buildPercentLabel')
  });
  const pctEl = el('span', { className: 'build-pct', text: formatPercent(100) });

  const autoBtn = el('button', {
    type: 'button', className: 'glass-pill tool-circle-btn is-active',
    'aria-label': t('stage.autoRotate'), text: '⟳'
  });
  const snowBtn = el('button', {
    type: 'button', className: 'glass-pill icon-pill-btn', 'aria-pressed': 'false'
  }, el('span', { 'aria-hidden': 'true', text: '❄' }), el('span', { text: t('moods.snow') }));

  const moodButtons = ['morning', 'golden', 'starlight'].map((m) =>
    el('button', {
      type: 'button',
      className: `mood-btn${m === activeMood ? ' is-active' : ''}`,
      'aria-pressed': String(m === activeMood),
      text: t(`moods.${m}`),
      dataset: { mood: m },
      onClick: () => setMood(m)
    })
  );

  const controlsHost = el('div', { className: 'builder-controls-col' });
  const trayTitleEl = el('span', { className: 'tray-title' });
  const trayListEl = el('div', { className: 'tray-slots' });
  const trayBar = el('aside', { className: 'tray-bar glass-panel', 'aria-label': t('tray.title', { count: 0, max: CUSTOM_BUILDER_LIMITS.maxBouquetsPerGift }) },
    el('div', { className: 'tray-bar-inner' }, trayTitleEl, trayListEl)
  );

  const stageToolbar = el('div', { className: 'stage-top-bar' },
    el('div', { className: 'mood-segmented glass-pill', role: 'group' }, ...moodButtons),
    el('div', { className: 'stage-right-tools' },
      snowBtn, autoBtn,
      el('button', { type: 'button', className: 'glass-pill tool-circle-btn', 'aria-label': t('stage.zoomIn'), text: '+', onClick: () => scene.zoomBy(0.84) }),
      el('button', { type: 'button', className: 'glass-pill tool-circle-btn', 'aria-label': t('stage.zoomOut'), text: '−', onClick: () => scene.zoomBy(1.18) }),
      el('button', { type: 'button', className: 'glass-pill tool-text-btn', text: t('stage.resetCamera'), onClick: () => { autoRotate = true; autoBtn.classList.add('is-active'); scene.resetCamera(); } })
    )
  );

  const buildBtn = el('button', {
    type: 'button', className: 'btn-primary-action build-play-btn', text: `❖ ${t('stage.buildBrickByBrick')}`,
    onClick: () => replayBuild()
  });

  const stageCol = el('div', { className: 'builder-stage-col' },
    el('section', { className: 'stage-card glass-panel', 'aria-label': t('builder.title') },
      stageToolbar, stageEl, loadingBadge
    ),
    el('section', { className: 'build-bar glass-panel' },
      buildBtn,
      el('div', { className: 'build-slider-wrap' }, slider, pctEl)
    )
  );

  const layout = el('div', { className: 'builder-container' },
    el('div', { className: 'builder-grid' }, stageCol, controlsHost)
  );

  clearAndAppend(container, layout, trayBar);

  const scene = createConservatoryScene(stageEl, {
    initialMood: activeMood,
    onLoadingChange: (loading) => { loadingBadge.hidden = !loading; }
  });

  function applyMoodClass(mood) {
    if (!rootClassTarget) return;
    rootClassTarget.classList.remove('mode-morning', 'mode-golden', 'mode-starlight');
    rootClassTarget.classList.add(`mode-${mood}`);
  }
  applyMoodClass(activeMood);

  function setMood(mood) {
    activeMood = mood;
    scene.setMood(mood);
    applyMoodClass(mood);
    for (const btn of moodButtons) {
      const active = btn.dataset.mood === mood;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    }
  }

  function updateSliderVisual(val) {
    slider.value = String(val);
    slider.style.setProperty('--progress', `${val}%`);
    pctEl.textContent = formatPercent(val);
  }

  function stopBuildAnim() {
    if (buildRaf !== null) { cancelAnimationFrame(buildRaf); buildRaf = null; }
  }

  function replayBuild() {
    stopBuildAnim();
    const start = performance.now();
    const duration = 2200;
    const step = (now) => {
      const frac = Math.min(1, (now - start) / duration);
      updateSliderVisual(Math.round(frac * 100));
      scene.setBuildProgress(frac);
      if (frac < 1) buildRaf = requestAnimationFrame(step);
      else buildRaf = null;
    };
    buildRaf = requestAnimationFrame(step);
  }

  autoBtn.addEventListener('click', () => {
    autoRotate = !autoRotate;
    autoBtn.classList.toggle('is-active', autoRotate);
    scene.setAutoRotate(autoRotate);
  });

  snowBtn.addEventListener('click', () => {
    snowEnabled = !snowEnabled;
    snowBtn.classList.toggle('is-active', snowEnabled);
    snowBtn.setAttribute('aria-pressed', String(snowEnabled));
    scene.setSnow(snowEnabled);
  });

  slider.addEventListener('input', (e) => {
    stopBuildAnim();
    const val = Number(e.target.value);
    updateSliderVisual(val);
    scene.setBuildProgress(val / 100);
  });
  updateSliderVisual(100);

  function schedulePreviewLoad(nextRecipe) {
    if (buildTimer) clearTimeout(buildTimer);
    buildTimer = setTimeout(() => {
      scene.loadBouquet(() => import('../three/bouquets/customAssembler.js').then((m) => m.assembleCustomBouquet(nextRecipe)));
    }, 60);
  }

  function renderTray(items) {
    const max = CUSTOM_BUILDER_LIMITS.maxBouquetsPerGift;
    trayTitleEl.textContent = t('tray.title', { count: items.length, max });
    trayBar.setAttribute('aria-label', trayTitleEl.textContent);
    if (items.length === 0) {
      clearAndAppend(trayListEl, el('span', { className: 'tray-empty', text: t('tray.empty') }));
      return;
    }
    clearAndAppend(trayListEl, ...items.map((item, idx) => {
      const stems = stemCountForItem(item);
      return el('div', { className: 'tray-slot' },
        el('span', { className: 'tray-slot-badge', text: item.kind === 'custom' ? t('tray.customBadge') : t('tray.catalogBadge') }),
        el('span', { className: 'tray-slot-title', text: item.title }),
        stems ? el('span', { className: 'tray-slot-meta', text: t('tray.stemCount', { count: stems }) }) : null,
        el('div', { className: 'tray-slot-actions' },
          idx > 0 ? el('button', { type: 'button', className: 'tray-icon-btn', 'aria-label': t('tray.moveLeft', { title: item.title }), text: '‹', onClick: () => moveTrayItem(idx, idx - 1) }) : null,
          idx < items.length - 1 ? el('button', { type: 'button', className: 'tray-icon-btn', 'aria-label': t('tray.moveRight', { title: item.title }), text: '›', onClick: () => moveTrayItem(idx, idx + 1) }) : null,
          el('button', { type: 'button', className: 'tray-icon-btn tray-remove-btn', 'aria-label': t('tray.remove', { title: item.title }), text: '✕', onClick: () => removeFromTray(idx) })
        )
      );
    }));
  }

  const controls = createBuilderControls(controlsHost, {
    onRecipeChange: (next) => {
      recipe = next;
      statusMessage = '';
      const check = customBouquetRecipeSchema.safeParse(recipe);
      if (check.success) schedulePreviewLoad(check.data);
      syncUI(check.success);
    },
    onTitleChange: (val) => { customTitle = val; statusMessage = ''; },
    onAddToTray: () => {
      const check = customBouquetRecipeSchema.safeParse(recipe);
      if (!check.success) return;
      const item = createCustomTrayItem(check.data, { title: customTitle });
      const res = addToTray(item);
      statusMessage = res.ok ? t('builder.addedToTray', { title: item.title }) : t('builder.trayFull');
      syncUI(check.success);
    },
    onReset: () => {
      recipe = cloneDefaultRecipe();
      customTitle = '';
      statusMessage = '';
      schedulePreviewLoad(recipe);
      syncUI(true);
    }
  });

  function syncUI(isValid = customBouquetRecipeSchema.safeParse(recipe).success) {
    const tray = getTray();
    controls.update({ recipe, title: customTitle, trayCount: tray.length, statusMessage, isValid });
    renderTray(tray);
  }

  const unsubTray = onTrayChange(() => syncUI());
  syncUI(true);
  schedulePreviewLoad(recipe);

  function dispose() {
    stopBuildAnim();
    if (buildTimer) clearTimeout(buildTimer);
    unsubTray();
    scene.dispose();
  }

  return { dispose };
}
