import { onCall } from 'firebase-functions/v2/https';
import { initializeApp } from 'firebase-admin/app';

initializeApp();

export const healthCheck = onCall((request) => {
  return {
    ok: true,
    authenticated: !!request.auth,
    uid: request.auth?.uid ?? null,
  };
});
