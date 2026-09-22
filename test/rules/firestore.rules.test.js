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

  it('denies a client update of balance/grantIssued on the caller\'s own user doc (server-authoritative AI balance)', async () => {
    await testEnv.withSecurityRulesDisabled(async (context) => {
      await context.firestore().doc('users/alice').set({ status: 'active', balance: 5, grantIssued: true });
    });
    const aliceDb = testEnv.authenticatedContext('alice').firestore();
    await assertFails(aliceDb.doc('users/alice').update({ balance: 999 }));
    await assertFails(aliceDb.doc('users/alice').update({ grantIssued: true }));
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

describe('users/{userId}/purchases/{purchaseId}', () => {
  it('allows the owner to read their own purchase doc', async () => {
    await testEnv.withSecurityRulesDisabled(async (context) => {
      await context.firestore().doc('users/alice/purchases/evt1').set({
        productId: 'werisit_actions_100',
        actions: 100,
        refunded: false,
      });
    });
    const aliceDb = testEnv.authenticatedContext('alice').firestore();
    await assertSucceeds(aliceDb.doc('users/alice/purchases/evt1').get());
  });

  it('denies another user from reading someone else\'s purchase doc', async () => {
    await testEnv.withSecurityRulesDisabled(async (context) => {
      await context.firestore().doc('users/alice/purchases/evt1').set({
        productId: 'werisit_actions_100',
        actions: 100,
        refunded: false,
      });
    });
    const bobDb = testEnv.authenticatedContext('bob').firestore();
    await assertFails(bobDb.doc('users/alice/purchases/evt1').get());
  });

  it('denies client writes to purchases (Cloud Functions only, via Admin SDK)', async () => {
    const aliceDb = testEnv.authenticatedContext('alice').firestore();
    await assertFails(
      aliceDb.doc('users/alice/purchases/evt1').set({
        productId: 'werisit_actions_100',
        actions: 100,
        refunded: false,
      })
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

describe('households/{householdId} membership isolation', () => {
  it('denies a non-member from reading a household doc', async () => {
    await seedHousehold('h1', ['alice']);
    const bobDb = testEnv.authenticatedContext('bob').firestore();
    await assertFails(bobDb.doc('households/h1').get());
  });

  it('allows a member to read their household doc', async () => {
    await seedHousehold('h1', ['alice']);
    const aliceDb = testEnv.authenticatedContext('alice').firestore();
    await assertSucceeds(aliceDb.doc('households/h1').get());
  });

  it('denies joining a household directly via client write, even without the inviteCode check ' +
    '(joining now happens exclusively through the joinHouseholdByInviteCode Cloud Function, ' +
    'which uses the Admin SDK and bypasses these rules)', async () => {
    await seedHousehold('h1', ['alice']);
    const bobDb = testEnv.authenticatedContext('bob').firestore();
    // Bob knows the householdId (e.g. leaked/guessed) but there's no client-side
    // path to add himself to members anymore.
    await assertFails(
      bobDb.doc('households/h1').update({ members: ['alice', 'bob'] })
    );
  });
});
