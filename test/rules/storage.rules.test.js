const fs = require('fs');
const path = require('path');
const {
  initializeTestEnvironment,
  assertFails,
  assertSucceeds,
} = require('@firebase/rules-unit-testing');
const { ref, uploadBytes, getBytes } = require('firebase/storage');

// Must match the Firebase CLI's ambient default project (`.firebaserc`), not an
// arbitrary test id: the Storage emulator's cross-service `firestore.get()`
// calls in storage.rules always resolve against that ambient project, regardless
// of the projectId passed to initializeTestEnvironment. Still fully local/emulator
// — no real project data is touched.
const PROJECT_ID = 'items-d4904';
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
    firestore: {
      rules: fs.readFileSync(path.resolve(__dirname, '../../firestore.rules'), 'utf8'),
      host: '127.0.0.1',
      port: 8089,
    },
  });
});

afterAll(async () => {
  await testEnv.cleanup();
});

beforeEach(async () => {
  await testEnv.clearStorage();
  await testEnv.clearFirestore();
});

async function seedHousehold(householdId, members) {
  await testEnv.withSecurityRulesDisabled(async (context) => {
    await context.firestore().doc(`households/${householdId}`).set({
      id: householdId,
      name: 'Home',
      createdBy: members[0],
      members,
      inviteCode: 'ABC123',
      createdAt: '2026-01-01T00:00:00.000Z',
    });
  });
}

describe('households/{householdId}/images/{imageId}', () => {
  it('allows an authenticated user to upload an image', async () => {
    await seedHousehold('h1', ['alice']);
    const aliceStorage = testEnv.authenticatedContext('alice').storage();
    await assertSucceeds(
      uploadBytes(ref(aliceStorage, 'households/h1/images/img1.jpg'), FAKE_IMAGE)
    );
  });

  it('allows an authenticated user to read an image', async () => {
    await seedHousehold('h1', ['alice']);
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

describe('households/{householdId}/images/{imageId} membership isolation', () => {
  beforeEach(async () => {
    await seedHousehold('h1', ['alice']);
    await testEnv.withSecurityRulesDisabled(async (context) => {
      await uploadBytes(ref(context.storage(), 'households/h1/images/img1.jpg'), FAKE_IMAGE);
    });
  });

  it('denies a non-member from reading another household\'s image', async () => {
    const bobStorage = testEnv.authenticatedContext('bob').storage();
    await assertFails(getBytes(ref(bobStorage, 'households/h1/images/img1.jpg')));
  });

  it('denies a non-member from overwriting another household\'s image', async () => {
    const bobStorage = testEnv.authenticatedContext('bob').storage();
    await assertFails(uploadBytes(ref(bobStorage, 'households/h1/images/img1.jpg'), FAKE_IMAGE));
  });

  it('allows a member to read and overwrite their household\'s image', async () => {
    const aliceStorage = testEnv.authenticatedContext('alice').storage();
    await assertSucceeds(getBytes(ref(aliceStorage, 'households/h1/images/img1.jpg')));
    await assertSucceeds(
      uploadBytes(ref(aliceStorage, 'households/h1/images/img1.jpg'), FAKE_IMAGE)
    );
  });
});
