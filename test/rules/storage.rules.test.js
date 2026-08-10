const fs = require('fs');
const path = require('path');
const {
  initializeTestEnvironment,
  assertFails,
  assertSucceeds,
} = require('@firebase/rules-unit-testing');
const { ref, uploadBytes, getBytes } = require('firebase/storage');

const PROJECT_ID = 'werisit-rules-test';
const FAKE_IMAGE = new Uint8Array([1, 2, 3, 4]);

let testEnv;

beforeAll(async () => {
  testEnv = await initializeTestEnvironment({
    projectId: PROJECT_ID,
    storage: {
      rules: fs.readFileSync(path.resolve(__dirname, '../../storage.rules'), 'utf8'),
      host: '127.0.0.1',
      port: 9199,
    },
  });
});

afterAll(async () => {
  await testEnv.cleanup();
});

beforeEach(async () => {
  await testEnv.clearStorage();
});

describe('households/{householdId}/images/{imageId}', () => {
  it('allows an authenticated user to upload an image', async () => {
    const aliceStorage = testEnv.authenticatedContext('alice').storage();
    await assertSucceeds(
      uploadBytes(ref(aliceStorage, 'households/h1/images/img1.jpg'), FAKE_IMAGE)
    );
  });

  it('allows an authenticated user to read an image', async () => {
    await testEnv.withSecurityRulesDisabled(async (context) => {
      await uploadBytes(ref(context.storage(), 'households/h1/images/img1.jpg'), FAKE_IMAGE);
    });
    const aliceStorage = testEnv.authenticatedContext('alice').storage();
    await assertSucceeds(getBytes(ref(aliceStorage, 'households/h1/images/img1.jpg')));
  });

  it('denies an unauthenticated user from uploading an image', async () => {
    const anonStorage = testEnv.unauthenticatedContext().storage();
    await assertFails(
      uploadBytes(ref(anonStorage, 'households/h1/images/img1.jpg'), FAKE_IMAGE)
    );
  });

  it('denies an unauthenticated user from reading an image', async () => {
    await testEnv.withSecurityRulesDisabled(async (context) => {
      await uploadBytes(ref(context.storage(), 'households/h1/images/img1.jpg'), FAKE_IMAGE);
    });
    const anonStorage = testEnv.unauthenticatedContext().storage();
    await assertFails(getBytes(ref(anonStorage, 'households/h1/images/img1.jpg')));
  });
});

describe('paths outside households/{householdId}/images/{imageId}', () => {
  it('denies read/write entirely, even for an authenticated user (catch-all `allow read, write: if false`)', async () => {
    const aliceStorage = testEnv.authenticatedContext('alice').storage();
    await assertFails(uploadBytes(ref(aliceStorage, 'random/path/file.txt'), FAKE_IMAGE));
  });
});

// ---------------------------------------------------------------------------
// KNOWN, DEFERRED gap (NOT a bug to "fix" here)
//
// storage.rules `households/{householdId}/images/{imageId}` only checks
// `request.auth != null` — there is no household-membership check at all, so
// any signed-in user can read or overwrite any other household's images.
// This was identified during the production-readiness audit and explicitly
// deferred by the product owner to a future household-feature milestone
// (fixing it requires the Storage rules to look up Firestore household
// membership, mirroring firestore.rules items/spaces — a real design change,
// not a quick patch). Tracked in engram, project "items_manager",
// topic_key "sdd/production-readiness-audit/explore", observation #21 — do
// not duplicate that tracking elsewhere.
//
// Captured here as `it.skip` (not a passing assertion, and not silently
// omitted) so the gap stays visible in the test suite without failing CI.
// ---------------------------------------------------------------------------
describe('KNOWN DEFERRED gap (see engram items_manager #21)', () => {
  it.skip(
    'DEFERRED: denies a non-member from reading or overwriting another household\'s images ' +
      '(storage.rules households/{householdId}/images/{imageId}, ~lines 7-9 — ' +
      '`allow read, write: if request.auth != null` has no membership check)',
    async () => {
      await testEnv.withSecurityRulesDisabled(async (context) => {
        await uploadBytes(ref(context.storage(), 'households/h1/images/img1.jpg'), FAKE_IMAGE);
      });
      const bobStorage = testEnv.authenticatedContext('bob').storage();
      await assertFails(getBytes(ref(bobStorage, 'households/h1/images/img1.jpg')));
      await assertFails(uploadBytes(ref(bobStorage, 'households/h1/images/img1.jpg'), FAKE_IMAGE));
    }
  );
});
