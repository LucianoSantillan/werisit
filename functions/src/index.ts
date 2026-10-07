import { timingSafeEqual } from 'node:crypto';
import { onCall, onRequest, HttpsError } from 'firebase-functions/v2/https';
import { defineSecret } from 'firebase-functions/params';
import { initializeApp } from 'firebase-admin/app';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';
import { logger as functionsLogger } from 'firebase-functions';
import { projectItemsForSearch, SearchableItem } from './search-projection';

initializeApp();

const openaiApiKey = defineSecret('OPENAI_API_KEY');
const revenueCatWebhookSecret = defineSecret('REVENUECAT_WEBHOOK_SECRET');
const revenueCatSecretKey = defineSecret('REVENUECAT_SECRET_KEY');

// Ceilings are cost-calibrated for the €0.99/mo subscription price: worst-case
// OpenAI spend at these caps stays well under the store's net revenue share.
const MONTHLY_IMAGE_ANALYSIS_LIMIT = 30;
const MONTHLY_SEARCH_LIMIT = 30;

// Input caps above the monthly limits; reject, never truncate, before quota.
export const MAX_IMAGE_BASE64_BYTES = 600 * 1024;
export const MAX_EXTRA_INFO_CHARS = 500;
export const MAX_QUERY_CHARS = 200;
export const MAX_ITEMS_PER_SEARCH = 2000;
export const MAX_ITEMS_BYTES = 150 * 1024;

// Shared AI action balance: one pool per user across analyzeItemImage and
// searchItemsAI, granted lazily on first contact (see requireAiBalance).
export const INITIAL_AI_ACTION_BALANCE = 25;

interface AIImageAnalysisResult {
  name: string;
  tags?: string[];
  quantity?: number;
}

