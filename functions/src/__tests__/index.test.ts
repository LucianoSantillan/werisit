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
} from '../index';
import { SearchableItem } from '../search-projection';
import { HttpsError } from 'firebase-functions/v2/https';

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

/**
 * Cap tests for `analyzeItemImage` (AI-ICAP-2). These run before
 * `requireEntitled`/`checkAndIncrementQuota`, so a cap rejection needs no
 * Firestore mock. For the at-cap and well-under cases we don't mock the
 * downstream path either — we only assert that the cap didn't reject. Any
 * downstream error (TypeError from unmocked Firestore, etc.) fails the
 * assertion only if it carries a cap `details.reason`.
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
});

/**
 * Cap tests for `searchItemsAI` (AI-ICAP-3). Same shape as the
 * `analyzeItemImage` block: rejection tests need no Firestore mock (cap
 * blocks run before `requireEntitled`); pass-the-gate tests assert only that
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

  it('rejection does not consume a quota slot (tx.set never called)', async () => {
    // Mock Firestore so tx.set is tracked. If the cap short-circuits
    // before checkAndIncrementQuota, setMock must NOT be called.
    const setMock = jest.fn();
    const tx = {
      get: jest.fn().mockResolvedValue({ exists: true, data: () => ({ searchCount: 0 }) }),
      set: setMock,
    };
    mockGetFirestore.mockReturnValue({
      doc: jest.fn().mockReturnValue({
        get: jest.fn().mockResolvedValue({ exists: true, data: () => ({ status: 'active' }) }),
      }),
      runTransaction: jest.fn(async (cb: (tx: unknown) => Promise<void>) => cb(tx)),
    });

    const oversizedQuery = 'a'.repeat(MAX_QUERY_CHARS + 1);
    await expect(searchItemsAI.run(makeRequest(oversizedQuery, makeItems(10)))).rejects.toMatchObject({
      code: 'invalid-argument',
      details: { reason: 'QUERY_TOO_LONG' },
    });

    expect(setMock).not.toHaveBeenCalled();
  });
});
