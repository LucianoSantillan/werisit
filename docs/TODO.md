# Technical Debt & Future Work

## Critical Issues

### 1. Auto-build Shared Package
**Priority:** HIGH
**Status:** Not Started

**Problem:**
When you modify files in `packages/shared/src/entities/` (like Item.ts or Space.ts), the TypeScript code must be compiled to JavaScript before the mobile app can use the changes. Currently you must remember to run:

```bash
cd packages/shared
npm run build
```

**Why this happens:**
- The shared package contains TypeScript source code in `src/`
- TypeScript must be compiled to JavaScript in `dist/`
- The mobile app imports from the compiled `dist/` folder
- If you don't rebuild, the app uses OLD compiled code

**Example of what goes wrong:**
```
1. You edit packages/shared/src/entities/item/Item.ts
2. You add a new field: tags?: string[]
3. You run the mobile app
4. 🐛 Your new field doesn't work!
5. Why? The app is still using the old dist/Item.js file
6. You run: cd packages/shared && npm run build
7. ✅ Now it works!
```

**Real incident:**
When we added the `tags` feature on 2025-10-19, tags weren't being saved. After 20 minutes of debugging, we realized the shared package wasn't rebuilt. After running `npm run build`, everything worked.

**Solutions:**

**Option A: Watch Mode (Easiest)**
Leave TypeScript running in watch mode during development:

```bash
# Terminal 1: Watch shared package
cd packages/shared
npm run dev

# Terminal 2: Run mobile app
cd apps/mobile
npm start
```

Add this to `packages/shared/package.json`:
```json
{
  "scripts": {
    "dev": "tsc --watch",
    "build": "tsc"
  }
}
```

**Option B: Auto-build Before Start (Better)**
Modify `apps/mobile/package.json` to auto-rebuild shared before starting:

```json
{
  "scripts": {
    "prestart": "npm run build --workspace=@fordevreason/shared",
    "start": "expo start"
  }
}
```

**Option C: Turborepo (Overkill for now)**
Use a monorepo build tool that handles dependencies automatically. Consider when the team grows.

**Recommended:** Start with Option A (watch mode), then move to Option B when more stable.

---

## Dependencies

### 2. Deprecated expo-image-manipulator API
**Priority:** MEDIUM
**Status:** Not Started

**Problem:**
Using deprecated `manipulateAsync()` method. TypeScript shows deprecation warning. This will break in future Expo SDK versions.

**Current code:**
```typescript
// File: apps/mobile/services/openai.ts:19
const manipResult = await ImageManipulator.manipulateAsync(
  uri,
  [],
  { base64: true, format: ImageManipulator.SaveFormat.JPEG, compress: 0.8 }
);
```

**Warning message:**
```
The signature 'manipulateAsync' is deprecated. [6387]
```

**Migration path:**
1. Wait for Expo SDK 50+ to be stable
2. Update to new API (likely `useImageManipulator` hook or new `manipulate` method)
3. Test base64 image conversion thoroughly
4. Ensure OpenAI integration still works

**References:**
- File: `apps/mobile/services/openai.ts`
- Docs: https://docs.expo.dev/versions/latest/sdk/imagemanipulator/

**Note:** Not urgent - still works fine. Just needs updating before upgrading Expo SDK.

---

### 3. MediaTypeOptions Deprecation (expo-image-picker)
**Priority:** LOW
**Status:** Not Started

**Problem:**
`MediaTypeOptions` enum is deprecated in expo-image-picker.

**Location:**
- File: `apps/mobile/views/spaces-items-list/SpacesItemsListPage.tsx:495`

**Solution:**
Check latest expo-image-picker docs and update to new API when upgrading Expo.

---

## How to Use This File

**When you think "I should fix this later":**
- Add it here with clear explanation of the problem

**Before adding contributors:**
- Fix issue #1 (auto-build) to avoid confusion
- Create GitHub issues for each item
- Add setup instructions to README

---

**Last Updated:** 2025-10-19
