import { t } from '../i18n/index.js';
import { el } from './dom.js';

function textField(labelText, value, { maxLength, placeholder, onInput, id }) {
  return el(
    'div',
    { className: 'studio-field' },
    el('label', { for: id, className: 'builder-label', text: labelText }),
    el('input', {
      id, type: 'text', className: 'builder-input',
      maxlength: String(maxLength), value: value || '', placeholder: placeholder || '',
      onInput: (e) => onInput(e.target.value)
    })
  );
}

export function createStudioEnvelopeSection({ draft, trayCount, onPatch, onMoodChange }) {
  // Live mini wax-seal envelope preview
  const postageFallback = t('envelope.postageCount', { count: Math.max(1, trayCount) });
  const previewDelivery = el('span', { className: 'mini-env-delivery', text: draft.envelope.deliveryTag });
  const previewPostage = el('span', { className: 'mini-env-postage', text: draft.envelope.postageText || postageFallback });
  const previewAddress = el('span', { className: 'font-serif-display mini-env-address', text: draft.envelope.addressedTo });
  const previewSeal = el('span', { className: 'mini-env-seal', text: `♡ ${draft.envelope.sealLabel || t('envelope.openSeal')}` });
  const letterCountEl = el('span', {
    className: 'builder-hint',
    text: t('studio.charCount', { count: (draft.letter.paragraphsText || '').length, max: 4000 })
  });

  const envPreview = el(
    'div',
    { className: 'mini-envelope-preview' },
    el('div', { className: 'mini-env-top' }, previewDelivery, previewPostage),
    previewAddress,
    previewSeal
  );

  const patchEnv = (key, val) => {
    onPatch({ envelope: { [key]: val } });
    if (key === 'deliveryTag') previewDelivery.textContent = val;
    if (key === 'postageText') previewPostage.textContent = val.trim() || postageFallback;
    if (key === 'addressedTo') previewAddress.textContent = val;
    if (key === 'sealLabel') previewSeal.textContent = `♡ ${val || t('envelope.openSeal')}`;
  };

  const lockDetails = el(
    'div',
    { className: 'studio-lock-fields', hidden: !draft.lock.enabled },
    textField(t('studio.lockSecret'), draft.lock.secret, {
      id: 'stLockSecret', maxLength: 32, placeholder: t('studio.placeholders.lockSecret'),
      onInput: (v) => onPatch({ lock: { secret: v } })
    }),
    textField(t('studio.lockHint'), draft.lock.hint, {
      id: 'stLockHint', maxLength: 120, placeholder: t('studio.placeholders.lockHint'),
      onInput: (v) => onPatch({ lock: { hint: v } })
    })
  );

  function createTogglePill(labelText, initialOn, onToggle) {
    let active = Boolean(initialOn);
    const btn = el('button', {
      type: 'button',
      role: 'switch',
      'aria-checked': String(active),
      className: `studio-toggle-pill${active ? ' is-active' : ''}`,
      text: labelText,
      onClick: () => {
        active = !active;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-checked', String(active));
        onToggle(active);
      }
    });
    return btn;
  }

  const lockToggleBtn = createTogglePill(`🔒 ${t('studio.lockToggle')}`, draft.lock.enabled, (enabled) => {
    lockDetails.hidden = !enabled;
    onPatch({ lock: { enabled } });
  });

  const snowToggleBtn = createTogglePill(`❄ ${t('moods.snow')}`, draft.atmosphere.defaultSnow, (enabled) => {
    onPatch({ atmosphere: { defaultSnow: enabled } });
  });

  const chimesToggleBtn = createTogglePill(`♪ ${t('moods.chimes')}`, draft.atmosphere.defaultChimes, (enabled) => {
    onPatch({ atmosphere: { defaultChimes: enabled } });
  });

  const moodButtons = ['morning', 'golden', 'starlight'].map((m) =>
    el('button', {
      type: 'button',
      className: `choice-chip${draft.atmosphere.defaultMood === m ? ' is-active' : ''}`,
      'aria-pressed': String(draft.atmosphere.defaultMood === m),
      dataset: { mood: m },
      text: t(`moods.${m}`),
      onClick: () => {
        for (const b of moodButtons) {
          const active = b.dataset.mood === m;
          b.classList.toggle('is-active', active);
          b.setAttribute('aria-pressed', String(active));
        }
        onPatch({ atmosphere: { defaultMood: m } });
        onMoodChange?.(m);
      }
    })
  );

  const bodyArea = el('textarea', {
    id: 'stLetterBody',
    className: 'builder-input studio-textarea',
    rows: '7',
    maxlength: '4000',
    value: draft.letter.paragraphsText || '',
    onInput: (e) => {
      const val = e.target.value;
      letterCountEl.textContent = t('studio.charCount', { count: val.length, max: 4000 });
      onPatch({ letter: { paragraphsText: val } });
    }
  });

  return el(
    'div',
    { className: 'studio-sections' },
    el('section', { className: 'studio-card glass-panel' },
      el('h3', { className: 'studio-section-title', text: t('studio.envelopeHeading') }),
      envPreview,
      el('div', { className: 'studio-fields-grid cols-3' },
        textField(t('studio.recipientName'), draft.envelope.recipientName, {
          id: 'stRecipient', maxLength: 60, placeholder: t('studio.placeholders.recipientName'), onInput: (v) => patchEnv('recipientName', v)
        }),
        textField(t('studio.addressedTo'), draft.envelope.addressedTo, {
          id: 'stAddressedTo', maxLength: 80, placeholder: t('studio.placeholders.addressedTo'), onInput: (v) => patchEnv('addressedTo', v)
        }),
        textField(t('studio.deliveryTag'), draft.envelope.deliveryTag, {
          id: 'stDeliveryTag', maxLength: 40, placeholder: t('studio.placeholders.deliveryTag'), onInput: (v) => patchEnv('deliveryTag', v)
        })
      ),
      el('div', { className: 'studio-fields-grid cols-2' },
        textField(t('studio.postageText'), draft.envelope.postageText, {
          id: 'stPostage', maxLength: 40, placeholder: postageFallback,
          onInput: (v) => patchEnv('postageText', v)
        }),
        textField(t('studio.sealLabel'), draft.envelope.sealLabel, {
          id: 'stSeal', maxLength: 16, placeholder: t('studio.placeholders.sealLabel'), onInput: (v) => patchEnv('sealLabel', v)
        })
      )
    ),
    el('section', { className: 'studio-card glass-panel' },
      el('h3', { className: 'studio-section-title', text: t('studio.letterHeading') }),
      el('div', { className: 'studio-fields-grid' },
        textField(t('studio.letterDate'), draft.letter.dateLabel, {
          id: 'stLetterDate', maxLength: 60, placeholder: t('studio.placeholders.letterDate'), onInput: (v) => onPatch({ letter: { dateLabel: v } })
        }),
        textField(t('studio.letterGreeting'), draft.letter.greeting, {
          id: 'stLetterGreeting', maxLength: 100, placeholder: t('studio.placeholders.letterGreeting'), onInput: (v) => onPatch({ letter: { greeting: v } })
        })
      ),
      el('div', { className: 'studio-field' },
        el('div', { className: 'builder-section-head' },
          el('label', { for: 'stLetterBody', className: 'builder-label', text: t('studio.letterBody') }),
          letterCountEl
        ),
        bodyArea
      ),
      el('div', { className: 'studio-fields-grid' },
        textField(t('studio.letterClosing'), draft.letter.closing, {
          id: 'stLetterClosing', maxLength: 80, placeholder: t('studio.placeholders.letterClosing'), onInput: (v) => onPatch({ letter: { closing: v } })
        }),
        textField(t('studio.letterSignature'), draft.letter.signature, {
          id: 'stLetterSignature', maxLength: 80, placeholder: t('studio.placeholders.letterSignature'), onInput: (v) => onPatch({ letter: { signature: v } })
        })
      )
    ),
    el('section', { className: 'studio-card glass-panel' },
      el('h3', { className: 'studio-section-title', text: t('studio.atmosphereHeading') }),
      el('div', { className: 'chip-row' }, ...moodButtons),
      el('div', { className: 'studio-toggles-row' }, snowToggleBtn, chimesToggleBtn)
    ),
    el('section', { className: 'studio-card glass-panel' },
      el('h3', { className: 'studio-section-title', text: t('studio.lockHeading') }),
      el('div', { className: 'studio-toggles-row' }, lockToggleBtn),
      lockDetails
    )
  );
}
