# Play Store Build Guide

## Build command (from `apps/mobile/android/`)

```bash
EXPO_NO_METRO_WORKSPACE_ROOT=1 NODE_ENV=production APP_VARIANT=release ./gradlew bundleRelease --console=plain
```

Output: `android/app/build/outputs/bundle/release/app-release.aab`

---

## Package name

Defined in `app.config.js`:
```js
package: IS_DEBUG ? 'com.werisit.app.debug' : 'com.werisit.app',
```

---

## google-services.json

Located at `android/app/google-services.json`. Must have `com.werisit.app` as `package_name`.

**TODO: register `com.werisit.app` in Firebase Console** (Project Settings → Your apps → Add Android app), download the real `google-services.json` and replace the current one. Also add the release keystore SHA-1:
```bash
keytool -list -v -keystore apps/mobile/release.keystore -alias 6f63c6deb0bed1e29ed0ed83f7e4ed2e -storepass e26ed8397256327f11d0aa84903ec157
```

The current `google-services.json` has the package name edited manually — Google Sign-In will not work until Firebase is updated.

---

## Upload to Play Store

1. Go to Play Console → your app → Testing → Internal testing
2. Create new release → upload the `.aab`
3. Save → Review → Start rollout
