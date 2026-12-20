import { createQrSvgElement, downloadQrPng } from '../utils/qrCode.js';
import { buildGiftShareUrl, loadShareOrigin } from '../utils/shareUrl.js';
import { t } from '../i18n/index.js';
import { clearAndAppend, el } from './dom.js';

export function createShareModal({ onOpenGift } = {}) {
  let currentUrl = '';
  let currentSlug = 'hediye';
  let masked = true;
  let openerEl = null;

  const urlInput = el('input', {
    type: 'text',
    readonly: true,
    className: 'builder-input share-url-input',
    'aria-label': t('share.title')
  });
  const qrMount = el('div', { className: 'share-qr-frame' });
  const statusEl = el('p', { className: 'builder-status share-status', role: 'status', 'aria-live': 'polite' });
  const maskHintEl = el('p', { className: 'share-mask-hint', text: t('share.maskHint') });

  const maskToggleBtn = el('button', {
    type: 'button',
    role: 'switch',
    'aria-checked': 'true',
    className: 'studio-toggle-pill share-mask-toggle is-active',
    text: `✉ ${t('share.maskToggle')}`,
    onClick: () => {
      masked = !masked;
      syncShareUrl();
    }
  });

  const previewCard = el(
    'div',
    { className: 'share-preview-card' },
    el('span', { className: 'share-preview-label', text: t('share.previewCardLabel') }),
    el('strong', { className: 'share-preview-title', text: t('share.previewCardTitle') }),
    el('span', { className: 'share-preview-desc', text: t('share.previewCardDesc') })
  );

  function syncShareUrl() {
    currentUrl = buildGiftShareUrl(currentSlug, { masked });
    urlInput.value = currentUrl;
    maskToggleBtn.classList.toggle('is-active', masked);
    maskToggleBtn.setAttribute('aria-checked', String(masked));
    maskHintEl.textContent = masked ? t('share.maskHint') : t('share.directHint');
    previewCard.hidden = !masked;
    try {
      clearAndAppend(qrMount, createQrSvgElement(currentUrl, { size: 204 }));
    } catch {
      clearAndAppend(qrMount, el('span', { className: 'builder-hint', text: t('common.errorGeneric') }));
    }
  }

  const copyBtn = el('button', {
    type: 'button',
    className: 'btn-primary-action',
    text: t('share.copyLink'),
    onClick: async () => {
      try {
        await navigator.clipboard.writeText(currentUrl);
        statusEl.textContent = t('share.copied');
      } catch {
        urlInput.select();
        statusEl.textContent = t('share.copyLink');
      }
    }
  });

  const downloadBtn = el('button', {
    type: 'button',
    className: 'btn-ghost-action',
    text: t('share.downloadQr'),
    onClick: () => {
      if (!currentUrl) return;
      try {
        const prefix = masked ? 'ozel-mesaj' : 'buketini-gonder';
        downloadQrPng(currentUrl, `${prefix}-${currentSlug}.png`);
      } catch {
        statusEl.textContent = t('common.errorGeneric');
      }
    }
  });

  const openGiftBtn = el('button', {
    type: 'button',
    className: 'btn-ghost-action',
    text: t('share.openGift'),
    onClick: () => {
      dialog.close();
      onOpenGift?.(masked ? `/m/${currentSlug}` : `/g/${currentSlug}`);
    }
  });

  const closeBtn = el('button', {
    type: 'button',
    className: 'preview-close-btn',
    'aria-label': t('share.close'),
    text: '✕',
    onClick: () => dialog.close()
  });

  const dialog = el(
    'dialog',
    { className: 'share-dialog glass-panel', closedby: 'any', 'aria-labelledby': 'shareDialogTitle' },
    closeBtn,
    el('div', { className: 'share-body' },
      el('h2', { id: 'shareDialogTitle', className: 'font-serif-display preview-title', text: t('share.title') }),
      el('p', { className: 'preview-meaning-text', text: t('share.subtitle') }),
      el('div', { className: 'share-mask-box' }, maskToggleBtn, maskHintEl, previewCard),
      qrMount,
      el('div', { className: 'share-url-row' }, urlInput, copyBtn),
      el('div', { className: 'share-actions-row' }, downloadBtn, onOpenGift ? openGiftBtn : null),
      statusEl,
      el('p', { className: 'builder-exclusive-note', text: t('share.privacyNote') })
    )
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
    openerEl?.focus?.();
    openerEl = null;
  });

  document.body.appendChild(dialog);

  function open(_url, slug = 'hediye', triggerEl = null) {
    currentSlug = slug || 'hediye';
    masked = true;
    openerEl = triggerEl;
    statusEl.textContent = '';
    syncShareUrl();
    dialog.showModal();
    loadShareOrigin().then((origin) => {
      if (origin && dialog.open) syncShareUrl();
    });
  }

  return {
    open,
    dispose() {
      if (dialog.open) dialog.close();
      dialog.remove();
    }
  };
}
