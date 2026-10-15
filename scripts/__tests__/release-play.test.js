const {
  parseArgs,
  readVersionInfo,
  buildReleaseTag,
  buildPushCommands,
  buildPlan,
  checkBranch,
  checkCleanTree,
  checkUpToDate,
  checkRequiredFiles,
  runPreflight,
  REQUIRED_FILES,
  SERVICE_ACCOUNT_FILE,
  buildPromoteArgs,
  checkPromoteFiles,
} = require('../lib/release-play');

const fakeExec = (responses) => (cmd, args) => {
  const key = [cmd, ...args].join(' ');
  if (!(key in responses)) throw new Error(`unexpected command: ${key}`);
  const value = responses[key];
  if (value instanceof Error) throw value;
  return value;
};

const GIT_OK = {
  'git rev-parse --abbrev-ref HEAD': 'main',
  'git status --porcelain': '',
  'git fetch origin main': '',
  'git rev-parse HEAD': 'abc123',
  'git rev-parse origin/main': 'abc123',
};

describe('release-play lib', () => {
  describe('parseArgs', () => {
    it('defaults to no flags', () => {
      expect(parseArgs([])).toEqual({ dryRun: false, push: false });
    });

    it('parses --dry-run and --push', () => {
      expect(parseArgs(['--dry-run', '--push'])).toEqual({ dryRun: true, push: true });
    });

    it('rejects unknown flags', () => {
      expect(() => parseArgs(['--user-fraction'])).toThrow(/Unknown argument/);
    });
  });

  describe('readVersionInfo', () => {
    it('reads version and versionCode from app.config.js source', () => {
      const source = "version: '1.2.3',\n  android: {\n    versionCode: 29,\n  }";
      expect(readVersionInfo(source)).toEqual({ version: '1.2.3', versionCode: 29 });
    });

    it('throws when versionCode is missing', () => {
      expect(() => readVersionInfo("version: '1.0.0'")).toThrow(/versionCode/);
    });

    it('throws when version is missing', () => {
      expect(() => readVersionInfo('versionCode: 3')).toThrow(/version/);
    });
  });

  describe('buildReleaseTag', () => {
    it('builds v<version>-build<versionCode>', () => {
      expect(buildReleaseTag('1.0.0', 30)).toBe('v1.0.0-build30');
    });
  });

  describe('buildPushCommands', () => {
    it('lists branch and tag pushes', () => {
      expect(buildPushCommands('v1.0.0-build30')).toEqual([
        'git push origin main',
        'git push origin v1.0.0-build30',
      ]);
    });
  });

  describe('checkBranch', () => {
    it('passes on main', () => {
      expect(checkBranch(fakeExec(GIT_OK))).toBeNull();
    });

    it('fails on another branch and names it', () => {
      const exec = fakeExec({ 'git rev-parse --abbrev-ref HEAD': 'feat/x' });
      expect(checkBranch(exec)).toMatch(/must run on "main".*"feat\/x"/);
    });
  });

  describe('checkCleanTree', () => {
    it('passes when porcelain output is empty', () => {
      expect(checkCleanTree(fakeExec(GIT_OK))).toBeNull();
    });

    it('fails when there are uncommitted changes', () => {
      const exec = fakeExec({ 'git status --porcelain': ' M app.config.js' });
      expect(checkCleanTree(exec)).toMatch(/not clean/);
    });
  });

  describe('checkUpToDate', () => {
    it('passes when HEAD equals origin/main', () => {
      expect(checkUpToDate(fakeExec(GIT_OK))).toBeNull();
    });

    it('fails when HEAD differs from origin/main', () => {
      const exec = fakeExec({ ...GIT_OK, 'git rev-parse origin/main': 'def456' });
      expect(checkUpToDate(exec)).toMatch(/not up to date with origin\/main/);
    });

    it('fails with a clear message when fetch fails', () => {
      const exec = fakeExec({ ...GIT_OK, 'git fetch origin main': new Error('offline') });
      expect(checkUpToDate(exec)).toMatch(/Could not fetch origin\/main.*offline/);
    });
  });

  describe('checkRequiredFiles', () => {
    it('passes when every required file exists', () => {
      expect(checkRequiredFiles(() => true, '/repo')).toEqual([]);
    });

    it('reports each missing file', () => {
      const errors = checkRequiredFiles((p) => !p.endsWith('keystore.properties'), '/repo');
      expect(errors).toHaveLength(1);
      expect(errors[0]).toMatch(/keystore\.properties/);
    });

    it('requires .env, keystore and the service account', () => {
      expect(REQUIRED_FILES).toEqual(
        expect.arrayContaining(['.env', 'keystore.properties', 'items-d4904-a43b0cb6297e.json'])
      );
    });
  });

  describe('runPreflight', () => {
    it('is ok when everything passes', () => {
      expect(runPreflight({ exec: fakeExec(GIT_OK), exists: () => true, root: '/repo' })).toEqual({
        ok: true,
        errors: [],
      });
    });

    it('collects every failure instead of stopping at the first', () => {
      const exec = fakeExec({ ...GIT_OK, 'git rev-parse --abbrev-ref HEAD': 'dev', 'git status --porcelain': '?? x' });
      const result = runPreflight({ exec, exists: () => false, root: '/repo' });
      expect(result.ok).toBe(false);
      expect(result.errors.length).toBeGreaterThanOrEqual(5);
    });
  });

  describe('buildPlan', () => {
    const info = { version: '1.0.0', versionCode: 29 };

    it('plans the full flow with the next versionCode and tag', () => {
      const plan = buildPlan({ ...info, push: false });
      const text = plan.join('\n');
      expect(text).toMatch(/npm run lint/);
      expect(text).toMatch(/npm run check-for-typescript-errors/);
      expect(text).toMatch(/npm test/);
      expect(text).toMatch(/29 -> 30/);
      expect(text).toMatch(/publishReleaseBundle/);
      expect(text).toMatch(/chore\(android\): bump versionCode to 30/);
      expect(text).toMatch(/v1\.0\.0-build30/);
    });

    it('keeps push opt-in and mentions it when enabled', () => {
      expect(buildPlan({ ...info, push: false }).join('\n')).toMatch(/Print the push commands/);
      expect(buildPlan({ ...info, push: true }).join('\n')).toMatch(/Push commit and tag/);
    });

    it('orders publish before commit and tag', () => {
      const text = buildPlan({ ...info, push: false }).join('\n');
      expect(text.indexOf('publishReleaseBundle')).toBeLessThan(text.indexOf('Commit'));
      expect(text.indexOf('Commit')).toBeLessThan(text.indexOf('Tag'));
    });
  });

  describe('buildPromoteArgs', () => {
    it('promotes alpha to production as a completed 100% rollout', () => {
      expect(buildPromoteArgs()).toEqual([
        'promoteArtifact',
        '--from-track',
        'alpha',
        '--promote-track',
        'production',
        '--release-status',
        'completed',
      ]);
    });

    it('never requests a staged rollout', () => {
      expect(buildPromoteArgs()).not.toContain('--user-fraction');
    });
  });

  describe('checkPromoteFiles', () => {
    it('passes when the service account and gradlew exist', () => {
      expect(checkPromoteFiles(() => true, '/repo', '/repo/android/gradlew')).toEqual([]);
    });

    it('reports a missing service account', () => {
      const errors = checkPromoteFiles((p) => !p.endsWith(SERVICE_ACCOUNT_FILE), '/repo', '/repo/android/gradlew');
      expect(errors).toEqual([expect.stringContaining(SERVICE_ACCOUNT_FILE)]);
    });

    it('reports a missing gradlew and hints at running release:play first', () => {
      const errors = checkPromoteFiles((p) => !p.includes('gradlew'), '/repo', '/repo/android/gradlew');
      expect(errors).toEqual([expect.stringMatching(/gradlew.*release:play/s)]);
    });
  });
});
