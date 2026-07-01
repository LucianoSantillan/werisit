const path = require('path');

module.exports = function (api) {
  api.cache(true);
  return {
    presets: ['babel-preset-expo'],
    plugins: [
      'expo-router/babel',
      ['module:react-native-dotenv', {
        moduleName: '@env',
        // Resolve .env relative to this config so it's found when Gradle/Metro runs from android/ or monorepo root
        path: path.resolve(__dirname, '.env'),
      }]
    ]
  };
};
