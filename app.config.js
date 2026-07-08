const path = require('path');

const IS_DEBUG = process.env.APP_VARIANT === 'debug';

// Resolve paths from this config file so EAS prebuild (run from monorepo root) finds assets
const projectRoot = __dirname;

module.exports = {
  expo: {
    name: IS_DEBUG ? 'mobile-debug' : 'mobile',
    slug: 'mobile',
    version: '1.0.0',
    extra: {
      eas: {
        projectId: 'f7ea7f59-63e3-4587-a28a-d27fba15ebe9',
      },
    },
    orientation: 'portrait',
    icon: path.join(projectRoot, 'assets', 'icon.png'),
    userInterfaceStyle: 'light',
    newArchEnabled: true,
    scheme: 'mobile',
    splash: {
      image: path.join(projectRoot, 'assets', 'splash-icon.png'),
      resizeMode: 'contain',
      backgroundColor: '#ffffff',
    },
    ios: {
      supportsTablet: true,
      bundleIdentifier: IS_DEBUG ? 'com.anonymous.mobile.debug' : 'com.anonymous.mobile',
    },
    android: {
      versionCode: 2,
      adaptiveIcon: {
        foregroundImage: path.join(projectRoot, 'assets', 'adaptive-icon.png'),
        backgroundColor: '#ffffff',
      },
      edgeToEdgeEnabled: true,
      predictiveBackGestureEnabled: false,
      package: IS_DEBUG ? 'com.anonymous.mobile.debug' : 'com.anonymous.mobile',
      permissions: ['POST_NOTIFICATIONS'],
      googleServicesFile: path.join(projectRoot, 'google-services.json'),
    },
    notification: {
      icon: path.join(projectRoot, 'assets', 'icon.png'),
      color: '#2196F3',
    },
    web: {
      favicon: path.join(projectRoot, 'assets', 'favicon.png'),
    },
    plugins: [
      '@react-native-google-signin/google-signin',
      './plugins/withReleaseSigning',
    ],
  },
};
