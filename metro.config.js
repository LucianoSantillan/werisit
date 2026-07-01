const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

const projectRoot = __dirname;
const monorepoRoot = path.resolve(projectRoot, '../..');

const config = getDefaultConfig(projectRoot);

config.watchFolders = [monorepoRoot];

// Resolve modules from app-level node_modules first, then monorepo root.
// This is needed because npm workspaces hoists most packages to the monorepo root.
config.resolver.nodeModulesPaths = [
  path.resolve(projectRoot, 'node_modules'),
  path.resolve(monorepoRoot, 'node_modules'),
];

// Explicitly map hoisted packages so Metro resolves them from their actual location
// rather than trying to resolve relative to the monorepo root's directory.
config.resolver.extraNodeModules = new Proxy(
  {},
  {
    get: (target, name) => {
      if (name in target) return target[name];
      // Fall back to monorepo root node_modules
      const hoisted = path.join(monorepoRoot, 'node_modules', name);
      return hoisted;
    },
  }
);

module.exports = config;
