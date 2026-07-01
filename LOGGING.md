# Debug Logging Guide

This app includes file-based logging for debug builds to help with debugging on physical devices.

---

## Quick Start

### 1. Use the Logger in Your Code

Replace `console.log()` with the logger:

```typescript
import { logger } from '@/shared/lib/file-logger';

// Instead of console.log()
logger.log('User clicked button', { buttonId: 'save' });

// Instead of console.error()
logger.error('Failed to save item', error);

// Other levels
logger.warn('Storage almost full');
logger.info('App started');
logger.debug('Debug information', { someData: 123 });
```

### 2. Access the Logs

Use the convenient npm scripts:

```bash
# Pull logs to a file (saves to debug-logs.log)
npm run logs:pull

# View logs directly in terminal
npm run logs:view

# Watch logs in real-time (like tail -f)
npm run logs:tail

# List all log files with sizes
npm run logs:list

# Clear all logs from device
npm run logs:clear
```

---

## npm Scripts Reference

All scripts are located in `package.json` under the `scripts` section.

### `npm run logs:pull`
**What it does:** Downloads the current log file from your device and saves it as `debug-logs.log` in your project directory.

**When to use:** After testing your app, pull the logs to review them in your text editor.

**Command:** `adb exec-out run-as com.anonymous.mobile.debug cat files/logs/app.log > debug-logs.log`

**Example output:** Creates `debug-logs.log` file with content like:
```
[2025-11-11T10:30:45.123Z] [LOG] User clicked button {"buttonId":"save"}
[2025-11-11T10:30:46.456Z] [ERROR] Failed to save item Error: Network timeout
```

---

### `npm run logs:view`
**What it does:** Displays logs directly in your terminal without saving to a file.

**When to use:** Quick check of current logs without creating a file.

**Command:** `adb exec-out run-as com.anonymous.mobile.debug cat files/logs/app.log`

**Example output:**
```
[2025-11-11T10:30:45.123Z] [LOG] App started
[2025-11-11T10:30:46.456Z] [INFO] Loading user data
[2025-11-11T10:30:47.789Z] [WARN] Slow network detected
```

---

### `npm run logs:tail`
**What it does:** Streams logs in real-time (like `tail -f`). Keeps running and shows new logs as they're written.

**When to use:** During active debugging when you want to see logs appear live as you interact with the app.

**Command:** `adb shell run-as com.anonymous.mobile.debug tail -f files/logs/app.log`

**How to use:**
1. Run the command
2. Interact with your app
3. See logs appear immediately in terminal
4. Press `Ctrl+C` to stop

**Example:**
```
[2025-11-11T10:35:01.123Z] [LOG] Button pressed
[2025-11-11T10:35:02.456Z] [LOG] Loading data...
[2025-11-11T10:35:03.789Z] [LOG] Data loaded successfully
^C (you press Ctrl+C to exit)
```

---

### `npm run logs:list`
**What it does:** Lists all log files on the device with their sizes and timestamps.

**When to use:** Check how many log files exist and when they were created.

**Command:** `adb shell run-as com.anonymous.mobile.debug ls -lh files/logs/`

**Example output:**
```
-rw-------  1 u0_a123 u0_a123  2.3M Nov 11 10:30 app.log
-rw-------  1 u0_a123 u0_a123  5.2M Nov 10 15:45 app_2025-11-10T15-45-30.log
-rw-------  1 u0_a123 u0_a123  4.8M Nov 09 09:15 app_2025-11-09T09-15-12.log
```

---

### `npm run logs:clear`
**What it does:** Deletes ALL log files from the device to free up space.

**When to use:** When logs are taking up too much space, or you want to start with a clean slate.

**Command:** `adb shell run-as com.anonymous.mobile.debug rm -rf files/logs/*.log`

**Warning:** This permanently deletes all logs! Make sure to pull important logs first with `npm run logs:pull`.

---

## How It Works

### Automatic Features

1. **Debug builds only:** Logging only happens when `APP_VARIANT=debug` or `__DEV__` is true
2. **Automatic log rotation:** When log file exceeds 5MB, it's automatically renamed with a timestamp and a new file is created
3. **Dual output:** All logs go to BOTH the console (for Metro) AND the file (for later review)

### Log File Location

**On device:** `/data/data/com.anonymous.mobile.debug/files/logs/app.log`

**After pulling:** `debug-logs.log` in your project root (apps/mobile directory)

