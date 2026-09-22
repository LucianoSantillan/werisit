/**
 * Unit tests for functions/src/index.ts.
 *
 * These mock firebase-admin/firestore entirely rather than hitting a real
 * emulator, so they stay fast and deterministic — the transaction logic in
 * checkAndIncrementQuota is simple enough (read-count / compare / increment)
 * that a mocked Firestore transaction is sufficient and much simpler to
 * maintain than spinning up the Firestore emulator for a unit test.
 *
 * `firebase-functions/params` (`defineSecret`) is NOT mocked: outside a
 * deployed function it reads straight from `process.env` at `.value()` call
 * time (verified empirically), so the revenueCatWebhook auth tests just set
 * `process.env.REVENUECAT_WEBHOOK_SECRET` before importing the module.
 */

const mockGetFirestore = jest.fn();

jest.mock('firebase-admin/firestore', () => ({
  getFirestore: (...args: unknown[]) => mockGetFirestore(...args),
  FieldValue: {
    increment: jest.fn((n: number) => ({ __op: 'increment', n })),
    serverTimestamp: jest.fn(() => ({ __op: 'serverTimestamp' })),
  },
}));

jest.mock('firebase-admin/app', () => ({
  initializeApp: jest.fn(),
}));

process.env.REVENUECAT_WEBHOOK_SECRET = 'test-webhook-secret';

// Imported after the mocks/env above are set up, since index.ts calls
// initializeApp() and defineSecret() at module load time.
// eslint-disable-next-line @typescript-eslint/no-var-requires
import {
  requireEntitled,
  checkAndIncrementQuota,
  requireAiBalance,
  consumeAiAction,
  revenueCatWebhook,
  analyzeItemImage,
  searchItemsAI,
} from '../index';
import {
  MAX_IMAGE_BASE64_BYTES,
  MAX_EXTRA_INFO_CHARS,
  MAX_QUERY_CHARS,
  MAX_ITEMS_PER_SEARCH,
  MAX_ITEMS_BYTES,
  INITIAL_AI_ACTION_BALANCE,
} from '../index';
import { SearchableItem } from '../search-projection';
import { HttpsError } from 'firebase-functions/v2/https';
import { logger as functionsLogger } from 'firebase-functions';

describe('requireEntitled', () => {
  it('resolves when the user has an active subscription', async () => {
    mockGetFirestore.mockReturnValue({
      doc: jest.fn(() => ({
        get: jest.fn().mockResolvedValue({
          exists: true,
          data: () => ({ status: 'active' }),
        }),
      })),
    });

    await expect(requireEntitled('uid-active')).resolves.toBeUndefined();
  });

  it('resolves when the user is in a grace period', async () => {
    mockGetFirestore.mockReturnValue({
      doc: jest.fn(() => ({
        get: jest.fn().mockResolvedValue({
          exists: true,
          data: () => ({ status: 'grace_period' }),
        }),
      })),
    });

    await expect(requireEntitled('uid-grace')).resolves.toBeUndefined();
  });

  it('rejects with permission-denied when the user is not entitled (status: free)', async () => {
    mockGetFirestore.mockReturnValue({
      doc: jest.fn(() => ({
        get: jest.fn().mockResolvedValue({
          exists: true,
          data: () => ({ status: 'free' }),
        }),
      })),
    });

    await expect(requireEntitled('uid-free')).rejects.toMatchObject({
      code: 'permission-denied',
    });
  });

  it('rejects with permission-denied when the user doc does not exist', async () => {
    mockGetFirestore.mockReturnValue({
      doc: jest.fn(() => ({
        get: jest.fn().mockResolvedValue({
          exists: false,
          data: () => undefined,
        }),
      })),
    });

    await expect(requireEntitled('uid-missing')).rejects.toBeInstanceOf(HttpsError);
  });
});

