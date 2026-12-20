import { CURATED_BOUQUETS } from '../../shared/catalog.js';
import { getOAuthStartUrl } from '../api/authClient.js';
import { getLocale, t } from '../i18n/index.js';
import { localizeBouquet } from '../i18n/catalogLocale.js';
import { el } from './dom.js';
import { createAppleLogo, createGoogleLogo } from './oauthIcons.js';

function formatDateTr(iso) {
  if (!iso) return '';
  try {
    const tag = getLocale() === 'en' ? 'en-US' : 'tr-TR';
    return new Date(iso).toLocaleDateString(tag, { day: 'numeric', month: 'short', year: 'numeric' });
  } catch {
    return '';
  }
}

export function createSignInCard({
  devMockAuthEnabled,
  authProviders = { google: false, apple: false },
  trayCount,
  apiOffline,
  onDevLogin,
  onNavigate,
  statusEl
}) {
  const googleEnabled = Boolean(authProviders?.google);
  const appleEnabled = Boolean(authProviders?.apple);
  const noneConfigured = !googleEnabled && !appleEnabled;

  const googleBtn = googleEnabled
    ? el('a', { href: getOAuthStartUrl('google', '/hesabim'), className: 'account-oauth-btn account-oauth-google' },
        createGoogleLogo(), el('span', { text: t('account.googleBtn') }))
    : el('button', { type: 'button', disabled: true, 'aria-disabled': 'true', className: 'account-oauth-btn account-oauth-google is-disabled' },
        createGoogleLogo(), el('span', { text: t('account.googleBtn') }));

  const appleBtn = appleEnabled
    ? el('a', { href: getOAuthStartUrl('apple', '/hesabim'), className: 'account-oauth-btn account-oauth-apple' },
        createAppleLogo(), el('span', { text: t('account.appleBtn') }))
    : el('button', { type: 'button', disabled: true, 'aria-disabled': 'true', className: 'account-oauth-btn account-oauth-apple is-disabled' },
        createAppleLogo(), el('span', { text: t('account.appleBtn') }));

  return el(
    'section',
    { className: 'account-signin-card glass-panel' },
    el('h2', { className: 'font-serif-display account-section-title', text: t('account.signInHeading') }),
    el('p', { className: 'account-muted', text: t('account.signInBody') }),
    apiOffline ? el('p', { className: 'builder-status is-error', text: t('account.apiOfflineNote') }) : null,
    el('div', { className: 'account-oauth-row' }, googleBtn, appleBtn),
    noneConfigured && !apiOffline
      ? el('p', { className: 'account-draft-note', text: t('account.oauthComingSoon') })
      : null,
    devMockAuthEnabled
      ? el(
          'div',
          { className: 'account-dev-box' },
          el('button', {
            type: 'button',
            className: 'btn-ghost-action',
            text: t('account.devLoginBtn'),
            onClick: () => onDevLogin?.()
          }),
          el('span', { className: 'account-dev-hint', text: t('account.devLoginHint') })
        )
      : null,
    statusEl,
    el('p', { className: 'account-draft-note', text: t('account.draftSafeNote') }),
    trayCount > 0
      ? el('button', {
          type: 'button',
          className: 'btn-ghost-action account-draft-btn',
          text: t('account.continueDraftBtn', { count: trayCount }),
          onClick: () => onNavigate?.('/studyo')
        })
      : null
  );
}

