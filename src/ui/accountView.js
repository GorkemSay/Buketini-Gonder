import { getBouquetById } from '../../shared/catalog.js';
import { devMockLogin, fetchMyGifts, logoutSession } from '../api/authClient.js';
import { deleteGift } from '../api/giftsClient.js';
import { completeMockCheckout } from '../api/paymentsClient.js';
import { loadPublicConfig } from '../utils/turnstileClient.js';
import { t } from '../i18n/index.js';
import { getAuthState, hasEntitlement, refreshAuth, setAuthSnapshot } from '../state/authState.js';
import { clearEditingSession } from '../state/giftDraft.js';
import { addToTray, createCatalogTrayItem, getTray } from '../state/giftTray.js';
import {
  createGiftListSection,
  createSignInCard,
  createUnlockedGallerySection
} from './accountSections.js';
import { clearAndAppend, el } from './dom.js';
import { createShareModal } from './shareModal.js';

export function mountAccountView(container, { query = {}, onNavigate, rootClassTarget } = {}) {
  let disposed = false;
  let gifts = [];
  let loading = true;
  let activeShareSlug = '';
  let checkoutConfirmedBouquet = null;
  const checkoutNoticeKey = query.checkout_failed === '1'
    ? 'support.checkoutFailedBanner'
    : query.checkout_pending === '1' ? 'support.checkoutPendingBanner' : '';
  let authProviders = { google: false, apple: false };
  const statusEl = el('p', { className: 'builder-status account-status', role: 'status', 'aria-live': 'polite' });
  const shareModal = createShareModal({
    onOpenGift: (targetPath) => { if (activeShareSlug) onNavigate?.(targetPath || `/m/${activeShareSlug}`); }
  });

  if (rootClassTarget) {
    rootClassTarget.classList.remove('mode-morning', 'mode-starlight');
    rootClassTarget.classList.add('mode-golden');
  }

  function setStatus(message, isError = false) {
    statusEl.textContent = message || '';
    statusEl.classList.toggle('is-error', Boolean(isError));
  }

  async function handleDevLogin() {
    setStatus(t('common.loading'));
    const res = await devMockLogin();
    if (disposed) return;
    if (!res.ok || !res.data?.authenticated) {
      setStatus(t('common.errorGeneric'), true);
      return;
    }
    setAuthSnapshot({ ...res.data, devMockAuthEnabled: true });
    await loadDashboard();
  }

  async function handleLogout() {
    await logoutSession();
    if (disposed) return;
    const prev = getAuthState();
    setAuthSnapshot({ authenticated: false, user: null, entitlements: [], devMockAuthEnabled: prev.devMockAuthEnabled });
    gifts = [];
    setStatus('');
    render();
  }

  async function handleDeleteGift(slug) {
    const res = await deleteGift(slug);
    if (disposed) return;
    if (!res.ok) {
      setStatus(t('common.errorGeneric'), true);
      return;
    }
    gifts = gifts.filter((g) => g.slug !== slug);
    setStatus(t('account.deletedStatus'));
    render();
  }

  function handleReusePremium(bouquet) {
    clearEditingSession();
    const res = addToTray(createCatalogTrayItem(bouquet.id));
    if (!res.ok) {
      setStatus(t('builder.trayFull'), true);
      return;
    }
    setStatus(t('account.reusedToast', { title: bouquet.nameTr }));
    onNavigate?.('/studyo');
  }

  function createProfileBar(auth) {
    const initial = (auth.user?.displayName || auth.user?.email || 'B').trim().charAt(0).toUpperCase();
    const trayCount = getTray().length;
    return el(
      'section',
      { className: 'account-profile-bar glass-panel' },
      el(
        'div',
        { className: 'account-profile-info' },
        el('div', { className: 'account-avatar', 'aria-hidden': 'true', text: initial }),
        el('div', {},
          el('p', { className: 'account-profile-eyebrow', text: t('account.profileSignedInAs') }),
          el('h2', { className: 'font-serif-display account-profile-name', text: auth.user?.displayName || '' }),
          auth.user?.email ? el('p', { className: 'account-muted', text: auth.user.email }) : null
        )
      ),
      el(
        'div',
        { className: 'account-profile-actions' },
        trayCount > 0
          ? el('button', {
              type: 'button',
              className: 'btn-primary-action',
              text: t('account.continueDraftBtn', { count: trayCount }),
              onClick: () => onNavigate?.('/studyo')
            })
          : null,
        el('button', {
          type: 'button',
          className: 'btn-ghost-action',
          text: t('account.signOutBtn'),
          onClick: () => handleLogout()
        })
      )
    );
  }

  function render() {
    if (disposed) return;
    const auth = getAuthState();
    const header = el(
      'header',
      { className: 'shop-header account-header' },
      el('h1', { className: 'font-serif-display shop-title', text: t('account.title') }),
      el('p', { className: 'shop-subtitle', text: t('account.subtitle') })
    );

    if (loading) {
      clearAndAppend(container, el('div', { className: 'page-container account-container' },
        header,
        el('p', { className: 'account-muted', text: t('common.loading') })
      ));
      return;
    }

    if (!auth.authenticated) {
      clearAndAppend(container, el('div', { className: 'page-container account-container' },
        header,
        createSignInCard({
          devMockAuthEnabled: auth.devMockAuthEnabled,
          authProviders,
          trayCount: getTray().length,
          apiOffline: auth.apiOffline,
          onDevLogin: handleDevLogin,
          onNavigate,
          statusEl
        })
      ));
      return;
    }

    clearAndAppend(container, el('div', { className: 'page-container account-container' },
      header,
      checkoutConfirmedBouquet
        ? el('div', { className: 'account-confirm-banner glass-panel', role: 'status' },
            el('span', {
              text: checkoutConfirmedBouquet.nameTr
                ? t('support.thankYouBody', { title: checkoutConfirmedBouquet.nameTr })
                : t('support.returnConfirmedBanner')
            })
          )
        : checkoutNoticeKey
          ? el('div', { className: 'account-confirm-banner glass-panel', role: 'status' }, el('span', { text: t(checkoutNoticeKey) }))
          : null,
      createProfileBar(auth),
      statusEl,
      createGiftListSection({
        gifts,
        onEdit: (slug) => onNavigate?.(`/studyo?edit=${encodeURIComponent(slug)}`),
        onOpenLive: (slug) => onNavigate?.(`/g/${encodeURIComponent(slug)}`),
        onShare: (gift, triggerEl) => {
          activeShareSlug = gift.slug;
          const origin = typeof window !== 'undefined' ? window.location.origin : '';
          shareModal.open(`${origin}/g/${gift.slug}`, gift.slug, triggerEl);
        },
        onDelete: handleDeleteGift,
        onNavigate
      }),
      createUnlockedGallerySection({
        entitlements: auth.entitlements,
        onReuse: handleReusePremium,
        onNavigate
      })
    ));
  }

  async function loadDashboard() {
    loading = true;
    render();
    let [auth, pubCfg] = await Promise.all([refreshAuth(), loadPublicConfig()]);
    if (disposed) return;
    authProviders = pubCfg?.authProviders || { google: false, apple: false };
    if (auth.authenticated && query.mock_checkout === '1' && query.bouquetId && !hasEntitlement(query.bouquetId)) {
      await completeMockCheckout(query.bouquetId, query.checkoutId || '');
      auth = await refreshAuth();
      if (disposed) return;
    }
    if (auth.authenticated && (query.checkout_success === '1' || query.mock_checkout === '1')) {
      const targetId = query.bouquet || query.bouquetId || '';
      checkoutConfirmedBouquet = getBouquetById(targetId) || { nameTr: '' };
    }
    if (auth.authenticated) {
      const res = await fetchMyGifts();
      if (disposed) return;
      gifts = res.ok && Array.isArray(res.data?.gifts) ? res.data.gifts : [];
    } else {
      gifts = [];
    }
    loading = false;
    render();
  }

  loadDashboard();

  return {
    dispose() {
      disposed = true;
      shareModal.dispose();
    }
  };
}