describe('checkAndIncrementQuota', () => {
  function mockTransactionDb(existingCount: number | undefined) {
    const setMock = jest.fn();
    const usageRef = { __ref: 'users/uid/aiUsage/period' };
    const tx = {
      get: jest.fn().mockResolvedValue({
        exists: existingCount !== undefined,
        data: () => (existingCount !== undefined ? { someField: existingCount } : undefined),
      }),
      set: setMock,
    };
    const runTransaction = jest.fn(async (cb: (tx: unknown) => Promise<void>) => cb(tx));
    const db = { doc: jest.fn(() => usageRef), runTransaction };
    return { db, setMock, runTransaction };
  }

  it('allows and increments when the current count is under the limit', async () => {
    const { db, setMock } = mockTransactionDb(3);
    mockGetFirestore.mockReturnValue(db);

    await expect(checkAndIncrementQuota('uid1', 'someField', 5)).resolves.toBeUndefined();
    expect(setMock).toHaveBeenCalledTimes(1);
    expect(setMock).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ someField: expect.objectContaining({ __op: 'increment', n: 1 }) }),
      { merge: true }
    );
  });

  it('allows and increments from zero when no usage doc exists yet', async () => {
    const { db, setMock } = mockTransactionDb(undefined);
    mockGetFirestore.mockReturnValue(db);

    await expect(checkAndIncrementQuota('uid1', 'someField', 5)).resolves.toBeUndefined();
    expect(setMock).toHaveBeenCalledTimes(1);
  });

  it('rejects with resource-exhausted and does not increment when already at the limit', async () => {
    const { db, setMock } = mockTransactionDb(5);
    mockGetFirestore.mockReturnValue(db);

    await expect(checkAndIncrementQuota('uid1', 'someField', 5)).rejects.toMatchObject({
      code: 'resource-exhausted',
    });
    expect(setMock).not.toHaveBeenCalled();
  });

  it('rejects with resource-exhausted when already over the limit', async () => {
    const { db, setMock } = mockTransactionDb(9);
    mockGetFirestore.mockReturnValue(db);

    await expect(checkAndIncrementQuota('uid1', 'someField', 5)).rejects.toMatchObject({
      code: 'resource-exhausted',
    });
    expect(setMock).not.toHaveBeenCalled();
  });
});

describe('requireAiBalance', () => {
  function mockTransactionDb(data: Record<string, unknown> | undefined) {
    const setMock = jest.fn();
    const userRef = { __ref: 'users/uid' };
    const tx = {
      get: jest.fn().mockResolvedValue({
        exists: data !== undefined,
        data: () => data,
      }),
      set: setMock,
    };
    const runTransaction = jest.fn(async (cb: (tx: unknown) => Promise<void>) => cb(tx));
    const db = { doc: jest.fn(() => userRef), runTransaction };
    return { db, setMock, runTransaction, userRef };
  }

  it('grants balance 25 and grantIssued true in one tx.set on a cold doc (no grantIssued)', async () => {
    const { db, setMock, userRef } = mockTransactionDb(undefined);
    mockGetFirestore.mockReturnValue(db);

    await expect(requireAiBalance('uid-cold')).resolves.toBeUndefined();
    expect(setMock).toHaveBeenCalledTimes(1);
    expect(setMock).toHaveBeenCalledWith(
      userRef,
      expect.objectContaining({
        balance: INITIAL_AI_ACTION_BALANCE,
        grantIssued: true,
      }),
      { merge: true }
    );
  });

  it('resolves without calling tx.set when grantIssued is true and balance > 0', async () => {
    const { db, setMock } = mockTransactionDb({ grantIssued: true, balance: 10 });
    mockGetFirestore.mockReturnValue(db);

    await expect(requireAiBalance('uid-has-balance')).resolves.toBeUndefined();
    expect(setMock).not.toHaveBeenCalled();
  });

  it('throws resource-exhausted with BALANCE_EXHAUSTED reason when balance is 0', async () => {
    const { db, setMock } = mockTransactionDb({ grantIssued: true, balance: 0 });
    mockGetFirestore.mockReturnValue(db);

    await expect(requireAiBalance('uid-exhausted')).rejects.toMatchObject({
      code: 'resource-exhausted',
      details: { reason: 'BALANCE_EXHAUSTED' },
    });
    expect(setMock).not.toHaveBeenCalled();
  });

  it('throws resource-exhausted with BALANCE_EXHAUSTED reason when balance is negative', async () => {
    const { db, setMock } = mockTransactionDb({ grantIssued: true, balance: -1 });
    mockGetFirestore.mockReturnValue(db);

    await expect(requireAiBalance('uid-negative')).rejects.toMatchObject({
      code: 'resource-exhausted',
      details: { reason: 'BALANCE_EXHAUSTED' },
    });
    expect(setMock).not.toHaveBeenCalled();
  });

  it('does not re-grant when grantIssued is true and balance field is absent (already spent to zero)', async () => {
    const { db, setMock } = mockTransactionDb({ grantIssued: true });
    mockGetFirestore.mockReturnValue(db);

    await expect(requireAiBalance('uid-spent')).rejects.toMatchObject({
      code: 'resource-exhausted',
      details: { reason: 'BALANCE_EXHAUSTED' },
    });
    expect(setMock).not.toHaveBeenCalled();
  });
});

