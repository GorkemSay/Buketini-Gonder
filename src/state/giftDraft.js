import { createGiftSchema } from '../../shared/schemas.js';

const DRAFT_STORAGE_KEY = 'buketini_gift_draft_v1';
const PREVIEW_STORAGE_KEY = 'buketini_preview_gifts_v1';
const subscribers = new Set();

export const DEFAULT_GIFT_DRAFT = Object.freeze({
  locale: 'tr',
  envelope: Object.freeze({
    recipientName: 'Sevgili Arkadaşım',
    addressedTo: 'Sevgili Arkadaşıma',
    deliveryTag: 'Özel Teslimat',
    postageText: '',
    sealLabel: 'Aç'
  }),
  letter: Object.freeze({
    dateLabel: 'Sana Özel Bir Gün',
    greeting: 'Merhaba,',
    paragraphsText:
      'Senin için hiç solmayacak, dilediğin zaman geri dönüp bakabileceğin küçük bir cam sera hazırladım.\n\nHer buketin içinde sana özel notlar ve ✦ simgeleriyle saklı küçük mesajlar var.',
    closing: 'Sevgiyle,',
    signature: 'Gönderen',
    postmarkTop: 'ÖZEL',
    postmarkMid: 'Hatıra',
    postmarkBottom: 'NO. 01'
  }),
  atmosphere: Object.freeze({
    defaultMood: 'golden',
    defaultSnow: false,
    defaultChimes: false
  }),
  lock: Object.freeze({
    enabled: false,
    secret: '',
    hint: ''
  }),
  editingSlug: null,
  editingHadLock: false
});

function cloneDraft(d) {
  return {
    locale: d.locale || 'tr',
    envelope: { ...DEFAULT_GIFT_DRAFT.envelope, ...(d.envelope || {}) },
    letter: { ...DEFAULT_GIFT_DRAFT.letter, ...(d.letter || {}) },
    atmosphere: { ...DEFAULT_GIFT_DRAFT.atmosphere, ...(d.atmosphere || {}) },
    lock: { ...DEFAULT_GIFT_DRAFT.lock, ...(d.lock || {}) },
    editingSlug: typeof d.editingSlug === 'string' && d.editingSlug ? d.editingSlug : null,
    editingHadLock: Boolean(d.editingHadLock)
  };
}

function readDraft() {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return cloneDraft(DEFAULT_GIFT_DRAFT);
    const raw = window.localStorage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) return cloneDraft(DEFAULT_GIFT_DRAFT);
    return cloneDraft(JSON.parse(raw));
  } catch {
    return cloneDraft(DEFAULT_GIFT_DRAFT);
  }
}

let currentDraft = readDraft();

function persistAndNotify() {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(currentDraft));
    }
  } catch {
    // Ignore storage errors.
  }
  const snapshot = getGiftDraft();
  for (const listener of subscribers) {
    listener(snapshot);
  }
}

export function getGiftDraft() {
  return cloneDraft(currentDraft);
}

export function updateGiftDraft(patch) {
  if (!patch || typeof patch !== 'object') return getGiftDraft();
  currentDraft = {
    locale: patch.locale ?? currentDraft.locale,
    envelope: patch.envelope ? { ...currentDraft.envelope, ...patch.envelope } : currentDraft.envelope,
    letter: patch.letter ? { ...currentDraft.letter, ...patch.letter } : currentDraft.letter,
    atmosphere: patch.atmosphere ? { ...currentDraft.atmosphere, ...patch.atmosphere } : currentDraft.atmosphere,
    lock: patch.lock ? { ...currentDraft.lock, ...patch.lock } : currentDraft.lock,
    editingSlug: patch.editingSlug !== undefined ? patch.editingSlug : currentDraft.editingSlug,
    editingHadLock: patch.editingHadLock !== undefined ? Boolean(patch.editingHadLock) : currentDraft.editingHadLock
  };
  persistAndNotify();
  return getGiftDraft();
}