### Log Format

```
[ISO_TIMESTAMP] [LEVEL] message {"optional":"json","data":"here"}
```

Example:
```
[2025-11-11T10:30:45.123Z] [LOG] User action {"type":"button_click","id":"save"}
[2025-11-11T10:30:46.456Z] [ERROR] Save failed Error: Network timeout
  at saveItem (src/features/items/saveItem.ts:42)
  at onClick (src/components/SaveButton.tsx:15)
```

---

## Common Use Cases

### Use Case 1: Debug a Specific Feature

```bash
# 1. Clear old logs
npm run logs:clear

# 2. Test your feature in the app

# 3. Pull logs to review
npm run logs:pull

# 4. Open debug-logs.log in your editor
code debug-logs.log  # or: vim debug-logs.log
```

### Use Case 2: Monitor Live Activity

```bash
# Start tailing logs
npm run logs:tail

# Interact with your app - logs appear in real-time
# Press Ctrl+C when done
```

### Use Case 3: Share Logs with Team

```bash
# Pull logs
npm run logs:pull

# Logs are now in debug-logs.log - commit or share this file
git add debug-logs.log
# Or send via Slack/email/etc.
```

### Use Case 4: Check Log File Size

```bash
# See all log files and their sizes
npm run logs:list

# If they're too big, clear them
npm run logs:clear
```

---

## Alternative: In-App Log Viewer

You can also view/share logs from within the app using the `DebugLogViewer` component.

### Setup

Add to any screen (e.g., a debug/settings screen):

```typescript
import { DebugLogViewer } from '@/shared/components/DebugLogViewer';

export default function DebugScreen() {
  return <DebugLogViewer />;
}
```

### Features

- **View logs** directly in the app
- **Share logs** via email, WhatsApp, messaging apps, or save to Files
- **Clear logs** with a button
- **See ADB command** for reference

---

## Troubleshooting

### "adb: device offline" or "adb: no devices/emulators found"

**Problem:** Device not connected or USB debugging not enabled.

**Solution:**
1. Check USB cable is connected
2. Enable USB debugging on your phone (Settings > Developer Options)
3. Run `adb devices` to verify connection
4. Accept "Allow USB debugging" prompt on phone

### "run-as: Package 'com.anonymous.mobile.debug' is not debuggable"

**Problem:** You're trying to access logs from a release build.

**Solution:** These scripts only work with debug builds. Make sure you built with:
```bash
npm run android:debug:build-install
```

### Logs are empty or missing

**Problem:** No logs have been written yet, or logger not used in code.

**Solution:**
1. Make sure you're using `logger.log()` instead of `console.log()`
2. Import: `import { logger } from '@/shared/lib/file-logger'`
3. Check you're running a debug build

### "Permission denied" when pulling logs

**Problem:** ADB doesn't have permission to access app's private directory.

**Solution:** Use `run-as` command (already included in scripts). This temporarily runs the command as the app user.

### Log file too large

**Problem:** Log file is several MB and hard to read.

**Solution:**
- Logs auto-rotate at 5MB
- View just the end: `npm run logs:tail`
- Clear old logs: `npm run logs:clear`
- Or manually: `tail -100 debug-logs.log` to see last 100 lines

---

## Technical Details

### Implementation Files

- **Logger:** `src/shared/lib/file-logger.ts`
- **Debug Viewer:** `src/shared/components/DebugLogViewer.tsx`
- **Config:** Checks `Constants.expoConfig.name` includes "debug" or `__DEV__` is true

### Dependencies

- `expo-file-system` - For writing log files
- `expo-sharing` - For sharing logs from app
- `expo-constants` - For checking debug mode

### Log Rotation

When `app.log` exceeds 5MB:
1. Current file renamed to `app_YYYY-MM-DDTHH-MM-SS.log`
2. New `app.log` file created
3. Old logs remain on device until manually cleared

### Performance

- File writes are synchronous but fast (~1ms per log entry)
- No performance impact on release builds (logging disabled)
- Files stored in app's private directory (doesn't affect user storage quota)

---

## Summary

**For quick debugging:**
```bash
npm run logs:tail    # Watch live
npm run logs:pull    # Download logs
```

**For cleanup:**
```bash
npm run logs:clear   # Delete all logs
```

**In your code:**
```typescript
import { logger } from '@/shared/lib/file-logger';
logger.log('message', data);
```

That's it! Happy debugging!
