const path = require('path');
const { withProjectBuildGradle, withAppBuildGradle } = require('@expo/config-plugins');

// Adds gradle-play-publisher so `./gradlew publishReleaseBundle` uploads the
// release AAB straight to Play Console (closed testing / alpha track by default;
// set PLAY_TRACK=internal for internal testing) using
// the RevenueCat service account (also granted "Release to testing tracks"
// in Play Console).
function withPlayPublisher(config) {
  config = withProjectBuildGradle(config, (config) => {
    const { contents } = config.modResults;
    const classpathLine = "classpath('com.github.triplet.gradle:play-publisher:3.9.1')";

    if (!contents.includes('com.github.triplet.gradle:play-publisher')) {
      config.modResults.contents = contents.replace(
        /classpath\('com\.facebook\.react:react-native-gradle-plugin'\)/,
        (match) => `${match}\n    ${classpathLine}`
      );
    }

    return config;
  });

  config = withAppBuildGradle(config, (config) => {
    const { contents } = config.modResults;

    if (!contents.includes('apply plugin: "com.github.triplet.play"')) {
      config.modResults.contents = contents.replace(
        /apply plugin: "com\.facebook\.react"/,
        (match) => `${match}\napply plugin: "com.github.triplet.play"`
      );
    }

    if (!contents.includes('com.github.triplet.gradle.androidpublisher.ReleaseStatus')) {
      const serviceAccountPath = path
        .join(__dirname, '..', 'items-d4904-a43b0cb6297e.json')
        .replace(/\\/g, '/');

      config.modResults.contents += `

play {
    serviceAccountCredentials.set(file("${serviceAccountPath}"))
    defaultToAppBundles.set(true)
    track.set(System.getenv("PLAY_TRACK") ?: "alpha")
    releaseStatus.set(com.github.triplet.gradle.androidpublisher.ReleaseStatus.COMPLETED)
}`;
    }

    return config;
  });

  return config;
}

module.exports = withPlayPublisher;
