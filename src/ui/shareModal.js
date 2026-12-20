import { createQrSvgElement, downloadQrPng } from '../utils/qrCode.js';
import { t } from '../i18n/index.js';
import { clearAndAppend, el } from './dom.js';

export function createShareModal({ onOpenGift } = {}) {
  let currentUrl = '';
  let currentSlug = 'hediye';
  let openerEl = null;

  const urlInput = el('input', {
    type: 'text',
    readonly: true,
    className: 'builder-input share-url-input',
    'aria-label': t('share.title')
  });
  const qrMount = el('div', { className: 'share-qr-frame' });
  const statusEl = el('p', { className: 'builder-status share-status', role: 'status', 'aria-live': 'polite' });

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
        downloadQrPng(currentUrl, `buketini-gonder-${currentSlug}.png`);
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
      onOpenGift?.();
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

  function open(url, slug = 'hediye', triggerEl = null) {
    currentUrl = url;
    currentSlug = slug;
    openerEl = triggerEl;
    urlInput.value = url;
    statusEl.textContent = '';
    try {
      clearAndAppend(qrMount, createQrSvgElement(url, { size: 204 }));
    } catch {
      clearAndAppend(qrMount, el('span', { className: 'builder-hint', text: t('common.errorGeneric') }));
    }
    dialog.showModal();
  }

  return {
    open,
    dispose() {
      if (dialog.open) dialog.close();
      dialog.remove();
    }
  };
}