export function loadExistingGiftIntoDraft(slug, giftData, { hasLock = false, lockHint = '' } = {}) {
  const paragraphsText = Array.isArray(giftData?.letter?.paragraphs)
    ? giftData.letter.paragraphs.join('\n\n')
    : '';
  currentDraft = cloneDraft({
    locale: giftData?.locale || 'tr',
    envelope: { ...(giftData?.envelope || {}) },
    letter: {
      ...(giftData?.letter || {}),
      paragraphsText
    },
    atmosphere: { ...(giftData?.atmosphere || {}) },
    lock: {
      enabled: false,
      secret: '',
      hint: lockHint || ''
    },
    editingSlug: slug || null,
    editingHadLock: Boolean(hasLock)
  });
  persistAndNotify();
  return getGiftDraft();
}

export function clearEditingSession() {
  currentDraft = { ...currentDraft, editingSlug: null, editingHadLock: false };
  persistAndNotify();
  return getGiftDraft();
}

export function resetGiftDraft() {
  currentDraft = cloneDraft(DEFAULT_GIFT_DRAFT);
  persistAndNotify();
  return getGiftDraft();
}

export function onDraftChange(listener) {
  if (typeof listener !== 'function') return () => {};
  subscribers.add(listener);
  return () => { subscribers.delete(listener); };
}

export function buildValidatedGiftPayload(draft, trayItems) {
  const paragraphs = String(draft.letter.paragraphsText || '')
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  const count = Array.isArray(trayItems) ? trayItems.length : 0;
  const postageText = (draft.envelope.postageText || '').trim() || `${Math.max(1, count)} Buket`;

  const payload = {
    locale: draft.locale || 'tr',
    envelope: {
      recipientName: draft.envelope.recipientName,
      addressedTo: draft.envelope.addressedTo,
      deliveryTag: draft.envelope.deliveryTag,
      postageText,
      sealLabel: draft.envelope.sealLabel
    },
    letter: {
      dateLabel: draft.letter.dateLabel || '',
      greeting: draft.letter.greeting,
      paragraphs,
      closing: draft.letter.closing,
      signature: draft.letter.signature,
      postmarkTop: (draft.envelope.recipientName || 'ÖZEL').trim().slice(0, 24).toUpperCase(),
      postmarkMid: draft.letter.postmarkMid || 'Hatıra',
      postmarkBottom: draft.letter.postmarkBottom || 'NO. 01'
    },
    atmosphere: {
      defaultMood: draft.atmosphere.defaultMood || 'golden',
      defaultSnow: Boolean(draft.atmosphere.defaultSnow),
      defaultChimes: Boolean(draft.atmosphere.defaultChimes)
    },
    lock: draft.lock?.enabled
      ? { secret: draft.lock.secret, hint: draft.lock.hint || '' }
      : null,
    bouquets: Array.isArray(trayItems) ? trayItems : []
  };

  return createGiftSchema.safeParse(payload);
}

export function buildUpdateGiftPatch(draft, trayItems) {
  const validated = buildValidatedGiftPayload(draft, trayItems);
  if (!validated.success) return validated;
  const patch = { ...validated.data };
  // Preserve existing server-side PIN when editing a locked gift without setting a new PIN
  if (draft.editingHadLock && !draft.lock?.enabled) {
    delete patch.lock;
  }
  return { success: true, data: patch };
}

export function saveLocalPreviewGift(slug, validatedGift) {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    const raw = window.localStorage.getItem(PREVIEW_STORAGE_KEY);
    const store = raw ? JSON.parse(raw) : {};
    store[slug] = validatedGift;
    window.localStorage.setItem(PREVIEW_STORAGE_KEY, JSON.stringify(store));
    return true;
  } catch {
    return false;
  }
}

export function loadLocalPreviewGift(slug) {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(PREVIEW_STORAGE_KEY);
    if (!raw) return null;
    const store = JSON.parse(raw);
    const data = store?.[slug];
    if (!data) return null;
    const parsed = createGiftSchema.safeParse(data);
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}