function currentYearMonth(): string {
  const now = new Date();
  return `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
}

export async function requireEntitled(uid: string): Promise<void> {
  const db = getFirestore();
  const snap = await db.doc(`users/${uid}`).get();
  const status = snap.exists ? snap.data()?.status : 'free';
  const entitled = status === 'active' || status === 'grace_period';

  functionsLogger.info('[requireEntitled] decision', { uid, docExists: snap.exists, status, entitled });

  if (!entitled) {
    throw new HttpsError(
      'permission-denied',
      'AI features require an active subscription.'
    );
  }
}

export async function checkAndIncrementQuota(uid: string, field: string, limit: number): Promise<void> {
  const db = getFirestore();
  const usageRef = db.doc(`users/${uid}/aiUsage/${currentYearMonth()}`);

  await db.runTransaction(async (tx) => {
    const snap = await tx.get(usageRef);
    const count = snap.exists ? (snap.data()?.[field] ?? 0) : 0;

    if (count >= limit) {
      throw new HttpsError(
        'resource-exhausted',
        'Monthly AI usage limit reached. Please try again next month.'
      );
    }

    tx.set(
      usageRef,
      {
        [field]: FieldValue.increment(1),
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true }
    );
  });
}

// Pre-check + one-time lazy grant, both in one transaction. The grant is
// keyed on the absence of `grantIssued`, never on `balance`, so a balance
// already spent to zero is never re-granted.
export async function requireAiBalance(uid: string): Promise<void> {
  const db = getFirestore();
  const userRef = db.doc(`users/${uid}`);

  await db.runTransaction(async (tx) => {
    const snap = await tx.get(userRef);
    const data = snap.exists ? snap.data() : undefined;

    if (data?.grantIssued !== true) {
      tx.set(
        userRef,
        {
          balance: INITIAL_AI_ACTION_BALANCE,
          grantIssued: true,
          updatedAt: FieldValue.serverTimestamp(),
        },
        { merge: true }
      );
      return;
    }

    const balance = data?.balance ?? 0;
    if (balance <= 0) {
      throw new HttpsError(
        'resource-exhausted',
        'AI action balance exhausted.',
        { reason: 'BALANCE_EXHAUSTED' }
      );
    }
  });
}

// Charges exactly 1. Only called after a model response has been parsed, so
// a failed request never spends balance. Bare atomic increment, no
// transaction: no floor at 0, no extra round trip for the same guarantee.
export async function consumeAiAction(uid: string): Promise<void> {
  const db = getFirestore();
  await db.doc(`users/${uid}`).set(
    {
      balance: FieldValue.increment(-1),
      updatedAt: FieldValue.serverTimestamp(),
    },
    { merge: true }
  );
}

// The client controls the `language` payload, so it is treated as untrusted:
// only the exact whitelisted values pass, everything else falls back to 'es'.
// The result is interpolated into prompts, so it must never be free text.
export type AiLanguage = 'en' | 'es';

const AI_LANGUAGE_NAMES: Record<AiLanguage, string> = {
  en: 'English',
  es: 'Spanish',
};

export function resolveAiLanguage(input: unknown): AiLanguage {
  return input === 'en' || input === 'es' ? input : 'es';
}

export function buildPrompt(extraInfo: string, language: AiLanguage): string {
  const languageName = AI_LANGUAGE_NAMES[language];
  return `Analyze this image and provide:
1. A short, descriptive name (maximum 50 characters)
2. Between 3 and 5 relevant tags to make future searches easier
3. The number of objects visible in the image

Additional information from the user about the object (recorded by voice, may contain grammatical errors):
${extraInfo}

Respond ONLY in JSON format: {"name": "...", "tags": ["tag1", "tag2", "tag3"], "quantity": 1}

IMPORTANT:
- The item name and the tags must be written in ${languageName}
- The additional information comes from an audio recording, so it may contain grammatical or transcription errors. Correct them automatically
- The words the user mentions in the additional information are the FIRST ones that come to mind about the object. Prioritize including them in the name or tags when relevant
- If the user's words describe the object directly, use them in the name
- If the user's words are additional characteristics, use them as tags
- However, if the additional information only serves as context to help recognize the object (e.g. "it's in the kitchen", "I bought it yesterday"), do NOT include those words in the tags or name
- Tags must be simple keywords that are useful for searching
- Tags must NOT repeat words that are already in the name
- Tags should broaden the search possibilities with related terms, categories, colors, materials, uses, etc.
- For the quantity: count how many objects of the same type are in the image
- If the user mentions a quantity in the additional information (e.g. "three chopsticks", "3 batteries", "five cables"), use that number
- If you cannot determine the quantity with certainty, use 1 as the default value
- The quantity must be a positive integer`;
}

export const analyzeItemImage = onCall(
  { secrets: [openaiApiKey] },
  async (request) => {
    if (!request.auth) {
      throw new HttpsError('unauthenticated', 'Sign in required.');
    }

    const { imageBase64, extraInfo, language: rawLanguage } = request.data as {
      imageBase64?: string;
      extraInfo?: string;
      language?: unknown;
    };
    const language = resolveAiLanguage(rawLanguage);

    if (!imageBase64 || typeof imageBase64 !== 'string') {
      throw new HttpsError('invalid-argument', 'imageBase64 is required.');
    }

    if (imageBase64.length > MAX_IMAGE_BASE64_BYTES) {
      throw new HttpsError('invalid-argument', 'imageBase64 too large.', {
        reason: 'IMAGE_TOO_LARGE',
      });
    }
    if (typeof extraInfo === 'string' && extraInfo.length > MAX_EXTRA_INFO_CHARS) {
      throw new HttpsError('invalid-argument', 'extraInfo too long.', {
        reason: 'EXTRA_INFO_TOO_LONG',
      });
    }

    await requireAiBalance(request.auth.uid);

    const requestPayload = {
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'user',
          content: [
            { type: 'text', text: buildPrompt(extraInfo ?? '', language) },
            {
              type: 'image_url',
              image_url: { url: `data:image/jpeg;base64,${imageBase64}` },
            },
          ],
        },
      ],
      max_tokens: 350,
    };

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${openaiApiKey.value()}`,
      },
      body: JSON.stringify(requestPayload),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new HttpsError(
        'internal',
        `OpenAI API request failed with status ${response.status}: ${errorText.substring(0, 300)}`
      );
    }

    const data = (await response.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    const content = data.choices?.[0]?.message?.content;

    if (!content) {
      throw new HttpsError('internal', 'No response from OpenAI');
    }

    let jsonString = content.trim();
    if (jsonString.startsWith('```')) {
      jsonString = jsonString.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '').trim();
    }

    const result = JSON.parse(jsonString) as AIImageAnalysisResult;

    await consumeAiAction(request.auth.uid);

    return {
      name: result.name || 'Unnamed Item',
      tags: result.tags || [],
      quantity: result.quantity && result.quantity > 0 ? result.quantity : 1,
    };
  }
);

export function buildSearchPrompt(
  query: string,
  projectedItems: string,
  language: AiLanguage = 'es'
): string {
  const languageName = AI_LANGUAGE_NAMES[language];
  return `You are a semantic search engine for objects/items. The user is searching for: "${query}"

Here is the list of available items (each with id, name and tags):
${projectedItems}

Return ONLY a JSON array with the IDs of the 5 items that best match the user's search. Consider semantic meaning, synonyms, related concepts, and language variations (${languageName}).
If fewer than 5 items are relevant, return only the relevant ones.

Respond ONLY with the JSON array, no explanations. Example: ["id1","id2","id3"]`;
}

