# @fordevreason/shared

Shared business logic package for web, mobile, and backend applications.

## Features

- **Domain-Driven Design**: Item aggregate with validation
- **Platform-agnostic**: Works on web, mobile, and Node.js
- **Type-safe**: Full TypeScript support
- **Validation**: Yup-based schema validation

## Installation

This package is part of the monorepo and is automatically linked.

## UUID Configuration

The package uses a platform-agnostic UUID abstraction. Each platform must configure its UUID generator at startup.

### Mobile Setup (React Native/Expo)

1. Install expo-crypto:
```bash
npx expo install expo-crypto
```

2. Import the setup at your app entry point:
```typescript
// apps/mobile/index.ts or App.tsx
import './config/uuid-setup';
```

### Web Setup

1. The uuid library should already be installed

2. Import the setup at your app entry point:
```typescript
// apps/web/src/index.tsx or main entry
import './config/uuid-setup';
```

### Backend Setup

```typescript
import { setUUIDGenerator } from '@fordevreason/shared';
import { v4 as uuidv4 } from 'uuid';

setUUIDGenerator(() => uuidv4());
```

## Usage

### Creating Items

```typescript
import { Item } from '@fordevreason/shared';

// Create a new item with validation
try {
  const item = await Item.create({
    name: 'My Item',
    description: 'Optional description',
    images: ['https://example.com/image.jpg']
  });

  console.log(item.toJSON());
  // { id: 'uuid-here', name: 'My Item', ... }
} catch (error) {
  // Handle validation errors
}
```

### Validating Without Creating

```typescript
import { Item } from '@fordevreason/shared';

const result = await Item.validate({
  name: '', // Invalid: name is required
  description: 'Test'
});

if (!result.success) {
  console.log(result.errors);
  // [{ field: 'name', message: 'Name is required' }]
}
```

## Business Rules

- **Name**: Required, 1-100 characters
- **Description**: Optional, max 500 characters
- **Images**: Optional array of URLs, max 10 images