describe('consumeAiAction', () => {
  it('calls set once with balance increment(-1) and merge: true', async () => {
    const setMock = jest.fn();
    mockGetFirestore.mockReturnValue({
      doc: jest.fn(() => ({ set: setMock })),
    });

    await expect(consumeAiAction('uid1')).resolves.toBeUndefined();
    expect(setMock).toHaveBeenCalledTimes(1);
    expect(setMock).toHaveBeenCalledWith(
      expect.objectContaining({
        balance: expect.objectContaining({ __op: 'increment', n: -1 }),
      }),
      { merge: true }
    );
  });
});

describe('revenueCatWebhook (bearer token auth check)', () => {
  function makeRes() {
    return {
      statusCode: undefined as number | undefined,
      body: undefined as string | undefined,
      status(code: number) {
        this.statusCode = code;
        return this;
      },
      send(body: string) {
        this.body = body;
      },
    };
  }

  beforeEach(() => {
    mockGetFirestore.mockReturnValue({
      doc: jest.fn(() => ({
        set: jest.fn().mockResolvedValue(undefined),
      })),
    });
  });

  it('proceeds (does not 401) when the bearer token matches the configured secret', async () => {
    const req = {
      headers: { authorization: 'test-webhook-secret' },
      body: { event: { app_user_id: 'uid1', type: 'INITIAL_PURCHASE' } },
    };
    const res = makeRes();

    await revenueCatWebhook(req as never, res as never);

    expect(res.statusCode).not.toBe(401);
  });

  it('rejects with 401 when the bearer token is missing', async () => {
    const req = {
      headers: {},
      body: { event: { app_user_id: 'uid1', type: 'INITIAL_PURCHASE' } },
    };
    const res = makeRes();

    await revenueCatWebhook(req as never, res as never);

    expect(res.statusCode).toBe(401);
  });

  it('rejects with 401 when the bearer token is wrong', async () => {
    const req = {
      headers: { authorization: 'not-the-secret' },
      body: { event: { app_user_id: 'uid1', type: 'INITIAL_PURCHASE' } },
    };
    const res = makeRes();

    await revenueCatWebhook(req as never, res as never);

    expect(res.statusCode).toBe(401);
  });
});

function makeWebhookRes() {
  return {
    statusCode: undefined as number | undefined,
    body: undefined as string | undefined,
    status(code: number) {
      this.statusCode = code;
      return this;
    },
    send(body: string) {
      this.body = body;
    },
  };
}

describe('revenueCatWebhook (NON_RENEWING_PURCHASE actions-pack credit)', () => {
  function mockTransactionDb(purchaseAlreadyExists: boolean) {
    const setMock = jest.fn();
    const purchaseRef = { __ref: 'users/uid1/purchases/evt1' };
    const userRef = { __ref: 'users/uid1' };
    const tx = {
      get: jest.fn().mockResolvedValue({ exists: purchaseAlreadyExists }),
      set: setMock,
    };
    const runTransaction = jest.fn(async (cb: (tx: unknown) => Promise<void>) => cb(tx));
    const doc = jest.fn((path: string) => (path === 'users/uid1/purchases/evt1' ? purchaseRef : userRef));
    const db = { doc, runTransaction };
    return { db, setMock, purchaseRef, userRef };
  }

  it('credits balance by 100 and records the purchase doc on first delivery', async () => {
    const { db, setMock, purchaseRef, userRef } = mockTransactionDb(false);
    mockGetFirestore.mockReturnValue(db);

    const req = {
      headers: { authorization: 'test-webhook-secret' },
      body: {
        event: {
          id: 'evt1',
          app_user_id: 'uid1',
          type: 'NON_RENEWING_PURCHASE',
          product_id: 'werisit_actions_100',
          transaction_id: 'txn1',
        },
      },
    };
    const res = makeWebhookRes();

    await revenueCatWebhook(req as never, res as never);

    expect(res.statusCode).toBe(200);
    expect(setMock).toHaveBeenCalledWith(
      purchaseRef,
      expect.objectContaining({
        productId: 'werisit_actions_100',
        actions: 100,
        refunded: false,
        transactionId: 'txn1',
      })
    );
    expect(setMock).toHaveBeenCalledWith(
      userRef,
      expect.objectContaining({ balance: expect.objectContaining({ __op: 'increment', n: 100 }) }),
      { merge: true }
    );
  });

  it('does not double-credit on a redelivered event id', async () => {
    const { db, setMock } = mockTransactionDb(true);
    mockGetFirestore.mockReturnValue(db);

    const req = {
      headers: { authorization: 'test-webhook-secret' },
      body: {
        event: {
          id: 'evt1',
          app_user_id: 'uid1',
          type: 'NON_RENEWING_PURCHASE',
          product_id: 'werisit_actions_100',
          transaction_id: 'txn1',
        },
      },
    };
    const res = makeWebhookRes();

    await revenueCatWebhook(req as never, res as never);

    expect(res.statusCode).toBe(200);
    expect(setMock).not.toHaveBeenCalled();
  });

  it('rejects with 400 when the event has no id', async () => {
    const req = {
      headers: { authorization: 'test-webhook-secret' },
      body: {
        event: {
          app_user_id: 'uid1',
          type: 'NON_RENEWING_PURCHASE',
          product_id: 'werisit_actions_100',
        },
      },
    };
    const res = makeWebhookRes();

    await revenueCatWebhook(req as never, res as never);

    expect(res.statusCode).toBe(400);
  });
});

