const { withAppBuildGradle } = require('@expo/config-plugins');

// Configures the release build to sign with the EAS-managed keystore (release.keystore)
// instead of the debug keystore, matching the SHA-1 registered in Firebase for com.anonymous.mobile.
function withReleaseSigning(config) {
  return withAppBuildGradle(config, (config) => {
    const { contents } = config.modResults;

    const releaseSigningConfig = `
        release {
            def keystorePropertiesFile = rootProject.file("../keystore.properties")
            def keystoreProperties = new Properties()
            if (keystorePropertiesFile.exists()) {
                keystoreProperties.load(new FileInputStream(keystorePropertiesFile))
                storeFile file(keystoreProperties['storeFile'])
                storePassword keystoreProperties['storePassword']
                keyAlias keystoreProperties['keyAlias']
                keyPassword keystoreProperties['keyPassword']
            } else {
                storeFile signingConfigs.debug.storeFile
                storePassword signingConfigs.debug.storePassword
                keyAlias signingConfigs.debug.keyAlias
                keyPassword signingConfigs.debug.keyPassword
            }
        }`;

    if (!contents.includes("keystoreProperties['storeFile']")) {
      config.modResults.contents = contents.replace(
        /signingConfigs\s*\{/,
        (match) => `${match}${releaseSigningConfig}`
      );
    }

    config.modResults.contents = config.modResults.contents.replace(
      /release\s*\{\s*\/\/ Caution![\s\S]*?signingConfig signingConfigs\.debug/,
      (match) => match.replace('signingConfig signingConfigs.debug', 'signingConfig signingConfigs.release')
    );

    return config;
  });
}

module.exports = withReleaseSigning;
