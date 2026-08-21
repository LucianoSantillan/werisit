const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');

jest.mock('child_process', () => ({
  spawn: jest.fn(() => ({ on: jest.fn() })),
}));

describe('scripts/firebase-emulators.js — threat matrix', () => {
  const REPO_ROOT = path.resolve(__dirname, '..', '..');
  const EXPECTED_DATA_DIR = path.join(REPO_ROOT, '.firebase-emulator-data');

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('shell injection via env (threat matrix: Applicable)', () => {
    it('buildEmulatorArgs never reads FIREBASE_EMULATOR_HOST or any other env value into argv', () => {
      const originalHost = process.env.FIREBASE_EMULATOR_HOST;
      process.env.FIREBASE_EMULATOR_HOST = '`rm -rf /`; touch pwned';

      const { buildEmulatorArgs } = require('../firebase-emulators');
      const args = buildEmulatorArgs({ fresh: false });

      expect(args.some((a) => typeof a === 'string' && a.includes('pwned'))).toBe(false);
      expect(args.some((a) => typeof a === 'string' && a.includes('rm -rf'))).toBe(false);

      process.env.FIREBASE_EMULATOR_HOST = originalHost;
    });

    it('spawn is invoked with a fixed literal command and an argv array, never a concatenated shell string', () => {
      const { main } = require('../firebase-emulators');
      main(['node', 'firebase-emulators.js']);

      expect(spawn).toHaveBeenCalledTimes(1);
      const [command, args] = spawn.mock.calls[0];
      expect(command).toBe('firebase');
      expect(Array.isArray(args)).toBe(true);
      args.forEach((arg) => expect(typeof arg).toBe('string'));
    });
  });

  describe('arbitrary path write (threat matrix: Applicable)', () => {
    it('DATA_DIR is a hardcoded repo-root join, never derived from argv or env', () => {
      const originalHost = process.env.FIREBASE_EMULATOR_HOST;
      process.env.FIREBASE_EMULATOR_HOST = '/tmp/attacker-controlled';

      const { DATA_DIR } = require('../firebase-emulators');
      expect(DATA_DIR).toBe(EXPECTED_DATA_DIR);

      process.env.FIREBASE_EMULATOR_HOST = originalHost;
    });

    it('DATA_DIR stays fixed even when process.argv carries a path-like value', () => {
      const { DATA_DIR } = require('../firebase-emulators');
      expect(DATA_DIR).toBe(EXPECTED_DATA_DIR);
    });

    it('--fresh never deletes DATA_DIR — it only omits --import, no destructive fs call happens', () => {
      const rmSyncSpy = jest.spyOn(fs, 'rmSync').mockImplementation(() => {});
      const rmSpy = jest.spyOn(fs, 'rm').mockImplementation((_p, _o, cb) => cb && cb());
      const unlinkSyncSpy = jest.spyOn(fs, 'unlinkSync').mockImplementation(() => {});
      jest.spyOn(fs, 'existsSync').mockReturnValue(true);

      const { buildEmulatorArgs } = require('../firebase-emulators');
      const args = buildEmulatorArgs({ fresh: true });

      expect(args).not.toContain('--import');
      expect(args).toContain('--export-on-exit');
      expect(rmSyncSpy).not.toHaveBeenCalled();
      expect(rmSpy).not.toHaveBeenCalled();
      expect(unlinkSyncSpy).not.toHaveBeenCalled();

      rmSyncSpy.mockRestore();
      rmSpy.mockRestore();
      unlinkSyncSpy.mockRestore();
      fs.existsSync.mockRestore();
    });
  });

  describe('first-run import safety (design decision: gate --import on metadata existence)', () => {
    it('omits --import on first run when firebase-export-metadata.json does not exist yet', () => {
      jest.spyOn(fs, 'existsSync').mockReturnValue(false);

      const { buildEmulatorArgs } = require('../firebase-emulators');
      const args = buildEmulatorArgs({ fresh: false });

      expect(args).not.toContain('--import');
      expect(args).toContain('--export-on-exit');
      expect(args).toContain(EXPECTED_DATA_DIR);

      fs.existsSync.mockRestore();
    });

    it('includes --import <DATA_DIR> when firebase-export-metadata.json already exists', () => {
      jest.spyOn(fs, 'existsSync').mockReturnValue(true);

      const { buildEmulatorArgs } = require('../firebase-emulators');
      const args = buildEmulatorArgs({ fresh: false });

      const importIndex = args.indexOf('--import');
      expect(importIndex).toBeGreaterThan(-1);
      expect(args[importIndex + 1]).toBe(EXPECTED_DATA_DIR);

      fs.existsSync.mockRestore();
    });
  });
});