describe('revenueCatWebhook (unrecognized product_id)', () => {
  it('credits nothing, records the event, and logs an error', async () => {
    const setMock = jest.fn().mockResolvedValue(undefined);
    const db = { doc: jest.fn(() => ({ set: setMock })) };
    mockGetFirestore.mockReturnValue(db);
    const errorSpy = jest.spyOn(functionsLogger, 'error').mockImplementation(() => undefined);

    const req = {
      headers: { authorization: 'test-webhook-secret' },
      body: {
        event: {
          id: 'evt-unknown',
          app_user_id: 'uid1',
          type: 'NON_RENEWING_PURCHASE',
          product_id: 'not_a_real_product',
          transaction_id: 'txn-unknown',
        },
      },
    };
    const res = makeWebhookRes();

    await revenueCatWebhook(req as never, res as never);

    expect(res.statusCode).toBe(200);
    expect(db.doc).toHaveBeenCalledWith('unrecognizedPurchaseEvents/evt-unknown');
    expect(setMock).toHaveBeenCalledWith(
      expect.objectContaining({ productId: 'not_a_real_product', appUserId: 'uid1' })
    );
    expect(errorSpy).toHaveBeenCalled();

    errorSpy.mockRestore();
  });
});

describe('revenueCatWebhook (CANCELLATION refund)', () => {
  function mockRefundDb(opts: { purchaseExists: boolean; actions?: number; refunded?: boolean; currentBalance?: number }) {
    const setMock = jest.fn();
    const purchaseDocRef = { __ref: 'users/uid1/purchases/evt1' };
    const userRef = { __ref: 'users/uid1' };
    const queryObj = {
      where: jest.fn().mockReturnThis(),
      limit: jest.fn().mockReturnThis(),
    };
    const querySnapshot = opts.purchaseExists
      ? {
          empty: false,
          docs: [
            {
              ref: purchaseDocRef,
              data: () => ({ actions: opts.actions ?? 100, refunded: opts.refunded ?? false }),
            },
          ],
        }
      : { empty: true, docs: [] };
    const tx = {
      get: jest.fn((target: unknown) => {
        if (target === queryObj) return Promise.resolve(querySnapshot);
        return Promise.resolve({ exists: true, data: () => ({ balance: opts.currentBalance ?? 0 }) });
      }),
      set: setMock,
    };
    const runTransaction = jest.fn(async (cb: (tx: unknown) => Promise<void>) => cb(tx));
    const collection = jest.fn(() => queryObj);
    const doc = jest.fn(() => userRef);
    const db = { collection, doc, runTransaction };
    return { db, setMock, purchaseDocRef, userRef, queryObj };
  }

  function cancellationReq(transactionId = 'txn1') {
    return {
      headers: { authorization: 'test-webhook-secret' },
      body: {
        event: {
          id: 'evt-cancel',
          app_user_id: 'uid1',
          type: 'CANCELLATION',
          product_id: 'werisit_actions_100',
          transaction_id: transactionId,
        },
      },
    };
  }

  it('a full refund debits the balance to 0 and marks the purchase refunded', async () => {
    const { db, setMock, purchaseDocRef, userRef } = mockRefundDb({
      purchaseExists: true,
      actions: 100,
      currentBalance: 100,
    });
    mockGetFirestore.mockReturnValue(db);

    const res = makeWebhookRes();
    await revenueCatWebhook(cancellationReq() as never, res as never);

    expect(res.statusCode).toBe(200);
    expect(setMock).toHaveBeenCalledWith(purchaseDocRef, { refunded: true }, { merge: true });
    expect(setMock).toHaveBeenCalledWith(
      userRef,
      expect.objectContaining({ balance: expect.objectContaining({ __op: 'increment', n: -100 }) }),
      { merge: true }
    );
  });

  it('a partial-spend refund floors the balance at 0 and logs a warning', async () => {
    const { db, setMock, userRef } = mockRefundDb({
      purchaseExists: true,
      actions: 100,
      currentBalance: 30,
    });
    mockGetFirestore.mockReturnValue(db);
    const warnSpy = jest.spyOn(functionsLogger, 'warn').mockImplementation(() => undefined);

    const res = makeWebhookRes();
    await revenueCatWebhook(cancellationReq() as never, res as never);

    expect(res.statusCode).toBe(200);
    expect(setMock).toHaveBeenCalledWith(
      userRef,
      expect.objectContaining({ balance: expect.objectContaining({ __op: 'increment', n: -30 }) }),
      { merge: true }
    );
    expect(warnSpy).toHaveBeenCalled();

    warnSpy.mockRestore();
  });

  it('a redelivered refund on an already-refunded purchase does not double-debit', async () => {
    const { db, setMock } = mockRefundDb({
      purchaseExists: true,
      actions: 100,
      refunded: true,
      currentBalance: 0,
    });
    mockGetFirestore.mockReturnValue(db);

    const res = makeWebhookRes();
    await revenueCatWebhook(cancellationReq() as never, res as never);

    expect(res.statusCode).toBe(200);
    expect(setMock).not.toHaveBeenCalled();
  });

  it('a refund with no matching purchase logs an error and leaves balance untouched', async () => {
    const { db, setMock } = mockRefundDb({ purchaseExists: false });
    mockGetFirestore.mockReturnValue(db);
    const errorSpy = jest.spyOn(functionsLogger, 'error').mockImplementation(() => undefined);

    const res = makeWebhookRes();
    await revenueCatWebhook(cancellationReq('txn-unmatched') as never, res as never);

    expect(res.statusCode).toBe(200);
    expect(setMock).not.toHaveBeenCalled();
    expect(errorSpy).toHaveBeenCalled();

    errorSpy.mockRestore();
  });

  it('CANCELLATION for a product outside the actions table falls through unaffected', async () => {
    mockGetFirestore.mockReturnValue({
      doc: jest.fn(() => ({ set: jest.fn().mockResolvedValue(undefined) })),
    });

    const req = {
      headers: { authorization: 'test-webhook-secret' },
      body: {
        event: {
          id: 'evt-cancel-sub',
          app_user_id: 'uid1',
          type: 'CANCELLATION',
          product_id: 'some_subscription_product',
        },
      },
    };
    const res = makeWebhookRes();

    await revenueCatWebhook(req as never, res as never);

    expect(res.statusCode).toBe(200);
    expect(res.body).toBe('Ignored');
  });
});

