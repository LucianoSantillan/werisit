const path = require('path');

module.exports = (request, options) => {
  // For react, react-native, and react-test-renderer, resolve from mobile's node_modules
  if (request === 'react' || request === 'react-native' || request === 'react-test-renderer') {
    try {
      // Try to resolve from the mobile workspace's node_modules first
      return options.defaultResolver(request, {
        ...options,
        basedir: path.resolve(__dirname, '../../node_modules/mobile/node_modules'),
      });
    } catch (e) {
      // Fallback to normal resolution
    }
  }

  // Default resolver for everything else
  return options.defaultResolver(request, options);
};
