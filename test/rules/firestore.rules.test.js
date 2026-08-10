const fs = require('fs');
const path = require('path');
const {
  initializeTestEnvironment,
  assertFails,
  assertSucceeds,
} = require('@firebase/rules-unit-testing');

const PROJECT_ID = 'werisit-rules-test';

let testEnv;

beforeAll(async () => {
  testEnv = await initializeTestEnvironment({
    projectId: PROJECT_ID,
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

describe('users/{userId}', () => {
  it('allows a user to read their own user doc', async () => {
    await testEnv.withSecurityRulesDisabled(async (context) => {
      await context.firestore().doc('users/alice').set({ status: 'active' });
    });
    const aliceDb = testEnv.authenticatedContext('alice').firestore();
    await assertSucceeds(aliceDb.doc('users/alice').get());
  });

  it('denies a user from reading another user\'s doc', async () => {
    await testEnv.withSecurityRulesDisabled(async (context) => {
      await context.firestore().doc('users/bob').set({ status: 'active' });
    });
    const aliceDb = testEnv.authenticatedContext('alice').firestore();
    await assertFails(aliceDb.doc('users/bob').get());
  });

  it('denies an unauthenticated user from reading a user doc', async () => {
    await testEnv.withSecurityRulesDisabled(async (context) => {
      await context.firestore().doc('users/alice').set({ status: 'active' });
    });
    const anonDb = testEnv.unauthenticatedContext().firestore();
    await assertFails(anonDb.doc('users/alice').get());
  });

  it('denies client writes to users/{userId}, even by the doc owner (Cloud Functions only, via Admin SDK)', async () => {
    const aliceDb = testEnv.authenticatedContext('alice').firestore();
    await assertFails(aliceDb.doc('users/alice').set({ status: 'active' }));
  });
});

describe('users/{userId}/aiUsage/{period}', () => {
  it('allows the owner to read their own aiUsage doc', async () => {
    await testEnv.withSecurityRulesDisabled(async (context) => {
      await context.firestore().doc('users/alice/aiUsage/2026-08').set({ imageAnalysisCount: 1 });
    });
    const aliceDb = testEnv.authenticatedContext('alice').firestore();
    await assertSucceeds(aliceDb.doc('users/alice/aiUsage/2026-08').get());
  });

  it('denies another user from reading someone else\'s aiUsage doc', async () => {
    await testEnv.withSecurityRulesDisabled(async (context) => {
      await context.firestore().doc('users/alice/aiUsage/2026-08').set({ imageAnalysisCount: 1 });
    });
    const bobDb = testEnv.authenticatedContext('bob').firestore();
    await assertFails(bobDb.doc('users/alice/aiUsage/2026-08').get());
  });

  it('denies client writes to aiUsage (Cloud Functions only, via Admin SDK)', async () => {
    const aliceDb = testEnv.authenticatedContext('alice').firestore();
    await assertFails(
      aliceDb.doc('users/alice/aiUsage/2026-08').set({ imageAnalysisCount: 1 })
    );
  });
});

describe('households/{householdId}/items', () => {
  beforeEach(async () => {
    await seedHousehold('h1', ['alice']);
    await testEnv.withSecurityRulesDisabled(async (context) => {
      await context.firestore().doc('households/h1/items/item1').set({ name: 'Hammer' });
    });
  });

  it('allows a household member to read items', async () => {
    const aliceDb = testEnv.authenticatedContext('alice').firestore();
    await assertSucceeds(aliceDb.doc('households/h1/items/item1').get());
  });

  it('allows a household member to write items', async () => {
    const aliceDb = testEnv.authenticatedContext('alice').firestore();
    await assertSucceeds(aliceDb.doc('households/h1/items/item2').set({ name: 'Wrench' }));
  });

  it('denies a non-member from reading items', async () => {
    const bobDb = testEnv.authenticatedContext('bob').firestore();
    await assertFails(bobDb.doc('households/h1/items/item1').get());
  });

  it('denies a non-member from writing items', async () => {
    const bobDb = testEnv.authenticatedContext('bob').firestore();
    await assertFails(bobDb.doc('households/h1/items/item2').set({ name: 'Wrench' }));
  });

  it('denies an unauthenticated user from reading or writing items', async () => {
    const anonDb = testEnv.unauthenticatedContext().firestore();
    await assertFails(anonDb.doc('households/h1/items/item1').get());
    await assertFails(anonDb.doc('households/h1/items/item2').set({ name: 'Wrench' }));
  });
});

describe('households/{householdId}/spaces', () => {
  beforeEach(async () => {
    await seedHousehold('h1', ['alice']);
    await testEnv.withSecurityRulesDisabled(async (context) => {
      await context.firestore().doc('households/h1/spaces/space1').set({ name: 'Garage' });
    });
  });

  it('allows a household member to read spaces', async () => {
    const aliceDb = testEnv.authenticatedContext('alice').firestore();
    await assertSucceeds(aliceDb.doc('households/h1/spaces/space1').get());
  });

  it('allows a household member to write spaces', async () => {
    const aliceDb = testEnv.authenticatedContext('alice').firestore();
    await assertSucceeds(aliceDb.doc('households/h1/spaces/space2').set({ name: 'Attic' }));
  });

  it('denies a non-member from reading spaces', async () => {
    const bobDb = testEnv.authenticatedContext('bob').firestore();
    await assertFails(bobDb.doc('households/h1/spaces/space1').get());
  });

  it('denies a non-member from writing spaces', async () => {
    const bobDb = testEnv.authenticatedContext('bob').firestore();
    await assertFails(bobDb.doc('households/h1/spaces/space2').set({ name: 'Attic' }));
  });

  it('denies an unauthenticated user from reading or writing spaces', async () => {
    const anonDb = testEnv.unauthenticatedContext().firestore();
    await assertFails(anonDb.doc('households/h1/spaces/space1').get());
    await assertFails(anonDb.doc('households/h1/spaces/space2').set({ name: 'Attic' }));
  });
});

// ---------------------------------------------------------------------------
// KNOWN, DEFERRED gaps (NOT bugs to "fix" here)
//
// These two Firestore rule gaps were identified during the production-
// readiness audit and were explicitly deferred by the product owner to a
// future household-feature milestone (the invite/join flow needs a real
// redesign, not a quick rules patch). They are tracked in engram, project
// "items_manager", topic_key "sdd/production-readiness-audit/explore",
// observation #21 — do not duplicate that tracking elsewhere.
//
// They are captured here as `it.skip` (not a passing assertion, and not
// silently omitted) so the gap stays visible in the test suite and doesn't
// get "rediscovered" and re-triaged from scratch, without failing CI in the
// meantime.
// ---------------------------------------------------------------------------
describe('KNOWN DEFERRED gaps (see engram items_manager #21)', () => {
  it.skip(
    'DEFERRED: denies a non-member from reading a household doc without knowing its inviteCode ' +
      '(firestore.rules households/{householdId} `allow read: if request.auth != null`, ~line 57 — ' +
      'any signed-in user can read any household doc today, including its inviteCode)',
    async () => {
      await seedHousehold('h1', ['alice']);
      const bobDb = testEnv.authenticatedContext('bob').firestore();
      await assertFails(bobDb.doc('households/h1').get());
    }
  );

  it.skip(
    'DEFERRED: denies joining a household without presenting the correct inviteCode ' +
      '(firestore.rules isJoin(), ~lines 13-22 — joining only checks that the household doc `id` is ' +
      'known and that only `members` changed; it never compares a submitted inviteCode against ' +
      'resource.data.inviteCode)',
    async () => {
      await seedHousehold('h1', ['alice']);
      const bobDb = testEnv.authenticatedContext('bob').firestore();
      // Bob knows the householdId (e.g. leaked/guessed) but not the real inviteCode.
      await assertFails(
        bobDb.doc('households/h1').update({ members: ['alice', 'bob'] })
      );
    }
  );
});