/**
 * Cap tests for `analyzeItemImage` (AI-ICAP-2). These run before
 * `requireAiBalance`, so a cap rejection needs no Firestore mock. For the
 * at-cap and well-under cases we don't mock the downstream path either — we
 * only assert that the cap didn't reject. Any downstream error (TypeError
 * from unmocked Firestore, etc.) fails the assertion only if it carries a
 * cap `details.reason`.
 */
describe('analyzeItemImage caps', () => {
  function makeRequest(imageBase64: string, extraInfo?: string) {
    return {
      data: { imageBase64, extraInfo },
      auth: { uid: 'test-uid', token: {} as never },
    } as never;
  }

  it('rejects IMAGE_TOO_LARGE at cap + 1', async () => {
    const oversized = 'a'.repeat(MAX_IMAGE_BASE64_BYTES + 1);
    await expect(analyzeItemImage.run(makeRequest(oversized))).rejects.toMatchObject({
      code: 'invalid-argument',
      details: { reason: 'IMAGE_TOO_LARGE' },
    });
  });

  it('passes the size gate at exactly the cap (boundary, inclusive)', async () => {
    const atCap = 'a'.repeat(MAX_IMAGE_BASE64_BYTES);
    await expect(analyzeItemImage.run(makeRequest(atCap))).rejects.not.toMatchObject({
      details: { reason: 'IMAGE_TOO_LARGE' },
    });
  });

  it('passes the size gate well under the cap (regression)', async () => {
    const tiny = 'a'.repeat(MAX_IMAGE_BASE64_BYTES / 4);
    await expect(analyzeItemImage.run(makeRequest(tiny))).rejects.not.toMatchObject({
      details: { reason: 'IMAGE_TOO_LARGE' },
    });
  });

  it('rejects EXTRA_INFO_TOO_LONG at cap + 1 with a small image', async () => {
    const smallImage = 'a'.repeat(100); // well under MAX_IMAGE_BASE64_BYTES
    const oversizedExtra = 'b'.repeat(MAX_EXTRA_INFO_CHARS + 1);
    await expect(analyzeItemImage.run(makeRequest(smallImage, oversizedExtra))).rejects.toMatchObject({
      code: 'invalid-argument',
      details: { reason: 'EXTRA_INFO_TOO_LONG' },
    });
  });

  it('rejects IMAGE_TOO_LARGE when both imageBase64 and extraInfo exceed (image check runs first)', async () => {
    const oversized = 'a'.repeat(MAX_IMAGE_BASE64_BYTES + 1);
    const oversizedExtra = 'b'.repeat(MAX_EXTRA_INFO_CHARS + 1);
    await expect(analyzeItemImage.run(makeRequest(oversized, oversizedExtra))).rejects.toMatchObject({
      code: 'invalid-argument',
      details: { reason: 'IMAGE_TOO_LARGE' },
    });
  });

  it('rejection does not trigger the balance grant/check (runTransaction never called)', async () => {
    // Mock Firestore so requireAiBalance's transaction is tracked. If the
    // cap short-circuits before requireAiBalance, runTransaction/tx.set
    // must NOT be called.
    const setMock = jest.fn();
    const tx = {
      get: jest.fn().mockResolvedValue({ exists: true, data: () => ({ grantIssued: true, balance: 10 }) }),
      set: setMock,
    };
    const runTransaction = jest.fn(async (cb: (tx: unknown) => Promise<void>) => cb(tx));
    mockGetFirestore.mockReturnValue({
      doc: jest.fn(),
      runTransaction,
    });

    const oversized = 'a'.repeat(MAX_IMAGE_BASE64_BYTES + 1);
    await expect(analyzeItemImage.run(makeRequest(oversized))).rejects.toMatchObject({
      code: 'invalid-argument',
      details: { reason: 'IMAGE_TOO_LARGE' },
    });

    expect(runTransaction).not.toHaveBeenCalled();
    expect(setMock).not.toHaveBeenCalled();
  });
});

