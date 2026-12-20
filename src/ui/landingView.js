import { t } from '../i18n/index.js';
import { createCrestLogo } from './crestLogo.js';
import { clearAndAppend, el } from './dom.js';

const SHOWCASE_OPTIONS = [
  { id: 'pembe-zambak-gul', mood: 'golden', labelKey: 'landing.showcaseFree' },
  { id: 'isiltili-gece-laleleri', mood: 'starlight', labelKey: 'landing.showcasePremium' }
];

const OCCASION_LINKS = [
  { filter: 'partner', labelKey: 'shop.filterPartner' },
  { filter: 'mother', labelKey: 'shop.filterMother' },
  { filter: 'sister-friend', labelKey: 'shop.filterSisterFriend' },
  { filter: 'support', labelKey: 'shop.filterSupport' }
];

export function mountLandingView(container, { onNavigate, rootClassTarget } = {}) {
  let scene = null;
  let disposed = false;
  let currentShowcaseId = SHOWCASE_OPTIONS[0].id;

  const showcaseStage = el('div', { className: 'landing-three-stage' });
  const showcaseLoading = el('span', { className: 'glass-pill stage-loading-badge', hidden: true, text: t('builder.loadingPreview') });

  const switchButtons = SHOWCASE_OPTIONS.map((opt) =>
    el('button', {
      type: 'button',
      className: `choice-chip${opt.id === currentShowcaseId ? ' is-active' : ''}`,
      'aria-pressed': String(opt.id === currentShowcaseId),
      text: t(opt.labelKey),
      dataset: { showcaseId: opt.id },
      onClick: () => selectShowcase(opt)
    })
  );

  function setRootMood(mood) {
    if (!rootClassTarget) return;
    rootClassTarget.classList.remove('mode-morning', 'mode-golden', 'mode-starlight');
    rootClassTarget.classList.add(`mode-${mood}`);
  }

  async function selectShowcase(opt) {
    currentShowcaseId = opt.id;
    setRootMood(opt.mood);
    for (const btn of switchButtons) {
      const active = btn.dataset.showcaseId === opt.id;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    }
    if (!scene || disposed) return;
    scene.setMood(opt.mood);
    const { loadCatalogBouquet } = await import('../three/bouquets/index.js');
    if (disposed || currentShowcaseId !== opt.id) return;
    await scene.loadBouquet(() => loadCatalogBouquet(opt.id));
  }

  const hero = el(
    'section',
    { className: 'landing-hero' },
    el('div', { className: 'landing-copy' },
      el('div', { className: 'landing-crest-row' },
        createCrestLogo({ size: 40 }),
        el('span', { className: 'landing-eyebrow', text: t('landing.eyebrow') })
      ),
      el('h1', { className: 'font-serif-display landing-title', text: t('landing.heroTitle') }),
      el('p', { className: 'landing-subtitle', text: t('landing.heroSubtitle') }),
      el('div', { className: 'landing-cta-row' },
        el('button', {
          type: 'button', className: 'btn-primary-action', text: t('landing.ctaShop'),
          onClick: () => onNavigate?.('/dukkan')
        }),
        el('button', {
          type: 'button', className: 'btn-ghost-action', text: t('landing.ctaBuilder'),
          onClick: () => onNavigate?.('/tasarla')
        })
      ),
      el('div', { className: 'landing-occasions' },
        el('span', { className: 'landing-occasions-label', text: t('landing.occasionsHeading') }),
        el('div', { className: 'chip-row' }, ...OCCASION_LINKS.map((item) =>
          el('button', {
            type: 'button', className: 'choice-chip', text: t(item.labelKey),
            onClick: () => onNavigate?.(`/dukkan?filter=${item.filter}`)
          })
        ))
      )
    ),
    el('div', { className: 'landing-showcase glass-panel' },
      el('div', { className: 'landing-showcase-head' },
        el('span', { className: 'landing-showcase-label', text: t('landing.showcaseLabel') }),
        el('div', { className: 'chip-row' }, ...switchButtons)
      ),
      el('div', { className: 'landing-stage-box' }, showcaseStage, showcaseLoading)
    )
  );

  const steps = el(
    'section',
    { className: 'landing-steps', 'aria-labelledby': 'landingStepsHeading' },
    el('h2', { id: 'landingStepsHeading', className: 'font-serif-display landing-steps-title', text: t('landing.stepsHeading') }),
    el('div', { className: 'landing-steps-grid' },
      el('article', { className: 'step-card glass-panel' },
        el('h3', { className: 'step-card-title', text: t('landing.step1Title') }),
        el('p', { className: 'step-card-body', text: t('landing.step1Body') })
      ),
      el('article', { className: 'step-card glass-panel' },
        el('h3', { className: 'step-card-title', text: t('landing.step2Title') }),
        el('p', { className: 'step-card-body', text: t('landing.step2Body') })
      ),
      el('article', { className: 'step-card glass-panel' },
        el('h3', { className: 'step-card-title', text: t('landing.step3Title') }),
        el('p', { className: 'step-card-body', text: t('landing.step3Body') })
      )
    )
  );

  clearAndAppend(container, el('div', { className: 'page-container' }, hero, steps));
  setRootMood('golden');

  (async () => {
    const [{ createConservatoryScene }, { loadCatalogBouquet }] = await Promise.all([
      import('../three/sceneManager.js'),
      import('../three/bouquets/index.js')
    ]);
    if (disposed) return;
    scene = createConservatoryScene(showcaseStage, {
      initialMood: SHOWCASE_OPTIONS[0].mood,
      onLoadingChange: (loading) => { showcaseLoading.hidden = !loading; }
    });
    await scene.loadBouquet(() => loadCatalogBouquet(currentShowcaseId));
  })();

  return {
    dispose() {
      disposed = true;
      scene?.dispose();
      scene = null;
    }
  };
}
