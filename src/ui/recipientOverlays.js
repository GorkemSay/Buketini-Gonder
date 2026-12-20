import { t } from '../i18n/index.js';
import { createCrestLogo } from './crestLogo.js';
import { el } from './dom.js';

export function createEnvelopeOverlay({ gift, onMoodChange, onBreakSeal, onVerifyLock, onBackToStudio = null }) {
  let unlocked = !gift.lock;

  const moodButtons = ['morning', 'golden', 'starlight'].map((m) =>
    el('button', {
      type: 'button',
      className: `mood-btn${gift.atmosphere.defaultMood === m ? ' is-active' : ''}`,
      dataset: { mood: m },
      'aria-pressed': String(gift.atmosphere.defaultMood === m),
      text: t(`moods.${m}`),
      onClick: () => {
        for (const b of moodButtons) {
          const active = b.dataset.mood === m;
          b.classList.toggle('is-active', active);
          b.setAttribute('aria-pressed', String(active));
        }
        onMoodChange?.(m);
      }
    })
  );

  const sealBtn = el(
    'button',
    {
      type: 'button',
      className: 'wax-seal-btn',
      disabled: !unlocked,
      'aria-label': gift.envelope.sealLabel,
      onClick: () => {
        if (!unlocked) return;
        onBreakSeal?.();
      }
    },
    el('span', { className: 'wax-heart', 'aria-hidden': 'true', text: '♡' }),
    el('span', { className: 'wax-label', text: gift.envelope.sealLabel })
  );

  let lockSection = null;
  if (gift.lock) {
    const lockError = el('p', { className: 'env-lock-error', role: 'alert', hidden: true, text: t('recipient.lockError') });
    const lockInput = el('input', {
      type: 'password',
      className: 'builder-input env-lock-input',
      maxlength: '32',
      placeholder: t('recipient.lockPlaceholder'),
      'aria-label': t('recipient.lockPlaceholder')
    });
    const unlockForm = el(
      'form',
      {
        className: 'env-lock-form',
        onSubmit: async (e) => {
          e.preventDefault();
          const ok = await onVerifyLock(lockInput.value.trim());
          if (ok) {
            unlocked = true;
            sealBtn.disabled = false;
            lockSection.hidden = true;
            sealBtn.focus();
          } else {
            lockError.hidden = false;
          }
        }
      },
      el('p', { className: 'env-lock-prompt', text: t('recipient.lockPrompt') }),
      gift.lock.hint ? el('p', { className: 'env-lock-hint', text: `${t('recipient.lockHintPrefix')} ${gift.lock.hint}` }) : null,
      el('div', { className: 'env-lock-row' },
        lockInput,
        el('button', { type: 'submit', className: 'btn-primary-action', text: t('recipient.lockUnlockBtn') })
      ),
      lockError
    );
    lockSection = el('div', { className: 'env-lock-box glass-panel' }, unlockForm);
  }

  const overlay = el(
    'section',
    { className: 'envelope-overlay', 'aria-label': gift.envelope.addressedTo },
    el('div', { className: 'envelope-top-controls' },
      onBackToStudio
        ? el('button', {
            type: 'button',
            className: 'glass-pill icon-pill-btn preview-back-btn',
            text: t('recipient.backToStudio'),
            onClick: () => onBackToStudio()
          })
        : null,
      el('div', { className: 'mood-segmented glass-pill', role: 'group' }, ...moodButtons)
    ),
    el('div', { className: 'envelope-wrapper' },
      el('div', { className: 'envelope-intro-header' },
        el('div', { className: 'envelope-crest-mount' }, createCrestLogo({ size: 52 })),
        el('h1', { className: 'font-serif-display envelope-heading', text: t('brand.conservatory') }),
        el('p', { className: 'envelope-subtitle', text: gift.envelope.addressedTo })
      ),
      el('div', { className: 'envelope-body glass-panel' },
        el('div', { className: 'envelope-top-meta' },
          el('span', { className: 'envelope-delivery-tag', text: gift.envelope.deliveryTag }),
          el('span', { className: 'envelope-postage', text: gift.envelope.postageText })
        ),
        el('p', { className: 'font-serif-display envelope-addressed-to', text: gift.envelope.addressedTo }),
        sealBtn
      ),
      lockSection,
      el('p', { className: 'envelope-hint', text: t('envelope.hint') })
    )
  );

  return {
    el: overlay,
    setMood(mood) {
      for (const b of moodButtons) {
        const active = b.dataset.mood === mood;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', String(active));
      }
    },
    show() { overlay.hidden = false; overlay.classList.remove('is-fading'); },
    hide() { overlay.classList.add('is-fading'); overlay.hidden = true; }
  };
}

export function createLetterDialog({ gift, onAfterClose }) {
  const closeX = el('button', {
    type: 'button', className: 'letter-close-x', 'aria-label': t('envelope.closeLetter'), text: '✕',
    onClick: () => dialog.close()
  });
  const ctaBtn = el('button', {
    type: 'button', className: 'btn-primary-action', autofocus: true,
    text: t('envelope.exploreBouquets'),
    onClick: () => dialog.close()
  });

  const dialog = el(
    'dialog',
    { className: 'letter-dialog', closedby: 'any', 'aria-labelledby': 'letterHeading' },
    el('div', { className: 'letter-paper' },
      closeX,
      el('header', { className: 'letter-header' },
        el('div', {},
          gift.letter.dateLabel ? el('div', { className: 'letter-date-label', text: gift.letter.dateLabel }) : null,
          el('h2', { id: 'letterHeading', className: 'font-serif-display letter-greeting', text: gift.letter.greeting })
        ),
        el('div', { className: 'letter-postmark', 'aria-hidden': 'true' },
          el('span', { text: gift.letter.postmarkTop || gift.envelope.recipientName.slice(0, 12).toUpperCase() }),
          el('span', { className: 'font-serif-display postmark-mid', text: gift.letter.postmarkMid || 'Hatıra' }),
          el('span', { text: gift.letter.postmarkBottom || 'NO. 01' })
        )
      ),
      el('div', { className: 'letter-divider' }),
      el('div', { className: 'letter-paragraphs' },
        ...gift.letter.paragraphs.map((p) => el('p', { className: 'font-serif-display letter-p', text: p }))
      ),
      el('footer', { className: 'letter-footer' },
        el('div', { className: 'letter-signoff' },
          el('span', { className: 'letter-closing', text: gift.letter.closing }),
          el('span', { className: 'font-serif-display letter-signature', text: gift.letter.signature })
        ),
        ctaBtn
      )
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

  dialog.addEventListener('close', () => { onAfterClose?.(); });
  document.body.appendChild(dialog);

  return {
    open() { dialog.showModal(); },
    dispose() { if (dialog.open) dialog.close(); dialog.remove(); }
  };
}