/**
 * AI-BALS-4 scenario 2: "a failed/unparseable model response does not spend
 * balance". These mock `requireAiBalance`'s Firestore transaction to pass
 * (grantIssued: true, balance > 0) and `global.fetch` to fail or return an
 * unparseable OpenAI response, then assert the `consumeAiAction` decrement
 * write (`db.doc(...).set(...)` with `balance: increment(-1)`) was never
 * invoked.
 */
describe('analyzeItemImage does not spend balance on a failed/unparseable model response (AI-BALS-4)', () => {
  function makeRequest(imageBase64 = 'a'.repeat(100), extraInfo?: string) {
    return {
      data: { imageBase64, extraInfo },
      auth: { uid: 'test-uid', token: {} as never },
    } as never;
  }

  function mockBalancePassDb() {
    const setMock = jest.fn();
    const tx = {
      get: jest.fn().mockResolvedValue({ exists: true, data: () => ({ grantIssued: true, balance: 10 }) }),
      set: jest.fn(),
    };
    const runTransaction = jest.fn(async (cb: (tx: unknown) => Promise<void>) => cb(tx));
    mockGetFirestore.mockReturnValue({
      doc: jest.fn(() => ({ set: setMock })),
      runTransaction,
    });
    return { setMock };
  }

  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
  });

  it('does not decrement balance when the OpenAI call fails (non-ok response)', async () => {
    const { setMock } = mockBalancePassDb();
    global.fetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 500,
      text: jest.fn().mockResolvedValue('server error'),
    }) as unknown as typeof fetch;

    await expect(analyzeItemImage.run(makeRequest())).rejects.toMatchObject({
      code: 'internal',
    });
    expect(setMock).not.toHaveBeenCalled();
  });

  it('does not decrement balance when the model response is unparseable JSON', async () => {
    const { setMock } = mockBalancePassDb();
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: jest.fn().mockResolvedValue({
        choices: [{ message: { content: 'not valid json {{{' } }],
      }),
    }) as unknown as typeof fetch;

    await expect(analyzeItemImage.run(makeRequest())).rejects.toThrow();
    expect(setMock).not.toHaveBeenCalled();
  });

  it('decrements balance exactly once on a successful, parseable model response (AI-BALS-4 positive control)', async () => {
    const { setMock } = mockBalancePassDb();
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: jest.fn().mockResolvedValue({
        choices: [{ message: { content: '{"name":"Test Item","tags":["a"],"quantity":1}' } }],
      }),
    }) as unknown as typeof fetch;

    await expect(analyzeItemImage.run(makeRequest())).resolves.toMatchObject({ name: 'Test Item' });
    expect(setMock).toHaveBeenCalledTimes(1);
    expect(setMock).toHaveBeenCalledWith(
      expect.objectContaining({
        balance: expect.objectContaining({ __op: 'increment', n: -1 }),
      }),
      { merge: true }
    );
  });
});

