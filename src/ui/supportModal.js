import { getOAuthStartUrl } from '../api/authClient.js';
import {
  completeMockCheckout,
  createSupportCheckout,
  fetchPaymentConfig
} from '../api/paymentsClient.js';
import { t } from '../i18n/index.js';
import { localizeBouquet } from '../i18n/catalogLocale.js';
import { loadPublicConfig } from '../utils/turnstileClient.js';
import { getAuthState, hasEntitlement, onAuthChange, refreshAuth } from '../state/authState.js';
import { clearAndAppend, el } from './dom.js';
import { createAppleLogo, createGoogleLogo } from './oauthIcons.js';

function getProviderBadgeText(config) {
  const p = config?.provider;
  if (p === 'iyzico') return t('support.providerIyzico');
  if (p === 'lemonsqueezy') return t('support.providerLemon');
  if (p === 'paddle') return t('support.providerPaddle');
  if (p === 'mock') return t('support.providerMock');
  return t('support.providerGeneric');
}

export function createSupportModal({ onUnlocked, onAddAndGoStudio, onNavigate } = {}) {
  let activeBouquet = null;
  let openerEl = null;
  let paymentConfig = null;
  let authProviders = { google: false, apple: false };
  let confirmed = false;
  let busy = false;
  let statusMessage = '';
  let statusError = false;

  const bodyHost = el('div', { className: 'support-body' });
  const closeBtn = el('button', {
    type: 'button',
    className: 'preview-close-btn',
    'aria-label': t('support.close'),
    text: '✕',
    onClick: () => dialog.close()
  });

  const dialog = el(
    'dialog',
    { className: 'support-dialog glass-panel', closedby: 'any', 'aria-labelledby': 'supportDialogTitle' },
    closeBtn,
    bodyHost
  );

  // Safari fallback for declarative closedby="any"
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

  dialog.addEventListener('close', () => {
    activeBouquet = null;
    confirmed = false;
    busy = false;
    statusMessage = '';
    statusError = false;
    openerEl?.focus?.();
    openerEl = null;
  });

  document.body.appendChild(dialog);

  async function handleCheckoutClick() {
    if (!activeBouquet || busy) return;
    busy = true;
    statusMessage = t('common.loading');
    statusError = false;
    render();

    const bouquet = activeBouquet;
    const returnTo = `/hesabim?checkout_success=1&bouquet=${encodeURIComponent(bouquet.id)}`;
    const res = await createSupportCheckout(bouquet.id, returnTo);

    if (res.data?.alreadyOwned) {
      await refreshAuth();
      busy = false;
      confirmed = true;
      statusMessage = '';
      onUnlocked?.(bouquet);
      render();
      return;
    }

    if (res.ok && res.data?.provider === 'mock') {
      const done = await completeMockCheckout(bouquet.id, res.data.checkoutId);
      await refreshAuth();
      busy = false;
      if (done.ok && done.data?.unlocked) {
        confirmed = true;
        statusMessage = '';
        onUnlocked?.(bouquet);
      } else {
        statusMessage = t('common.errorGeneric');
        statusError = true;
      }
      render();
      return;
    }

    if (res.ok && res.data?.checkoutUrl) {
      statusMessage = t('support.checkoutRedirecting');
      render();
      window.location.assign(res.data.checkoutUrl);
      return;
    }

    busy = false;
    statusError = true;
    statusMessage = res.status === 503 || res.networkError
      ? t('support.notConfiguredNote')
      : t('common.errorGeneric');
    render();
  }

  function renderActionSection(bouquet, auth, owned) {
    if (confirmed) {
      return el('div', { className: 'support-confirm-box' },
        el('h3', { className: 'font-serif-display support-confirm-title', text: t('support.thankYouTitle') }),
        el('p', { className: 'account-muted', text: t('support.thankYouBody', { title: localizeBouquet(bouquet).name }) }),
        el('div', { className: 'support-cta-row' },
          el('button', {
            type: 'button',
            className: 'btn-primary-action',
            text: t('support.addAndGoStudio'),
            onClick: () => { dialog.close(); onAddAndGoStudio?.(bouquet); }
          }),
          el('button', {
            type: 'button',
            className: 'btn-ghost-action',
            text: t('support.goAccount'),
            onClick: () => { dialog.close(); onNavigate?.('/hesabim'); }
          })
        )
      );
    }

    if (owned) {
      return el('div', { className: 'support-action-box' },
        el('p', { className: 'account-muted', text: t('support.ownedReadyNote') }),
        el('button', {
          type: 'button',
          className: 'btn-primary-action',
          text: t('support.addAndGoStudio'),
          onClick: () => { dialog.close(); onAddAndGoStudio?.(bouquet); }
        })
      );
    }

    if (!auth.authenticated) {
      const returnPath = '/dukkan?filter=support';
      const googleBtn = authProviders.google
        ? el('a', { href: getOAuthStartUrl('google', returnPath), className: 'account-oauth-btn account-oauth-google' },
            createGoogleLogo(), el('span', { text: t('account.googleBtn') }))
        : el('button', { type: 'button', disabled: true, 'aria-disabled': 'true', className: 'account-oauth-btn account-oauth-google is-disabled' },
            createGoogleLogo(), el('span', { text: t('account.googleBtn') }));
      const appleBtn = authProviders.apple
        ? el('a', { href: getOAuthStartUrl('apple', returnPath), className: 'account-oauth-btn account-oauth-apple' },
            createAppleLogo(), el('span', { text: t('account.appleBtn') }))
        : el('button', { type: 'button', disabled: true, 'aria-disabled': 'true', className: 'account-oauth-btn account-oauth-apple is-disabled' },
            createAppleLogo(), el('span', { text: t('account.appleBtn') }));
      return el('div', { className: 'support-action-box' },
        el('p', { className: 'account-muted', text: !authProviders.google && !authProviders.apple ? t('account.oauthComingSoon') : t('support.signInToUnlock') }),
        el('div', { className: 'support-cta-row' }, googleBtn, appleBtn)
      );
    }

    const isUsd = paymentConfig?.currency === 'USD' && bouquet.priceUsdCents;
    const ctaLabel = paymentConfig?.mockEnabled
      ? t('support.mockCompleteCta')
      : isUsd
        ? t('support.unlockCtaUsd', { usd: (bouquet.priceUsdCents / 100).toFixed(2), price: bouquet.priceTry })
        : t('support.unlockCta', { price: bouquet.priceTry });

    return el('div', { className: 'support-action-box' },
      el('button', {
        type: 'button',
        className: 'btn-primary-action support-pay-btn',
        disabled: busy,
        text: ctaLabel,
        onClick: () => handleCheckoutClick()
      })
    );
  }

  function render() {
    if (!activeBouquet) return;
    const bouquet = activeBouquet;
    const auth = getAuthState();
    const owned = hasEntitlement(bouquet.id);
    const usdStr = bouquet.priceUsdCents ? `$${(bouquet.priceUsdCents / 100).toFixed(2)}` : '';

    clearAndAppend(
      bodyHost,
      el('span', {
        className: `shop-tier-badge${owned ? ' is-unlocked' : ' is-premium'}`,
        text: owned ? t('shop.unlockedBadge') : `✦ ${t('support.title')}`
      }),
      el('h2', { id: 'supportDialogTitle', className: 'font-serif-display support-title', text: localizeBouquet(bouquet).name }),
      el('p', { className: 'preview-botanical', text: bouquet.botanicalName }),
      el('div', { className: 'support-price-row' },
        el('strong', { className: 'support-price-main', text: `₺${bouquet.priceTry}` }),
        usdStr ? el('span', { className: 'support-price-sub', text: `(${usdStr})` }) : null,
        el('span', { className: 'support-price-note', text: t('support.oneTimeBadge') })
      ),
      el('div', { className: 'support-why-box' },
        el('h3', { className: 'support-why-heading', text: t('support.whyHeading') }),
        el('p', { className: 'account-muted', text: t('support.whyBody') })
      ),
      el('div', { className: 'support-trust-grid' },
        el('span', { className: 'support-trust-pill', text: `🔒 ${t('support.sslBadge')}` }),
        el('span', { className: 'support-trust-pill', text: `✓ ${getProviderBadgeText(paymentConfig)}` }),
        el('span', { className: 'support-trust-pill', text: `♾ ${t('support.permanentBadge')}` })
      ),
      renderActionSection(bouquet, auth, owned),
      statusMessage
        ? el('p', { className: `builder-status${statusError ? ' is-error' : ''}`, role: 'status', 'aria-live': 'polite', text: statusMessage })
        : null
    );
  }

  const unsubAuth = onAuthChange(() => { if (dialog.open) render(); });

  async function open(bouquet, triggerEl = null) {
    activeBouquet = bouquet;
    openerEl = triggerEl;
    confirmed = false;
    busy = false;
    statusMessage = '';
    statusError = false;
    render();
    dialog.showModal();

    const [cfgRes, pubCfg] = await Promise.all([
      paymentConfig ? Promise.resolve(null) : fetchPaymentConfig(),
      loadPublicConfig()
    ]);
    if (cfgRes?.ok && cfgRes.data) paymentConfig = cfgRes.data;
    if (pubCfg?.authProviders) authProviders = pubCfg.authProviders;
    if (dialog.open) render();
  }

  return {
    open,
    dispose() {
      unsubAuth();
      if (dialog.open) dialog.close();
      dialog.remove();
    }
  };
}
