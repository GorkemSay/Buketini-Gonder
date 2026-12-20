import { requestJson } from './giftsClient.js';

export async function fetchPaymentConfig() {
  return requestJson('/api/payments/config', { method: 'GET' });
}

export async function createSupportCheckout(bouquetId, returnTo = '/hesabim?checkout_success=1') {
  return requestJson('/api/payments/checkout', {
    method: 'POST',
    body: JSON.stringify({ bouquetId, returnTo })
  });
}

export async function completeMockCheckout(bouquetId, checkoutId = '') {
  return requestJson('/api/payments/mock-complete', {
    method: 'POST',
    body: JSON.stringify({ bouquetId, ...(checkoutId ? { checkoutId } : {}) })
  });
}