/**
 * Cap tests for `searchItemsAI` (AI-ICAP-3). Same shape as the
 * `analyzeItemImage` block: rejection tests need no Firestore mock (cap
 * blocks run before `requireAiBalance`); pass-the-gate tests assert only that
 * the cap didn't reject, leaving downstream behaviour to a separate
 * integration path.
 *
 * The byte cap (ITEMS_TOO_LARGE) is measured on the same `{id,name,tags}`
 * projection the prompt actually sends — see `search-projection.test.ts`
 * for the source-of-truth contract.
 */
describe('searchItemsAI caps', () => {
  function makeRequest(query: string, items: SearchableItem[]) {
    return {
      data: { query, items },
      auth: { uid: 'test-uid', token: {} as never },
    } as never;
  }

  function makeItems(count: number, nameLen = 5): SearchableItem[] {
    return Array.from({ length: count }, (_, i) => ({
      id: `id_${i}`,
      name: 'x'.repeat(nameLen),
      tags: ['t'],
    }));
  }

  it('rejects QUERY_TOO_LONG at cap + 1', async () => {
    const oversizedQuery = 'a'.repeat(MAX_QUERY_CHARS + 1);
    await expect(searchItemsAI.run(makeRequest(oversizedQuery, makeItems(10)))).rejects.toMatchObject({
      code: 'invalid-argument',
      details: { reason: 'QUERY_TOO_LONG' },
    });
  });

  it('passes the size gate at exactly the cap (boundary, inclusive)', async () => {
    const atCapQuery = 'a'.repeat(MAX_QUERY_CHARS);
    await expect(searchItemsAI.run(makeRequest(atCapQuery, makeItems(10)))).rejects.not.toMatchObject({
      details: { reason: 'QUERY_TOO_LONG' },
    });
  });

  it('rejects TOO_MANY_ITEMS at count cap + 1', async () => {
    const items = makeItems(MAX_ITEMS_PER_SEARCH + 1);
    await expect(searchItemsAI.run(makeRequest('find me fruit', items))).rejects.toMatchObject({
      code: 'invalid-argument',
      details: { reason: 'TOO_MANY_ITEMS' },
    });
  });

  it('passes the size gate at exactly count cap (boundary, inclusive)', async () => {
    const items = makeItems(MAX_ITEMS_PER_SEARCH);
    await expect(searchItemsAI.run(makeRequest('find me fruit', items))).rejects.not.toMatchObject({
      details: { reason: 'TOO_MANY_ITEMS' },
    });
  });

  it('rejects ITEMS_TOO_LARGE when projection exceeds 150 KB (count under cap)', async () => {
    // 100 items × ~1520-byte projection = ~152 KB > 150 KB cap, count well under 2000.
    const items = makeItems(100, 1500);
    await expect(searchItemsAI.run(makeRequest('find me fruit', items))).rejects.toMatchObject({
      code: 'invalid-argument',
      details: { reason: 'ITEMS_TOO_LARGE' },
    });
  });

  it('priority: QUERY_TOO_LONG wins when both query and items exceed (cheap-first)', async () => {
    const oversizedQuery = 'a'.repeat(MAX_QUERY_CHARS + 1);
    const items = makeItems(MAX_ITEMS_PER_SEARCH + 1);
    await expect(searchItemsAI.run(makeRequest(oversizedQuery, items))).rejects.toMatchObject({
      code: 'invalid-argument',
      details: { reason: 'QUERY_TOO_LONG' },
    });
  });

  it('byte cap measures the projection, not the raw payload', async () => {
    // Raw payload is huge (each item carries a 10 KB extra field) but the
    // projection strips that field, so the projection fits well under 150 KB.
    const items = Array.from({ length: 100 }, (_, i) => ({
      id: `id_${i}`,
      name: 'x'.repeat(5),
      tags: ['t'],
      description: 'y'.repeat(10_000),
    })) as unknown as SearchableItem[];
    await expect(searchItemsAI.run(makeRequest('find me fruit', items))).rejects.not.toMatchObject({
      details: { reason: 'ITEMS_TOO_LARGE' },
    });
  });

  it('rejection does not trigger the balance grant/check (runTransaction never called)', async () => {
    // Mock Firestore so requireAiBalance's transaction is tracked. If the
    // cap short-circuits before requireAiBalance, runTransaction/tx.set
    // must NOT be called.
    const setMock = jest.fn();
    const tx = {
      get: jest.fn().mockResolvedValue({ exists: true, data: () => ({ grantIssued: true, balance: 10 }) }),
      set: setMock,
    };
    const runTransaction = jest.fn(async (cb: (tx: unknown) => Promise<void>) => cb(tx));
    mockGetFirestore.mockReturnValue({
      doc: jest.fn(),
      runTransaction,
    });

    const oversizedQuery = 'a'.repeat(MAX_QUERY_CHARS + 1);
    await expect(searchItemsAI.run(makeRequest(oversizedQuery, makeItems(10)))).rejects.toMatchObject({
      code: 'invalid-argument',
      details: { reason: 'QUERY_TOO_LONG' },
    });

    expect(runTransaction).not.toHaveBeenCalled();
    expect(setMock).not.toHaveBeenCalled();
  });
});