export const searchItemsAI = onCall(
  { secrets: [openaiApiKey] },
  async (request) => {
    if (!request.auth) {
      throw new HttpsError('unauthenticated', 'Sign in required.');
    }

    const { query, items, language: rawLanguage } = request.data as {
      query?: string;
      items?: SearchableItem[];
      language?: unknown;
    };
    const language = resolveAiLanguage(rawLanguage);

    if (!query || typeof query !== 'string') {
      throw new HttpsError('invalid-argument', 'query is required.');
    }
    if (!Array.isArray(items)) {
      throw new HttpsError('invalid-argument', 'items must be an array.');
    }

    if (query.length > MAX_QUERY_CHARS) {
      throw new HttpsError('invalid-argument', 'query too long.', {
        reason: 'QUERY_TOO_LONG',
      });
    }
    if (items.length > MAX_ITEMS_PER_SEARCH) {
      throw new HttpsError('invalid-argument', 'too many items to search.', {
        reason: 'TOO_MANY_ITEMS',
      });
    }
    if (Buffer.byteLength(projectItemsForSearch(items), 'utf8') > MAX_ITEMS_BYTES) {
      throw new HttpsError('invalid-argument', 'items payload too large.', {
        reason: 'ITEMS_TOO_LARGE',
      });
    }

    await requireAiBalance(request.auth.uid);

    const projectedItems = projectItemsForSearch(items);
    const prompt = buildSearchPrompt(query, projectedItems, language);
    const requestPayload = {
      model: 'gpt-4o-mini',
      messages: [{ role: 'user', content: prompt }],
      max_tokens: 200,
    };

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${openaiApiKey.value()}`,
      },
      body: JSON.stringify(requestPayload),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new HttpsError(
        'internal',
        `OpenAI API request failed with status ${response.status}: ${errorText.substring(0, 300)}`
      );
    }

    const data = (await response.json()) as {
      choices?: { message?: { content?: string } }[];
      usage?: { total_tokens?: number };
    };
    const content = data.choices?.[0]?.message?.content;
    const totalTokens = data.usage?.total_tokens ?? 0;

    if (!content) {
      throw new HttpsError('internal', 'No response from OpenAI');
    }

    let jsonString = content.trim();
    if (jsonString.startsWith('```')) {
      jsonString = jsonString.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '').trim();
    }

    const ids = JSON.parse(jsonString) as string[];
    const validItemIds = new Set(items.map((item) => item.id));
    const validIds = ids.filter((id) => validItemIds.has(id));

    await consumeAiAction(request.auth.uid);

    return { ids: validIds, totalTokens };
  }
);

type SubscriptionStatus = 'free' | 'active' | 'expired' | 'grace_period';

// RevenueCat event types: https://www.revenuecat.com/docs/webhooks/event-types-and-fields
const ACTIVE_EVENT_TYPES = new Set(['INITIAL_PURCHASE', 'RENEWAL', 'PRODUCT_CHANGE', 'UNCANCELLATION']);
const GRACE_PERIOD_EVENT_TYPES = new Set(['BILLING_ISSUE']);
const EXPIRED_EVENT_TYPES = new Set(['EXPIRATION']);

// One-time consumable packs: fire NON_RENEWING_PURCHASE, not a subscription
// status transition, so they're handled separately from ACTIVE_EVENT_TYPES.
// This table is the only source of "how many actions does this product
// grant" — never the client payload.
const PRODUCT_ACTIONS_TABLE: Record<string, number> = {
  werisit_actions_100: 100,
};

interface RevenueCatEvent {
  id: string;
  type: string;
  app_user_id: string;
  product_id: string;
  transaction_id?: string;
  store: string;
  expiration_at_ms: number | null;
}

function statusForEventType(type: string): SubscriptionStatus | null {
  if (ACTIVE_EVENT_TYPES.has(type)) return 'active';
  if (GRACE_PERIOD_EVENT_TYPES.has(type)) return 'grace_period';
  if (EXPIRED_EVENT_TYPES.has(type)) return 'expired';
  return null;
}

function isValidWebhookSecret(provided: unknown, expected: string): boolean {
  if (typeof provided !== 'string') return false;
  const providedBuf = Buffer.from(provided);
  const expectedBuf = Buffer.from(expected);
  if (providedBuf.length !== expectedBuf.length) return false;
  return timingSafeEqual(providedBuf, expectedBuf);
}

