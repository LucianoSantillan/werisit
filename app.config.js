const path = require('path');

const IS_DEBUG = process.env.APP_VARIANT === 'debug';

// Resolve paths from this config file so EAS prebuild (run from monorepo root) finds assets
const projectRoot = __dirname;

module.exports = {
  expo: {
    name: IS_DEBUG ? 'Werisit (Debug)' : 'Werisit',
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
      bundleIdentifier: 'com.werisit.app',
    },
    android: {
      versionCode: 31,
      adaptiveIcon: {
        foregroundImage: path.join(projectRoot, 'assets', 'adaptive-icon.png'),
        backgroundColor: '#ffffff',
      },
      edgeToEdgeEnabled: true,
      predictiveBackGestureEnabled: false,
      package: 'com.werisit.app',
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
      'expo-localization',
      './plugins/withReleaseSigning',
      './plugins/withPlayPublisher',
      './plugins/withGradleBuildCache',
      [
        '@sentry/react-native/expo',
        {
          organization: 'luciano-gkz',
          project: 'react-native',
          url: 'https://de.sentry.io/', // org lives on EU data residency; default sentry.io would 401
        },
      ],
      './plugins/withSentryNativeAutoInit',
    ],
  },
};