function createGiftCard(gift, { onEdit, onOpenLive, onShare, onDelete }) {
  let confirmingDelete = false;
  const actionsWrap = el('div', { className: 'account-gift-actions' });

  function renderActions() {
    if (confirmingDelete) {
      actionsWrap.replaceChildren(
        el('button', {
          type: 'button',
          className: 'btn-danger-action',
          text: t('account.confirmDelete'),
          onClick: () => onDelete?.(gift.slug)
        }),
        el('button', {
          type: 'button',
          className: 'btn-ghost-action',
          text: t('common.cancel'),
          onClick: () => { confirmingDelete = false; renderActions(); }
        })
      );
      return;
    }

    actionsWrap.replaceChildren(
      el('button', {
        type: 'button',
        className: 'btn-primary-action',
        text: t('account.editInStudio'),
        onClick: () => onEdit?.(gift.slug)
      }),
      el('button', {
        type: 'button',
        className: 'btn-ghost-action',
        text: t('account.openLiveLink'),
        onClick: () => onOpenLive?.(gift.slug)
      }),
      el('button', {
        type: 'button',
        className: 'btn-ghost-action',
        text: t('account.shareQr'),
        onClick: (e) => onShare?.(gift, e.currentTarget)
      }),
      el('button', {
        type: 'button',
        className: 'btn-ghost-action account-delete-btn',
        text: t('account.deleteGift'),
        onClick: () => { confirmingDelete = true; renderActions(); }
      })
    );
  }

  renderActions();
  const titleText = gift.addressedTo || gift.recipientName || gift.slug;
  const titlesLine = Array.isArray(gift.bouquetTitles) && gift.bouquetTitles.length > 0
    ? gift.bouquetTitles.join(' · ')
    : '';

  return el(
    'article',
    { className: 'account-gift-card glass-panel' },
    el(
      'div',
      { className: 'account-gift-head' },
      el('div', {},
        el('h3', { className: 'font-serif-display account-gift-title', text: titleText }),
        titlesLine ? el('p', { className: 'account-gift-sub', text: titlesLine }) : null
      ),
      el(
        'div',
        { className: 'account-gift-badges' },
        el('span', { className: 'account-meta-pill', text: t('account.openCount', { count: gift.openCount || 0 }) }),
        el('span', { className: 'account-meta-pill', text: t('account.bouquetCount', { count: gift.bouquetCount || 0 }) }),
        gift.isLocked ? el('span', { className: 'account-meta-pill is-locked', text: t('account.lockedBadge') }) : null,
        gift.createdAt ? el('span', { className: 'account-date-label', text: formatDateTr(gift.createdAt) }) : null
      )
    ),
    actionsWrap
  );
}

export function createGiftListSection({ gifts, onEdit, onOpenLive, onShare, onDelete, onNavigate }) {
  const section = el('section', { className: 'account-section' },
    el('h2', { className: 'font-serif-display account-section-title', text: t('account.myGiftsHeading') })
  );

  if (!gifts || gifts.length === 0) {
    section.appendChild(
      el('div', { className: 'account-empty-card glass-panel' },
        el('h3', { className: 'font-serif-display', text: t('account.myGiftsEmptyTitle') }),
        el('p', { className: 'account-muted', text: t('account.myGiftsEmptyBody') }),
        el('div', { className: 'landing-cta-row' },
          el('button', { type: 'button', className: 'btn-primary-action', text: t('nav.shop'), onClick: () => onNavigate?.('/dukkan') }),
          el('button', { type: 'button', className: 'btn-ghost-action', text: t('nav.builder'), onClick: () => onNavigate?.('/tasarla') })
        )
      )
    );
    return section;
  }

  const grid = el('div', { className: 'account-gift-list' },
    ...gifts.map((gift) => createGiftCard(gift, { onEdit, onOpenLive, onShare, onDelete }))
  );
  section.appendChild(grid);
  return section;
}

export function createUnlockedGallerySection({ entitlements, onReuse, onNavigate }) {
  const unlocked = CURATED_BOUQUETS.filter((b) => b.tier === 'premium' && entitlements.includes(b.id));
  const section = el('section', { className: 'account-section' },
    el('h2', { className: 'font-serif-display account-section-title', text: t('account.unlockedHeading') })
  );

  if (unlocked.length === 0) {
    section.appendChild(
      el('div', { className: 'account-empty-card glass-panel' },
        el('p', { className: 'account-muted', text: t('account.unlockedEmptyBody') }),
        el('button', {
          type: 'button',
          className: 'btn-ghost-action',
          text: t('account.exploreSupportBtn'),
          onClick: () => onNavigate?.('/dukkan?filter=support')
        })
      )
    );
    return section;
  }

  const grid = el('div', { className: 'account-unlocked-grid' },
    ...unlocked.map((bouquet) => {
      const loc = localizeBouquet(bouquet);
      return el('article', { className: 'account-unlocked-card glass-panel' },
        el('span', { className: 'tier-badge is-premium', text: t('tiers.premium') }),
        el('h3', { className: 'font-serif-display account-gift-title', text: loc.name }),
        el('p', { className: 'account-muted', text: loc.meaningText || loc.shortTag }),
        el('button', {
          type: 'button',
          className: 'btn-primary-action',
          text: t('account.reuseInNewGift'),
          onClick: () => onReuse?.(bouquet)
        })
      );
    })
  );
  section.appendChild(grid);
  return section;
}
