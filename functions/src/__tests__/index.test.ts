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
} from '../index';
import { MAX_IMAGE_BASE64_BYTES, MAX_EXTRA_INFO_CHARS } from '../index';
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

  it('rejects IMAGE_TOO_LARGE when both imageBase64 and extraInfo exceed (image check runs first)', async () => {
    const oversized = 'a'.repeat(MAX_IMAGE_BASE64_BYTES + 1);
    const oversizedExtra = 'b'.repeat(MAX_EXTRA_INFO_CHARS + 1);
    await expect(analyzeItemImage.run(makeRequest(oversized, oversizedExtra))).rejects.toMatchObject({
      code: 'invalid-argument',
      details: { reason: 'IMAGE_TOO_LARGE' },
    });
  });
});