// RevenueCat can redeliver the same webhook event on retry; a bare balance
// increment would double-credit. The purchase document itself, keyed on
// event.id (unique per delivery), is the idempotency guard: a replay finds
// the doc already present and credits nothing further.
async function creditActionsPackPurchase(
  uid: string,
  eventId: string,
  productId: string,
  actions: number,
  transactionId: string | undefined
): Promise<void> {
  const db = getFirestore();
  const purchaseRef = db.doc(`users/${uid}/purchases/${eventId}`);
  const userRef = db.doc(`users/${uid}`);

  await db.runTransaction(async (tx) => {
    const purchaseSnap = await tx.get(purchaseRef);
    if (purchaseSnap.exists) return;

    tx.set(purchaseRef, {
      productId,
      actions,
      refunded: false,
      createdAt: FieldValue.serverTimestamp(),
      transactionId: transactionId ?? null,
    });
    tx.set(
      userRef,
      {
        balance: FieldValue.increment(actions),
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true }
    );
  });
}

// Unrecognised product_id: credit nothing, record for manual reconciliation.
async function recordUnrecognizedPurchase(event: RevenueCatEvent): Promise<void> {
  const db = getFirestore();
  await db.doc(`unrecognizedPurchaseEvents/${event.id}`).set({
    productId: event.product_id ?? null,
    appUserId: event.app_user_id,
    transactionId: event.transaction_id ?? null,
    recordedAt: FieldValue.serverTimestamp(),
  });
  functionsLogger.error('[revenueCatWebhook] Unrecognized product_id on purchase event', {
    eventId: event.id,
    productId: event.product_id,
    appUserId: event.app_user_id,
  });
}

// CANCELLATION for a consumable pack is a refund: debit min(actionsGranted,
// currentBalance), never below 0, and mark the purchase refunded. Matched by
// transactionId, which — unlike event.id — stays identical between a
// purchase and its later cancellation.
async function refundActionsPackPurchase(uid: string, transactionId: string | undefined): Promise<void> {
  if (!transactionId) {
    functionsLogger.error('[revenueCatWebhook] Refund event missing transaction_id', { uid });
    return;
  }

  const db = getFirestore();
  const purchasesQuery = db
    .collection(`users/${uid}/purchases`)
    .where('transactionId', '==', transactionId)
    .limit(1);

  await db.runTransaction(async (tx) => {
    const snap = await tx.get(purchasesQuery);
    if (snap.empty) {
      functionsLogger.error('[revenueCatWebhook] Refund has no matching purchase', { uid, transactionId });
      return;
    }

    const purchaseDoc = snap.docs[0];
    const purchase = purchaseDoc.data() as { actions: number; refunded: boolean };
    if (purchase.refunded) return;

    const userRef = db.doc(`users/${uid}`);
    const userSnap = await tx.get(userRef);
    const currentBalance = userSnap.exists ? (userSnap.data()?.balance ?? 0) : 0;
    const debit = Math.min(purchase.actions, currentBalance);

    if (debit < purchase.actions) {
      functionsLogger.warn('[revenueCatWebhook] Refund exceeds remaining balance; flooring at 0', {
        uid,
        transactionId,
        actionsGranted: purchase.actions,
        currentBalance,
      });
    }

    tx.set(purchaseDoc.ref, { refunded: true }, { merge: true });
    tx.set(
      userRef,
      {
        balance: FieldValue.increment(-debit),
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true }
    );
  });
}

export const revenueCatWebhook = onRequest(
  { secrets: [revenueCatWebhookSecret] },
  async (req, res) => {
    if (!isValidWebhookSecret(req.headers.authorization, revenueCatWebhookSecret.value())) {
      res.status(401).send('Unauthorized');
      return;
    }

    const event = (req.body as { event?: RevenueCatEvent })?.event;
    if (!event?.app_user_id || !event.type) {
      res.status(400).send('Malformed event');
      return;
    }

    if (event.type === 'NON_RENEWING_PURCHASE') {
      if (!event.id) {
        res.status(400).send('Malformed event');
        return;
      }
      const actions = PRODUCT_ACTIONS_TABLE[event.product_id];
      if (actions === undefined) {
        await recordUnrecognizedPurchase(event);
        res.status(200).send('Ignored (unrecognized product)');
        return;
      }
      await creditActionsPackPurchase(event.app_user_id, event.id, event.product_id, actions, event.transaction_id);
      res.status(200).send('OK');
      return;
    }

    if (event.type === 'CANCELLATION' && PRODUCT_ACTIONS_TABLE[event.product_id] !== undefined) {
      await refundActionsPackPurchase(event.app_user_id, event.transaction_id);
      res.status(200).send('OK');
      return;
    }

    const status = statusForEventType(event.type);
    if (!status) {
      // Event type we don't track (e.g. CANCELLATION, which only schedules a
      // future EXPIRATION — entitlement stays active until that fires).
      functionsLogger.info(`[revenueCatWebhook] Ignoring event type ${event.type}`);
      res.status(200).send('Ignored');
      return;
    }

    const db = getFirestore();
    await db.doc(`users/${event.app_user_id}`).set(
      {
        status,
        productId: event.product_id ?? null,
        expiresAt: event.expiration_at_ms ? new Date(event.expiration_at_ms).toISOString() : null,
        platform: event.store === 'PLAY_STORE' ? 'android' : null,
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true }
    );

    res.status(200).send('OK');
  }
);

