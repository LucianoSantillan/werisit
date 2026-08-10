// Dedicated Jest config for Firestore/Storage security rules tests.
//
// Kept fully separate from `jest.config.js` (RN component tests, `react-native`
// preset, jsdom-ish RN test environment) because rules tests:
//   - run in plain Node against the Firebase emulator, not against RN/Expo code
//   - use `@firebase/rules-unit-testing`, which must NOT go through the RN
//     babel transform (expo-router babel plugin, react-native-dotenv, etc.)
//
// Run via `npm run test:rules`, which wraps this config with
// `firebase emulators:exec --only firestore,storage`.
module.exports = {
  rootDir: __dirname,
  displayName: 'rules',
  testEnvironment: 'node',
  testMatch: ['<rootDir>/test/rules/**/*.test.js'],
  transform: {},
  testTimeout: 20000,
};
