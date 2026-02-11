const IS_DEBUG = process.env.APP_VARIANT === 'debug';

module.exports = {
  expo: {
    name: IS_DEBUG ? 'mobile-debug' : 'mobile',
    slug: 'mobile',
    version: '1.0.0',
    orientation: 'portrait',
    icon: './assets/icon.png',
    userInterfaceStyle: 'light',
    newArchEnabled: true,
    scheme: 'mobile',
    splash: {
      image: './assets/splash-icon.png',
      resizeMode: 'contain',
      backgroundColor: '#ffffff',
    },
    ios: {
      supportsTablet: true,
      bundleIdentifier: IS_DEBUG ? 'com.anonymous.mobile.debug' : 'com.anonymous.mobile',
    },
    android: {
      adaptiveIcon: {
        foregroundImage: './assets/adaptive-icon.png',
        backgroundColor: '#ffffff',
      },
      edgeToEdgeEnabled: true,
      predictiveBackGestureEnabled: false,
      package: IS_DEBUG ? 'com.anonymous.mobile.debug' : 'com.anonymous.mobile',
      permissions: ['POST_NOTIFICATIONS'],
      googleServicesFile: './google-services.json',
    },
    notification: {
      icon: './assets/icon.png',
      color: '#2196F3',
    },
    web: {
      favicon: './assets/favicon.png',
    },
    plugins: [
      '@react-native-google-signin/google-signin',
    ],
  },
};