const PREMIUM_ENTITLEMENT_ID = 'wereisit Pro';

interface RevenueCatEntitlement {
  expires_date: string | null;
  grace_period_expires_date: string | null;
  product_identifier: string;
}

interface RevenueCatSubscription {
  store: string;
}

interface RevenueCatSubscriberResponse {
  subscriber: {
    entitlements: Record<string, RevenueCatEntitlement>;
    subscriptions: Record<string, RevenueCatSubscription>;
  };
}

function statusForEntitlement(entitlement: RevenueCatEntitlement | undefined): SubscriptionStatus {
  if (!entitlement) return 'free';

  const now = Date.now();
  const expiresAt = entitlement.expires_date ? Date.parse(entitlement.expires_date) : null;
  const gracePeriodExpiresAt = entitlement.grace_period_expires_date
    ? Date.parse(entitlement.grace_period_expires_date)
    : null;

  if (expiresAt !== null && expiresAt > now) return 'active';
  if (gracePeriodExpiresAt !== null && gracePeriodExpiresAt > now) return 'grace_period';
  return 'expired';
}

interface HouseholdData {
  id: string;
  name: string;
  createdBy: string;
  members: string[];
  inviteCode: string;
  createdAt: string;
}

export const joinHouseholdByInviteCode = onCall(async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Sign in required.');
  }

  const { inviteCode } = request.data as { inviteCode?: string };
  if (!inviteCode || typeof inviteCode !== 'string') {
    throw new HttpsError('invalid-argument', 'inviteCode is required.');
  }

  const normalizedCode = inviteCode.toUpperCase().trim();
  const db = getFirestore();
  const snapshot = await db
    .collection('households')
    .where('inviteCode', '==', normalizedCode)
    .limit(1)
    .get();

  if (snapshot.empty) {
    throw new HttpsError('not-found', 'No household found with that invite code.');
  }

  const householdRef = snapshot.docs[0].ref;
  const uid = request.auth.uid;

  await db.runTransaction(async (tx) => {
    const snap = await tx.get(householdRef);
    const members = (snap.data()?.members ?? []) as string[];
    if (!members.includes(uid)) {
      tx.update(householdRef, { members: FieldValue.arrayUnion(uid) });
    }
  });

  const finalSnap = await householdRef.get();
  return finalSnap.data() as HouseholdData;
});

export const reconcileSubscription = onCall(
  { secrets: [revenueCatSecretKey] },
  async (request) => {
    const uid = request.auth?.uid;
    if (!uid) {
      throw new HttpsError('unauthenticated', 'Sign in required.');
    }

    const response = await fetch(`https://api.revenuecat.com/v1/subscribers/${uid}`, {
      headers: { Authorization: `Bearer ${revenueCatSecretKey.value()}` },
    });

    if (!response.ok) {
      const body = await response.text();
      functionsLogger.error('[reconcileSubscription] RevenueCat API error', { uid, status: response.status, body });
      throw new HttpsError('internal', 'Failed to fetch subscription status from RevenueCat.');
    }

    const data = (await response.json()) as RevenueCatSubscriberResponse;
    const entitlement = data.subscriber.entitlements?.[PREMIUM_ENTITLEMENT_ID];
    const status = statusForEntitlement(entitlement);
    const subscription = entitlement ? data.subscriber.subscriptions?.[entitlement.product_identifier] : undefined;

    const db = getFirestore();
    await db.doc(`users/${uid}`).set(
      {
        status,
        productId: entitlement?.product_identifier ?? null,
        expiresAt: entitlement?.expires_date ?? null,
        platform: subscription?.store === 'play_store' ? 'android' : null,
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true }
    );

    return { status };
  }
);
