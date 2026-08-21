import {
  resolveFirebaseBackend,
  describeFirebaseBackend,
  EMULATOR_DEFAULT_HOST,
  EMULATOR_FIRESTORE_PORT,
  EMULATOR_STORAGE_PORT,
} from '../firebase-backend';

describe('resolveFirebaseBackend', () => {
  describe('release builds (isDev: false)', () => {
    it('resolves to cloud even when the emulator flag is true', () => {
      const backend = resolveFirebaseBackend({
        isDev: false,
        useEmulatorFlag: 'true',
        hostOverride: undefined,
      });
      expect(backend).toEqual({ kind: 'cloud', databaseId: '(default)' });
    });
  });

  describe('dev builds with the emulator flag off', () => {
    it.each([
      ['unset', undefined],
      ['empty string', ''],
      ["'false'", 'false'],
      ["'0'", '0'],
    ])('resolves to cloud when the flag is %s', (_label, flag) => {
      const backend = resolveFirebaseBackend({
        isDev: true,
        useEmulatorFlag: flag,
        hostOverride: undefined,
      });
      expect(backend).toEqual({ kind: 'cloud', databaseId: '(default)' });
    });
  });

  describe('dev builds with the emulator flag on', () => {
    it.each([["'true'", 'true'], ["'TRUE'", 'TRUE'], ["' true '", ' true ']])(
      'resolves to emulator when the flag is %s',
      (_label, flag) => {
        const backend = resolveFirebaseBackend({
          isDev: true,
          useEmulatorFlag: flag,
          hostOverride: undefined,
        });
        expect(backend).toEqual({
          kind: 'emulator',
          host: EMULATOR_DEFAULT_HOST,
          firestorePort: EMULATOR_FIRESTORE_PORT,
          storagePort: EMULATOR_STORAGE_PORT,
        });
      }
    );

    it('defaults the host to the Android emulator loopback address', () => {
      const backend = resolveFirebaseBackend({
        isDev: true,
        useEmulatorFlag: 'true',
        hostOverride: undefined,
      });
      expect(backend).toEqual(
        expect.objectContaining({ kind: 'emulator', host: '10.0.2.2' })
      );
    });

    it('honors a host override', () => {
      const backend = resolveFirebaseBackend({
        isDev: true,
        useEmulatorFlag: 'true',
        hostOverride: '192.168.1.50',
      });
      expect(backend).toEqual({
        kind: 'emulator',
        host: '192.168.1.50',
        firestorePort: EMULATOR_FIRESTORE_PORT,
        storagePort: EMULATOR_STORAGE_PORT,
      });
    });

    it('trims whitespace around the host override', () => {
      const backend = resolveFirebaseBackend({
        isDev: true,
        useEmulatorFlag: 'true',
        hostOverride: '  192.168.1.50  ',
      });
      expect(backend).toEqual(
        expect.objectContaining({ host: '192.168.1.50' })
      );
    });

    it.each([
      ['a URL scheme', 'http://192.168.1.50'],
      ['a trailing port', '192.168.1.50:8089'],
      ['a trailing path', '192.168.1.50/emulator'],
      ['whitespace only', '   '],
    ])('throws on a malformed host override (%s)', (_label, hostOverride) => {
      expect(() =>
        resolveFirebaseBackend({ isDev: true, useEmulatorFlag: 'true', hostOverride })
      ).toThrow(
        `[Firebase] FIREBASE_EMULATOR_HOST must be a bare hostname or IP (no scheme, port, or path). Got: "${hostOverride}"`
      );
    });
  });
});

describe('describeFirebaseBackend', () => {
  it('labels a cloud backend', () => {
    expect(describeFirebaseBackend({ kind: 'cloud', databaseId: '(default)' })).toBe(
      'cloud:(default)'
    );
  });

  it('labels an emulator backend with host and firestore port', () => {
    expect(
      describeFirebaseBackend({
        kind: 'emulator',
        host: '10.0.2.2',
        firestorePort: 8089,
        storagePort: 9199,
      })
    ).toBe('emulator:10.0.2.2:8089');
  });
});
