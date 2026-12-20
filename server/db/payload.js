import { jsonResponse } from '../security/headers.js';

/**
 * Parses a stored gift row's payload_json. Returns null instead of throwing when
 * the stored value is missing, corrupt, or not a JSON object.
 */
export function parseGiftPayload(row) {
  try {
    const value = JSON.parse(row?.payload_json ?? '');
    return value && typeof value === 'object' && !Array.isArray(value) ? value : null;
  } catch {
    return null;
  }
}

export function unreadableGiftResponse() {
  return jsonResponse({ error: 'gift_unreadable' }, { status: 500 });
}