/**
 * AI-BALS-4 scenario 2 for `searchItemsAI` (same shape as the
 * `analyzeItemImage` block above).
 */
describe('searchItemsAI does not spend balance on a failed/unparseable model response (AI-BALS-4)', () => {
  function makeRequest(query = 'find me fruit', items: SearchableItem[] = [{ id: 'id_0', name: 'apple', tags: ['t'] }]) {
    return {
      data: { query, items },
      auth: { uid: 'test-uid', token: {} as never },
    } as never;
  }

  function mockBalancePassDb() {
    const setMock = jest.fn();
    const tx = {
      get: jest.fn().mockResolvedValue({ exists: true, data: () => ({ grantIssued: true, balance: 10 }) }),
      set: jest.fn(),
    };
    const runTransaction = jest.fn(async (cb: (tx: unknown) => Promise<void>) => cb(tx));
    mockGetFirestore.mockReturnValue({
      doc: jest.fn(() => ({ set: setMock })),
      runTransaction,
    });
    return { setMock };
  }

  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
  });

  it('does not decrement balance when the OpenAI call fails (non-ok response)', async () => {
    const { setMock } = mockBalancePassDb();
    global.fetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 500,
      text: jest.fn().mockResolvedValue('server error'),
    }) as unknown as typeof fetch;

    await expect(searchItemsAI.run(makeRequest())).rejects.toMatchObject({
      code: 'internal',
    });
    expect(setMock).not.toHaveBeenCalled();
  });

  it('does not decrement balance when the model response is unparseable JSON', async () => {
    const { setMock } = mockBalancePassDb();
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: jest.fn().mockResolvedValue({
        choices: [{ message: { content: 'not valid json [[[' } }],
      }),
    }) as unknown as typeof fetch;

    await expect(searchItemsAI.run(makeRequest())).rejects.toThrow();
    expect(setMock).not.toHaveBeenCalled();
  });
});
