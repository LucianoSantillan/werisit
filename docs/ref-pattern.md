# The Imperative Handle Pattern in React

> A comprehensive guide to using forwardRef and useImperativeHandle for component communication

## Introduction

When building React applications, we typically follow a **declarative** programming model: we describe *what* the UI should look like, and React handles *how* to make it happen. However, there are scenarios where we need **imperative** control—directly calling methods on child components rather than passing props.

This is where the **Imperative Handle Pattern** comes in, using React's `forwardRef` and `useImperativeHandle` APIs.

## What is the Imperative Handle Pattern?

The Imperative Handle Pattern is a formal React pattern for exposing controlled, imperative APIs from child components to their parents.

**Pattern name:** "Imperative Handle Pattern" or "Ref Handle Pattern"

**Related patterns:**
- **Facade Pattern** - We hide internal complexity behind a simple interface
- **Component Communication Pattern** - Alternative to prop-based communication

### The Core APIs

```typescript
// Child component exposes imperative methods
const ChildComponent = forwardRef<RefType, PropsType>((props, ref) => {
  const [internalState, setInternalState] = useState();

  useImperativeHandle(ref, () => ({
    // Expose only these methods, hide internal state
    doSomething: () => {
      setInternalState(newValue);
    }
  }));

  return <div>...</div>;
});

// Parent component uses the ref
function ParentComponent() {
  const childRef = useRef<RefType>(null);

  return (
    <>
      <ChildComponent ref={childRef} />
      <button onClick={() => childRef.current?.doSomething()}>
        Trigger Child Action
      </button>
    </>
  );
}
```

## Why We Use This Pattern

The Imperative Handle Pattern serves two main architectural purposes:

### 1. Encapsulation

**Hide internal state and only expose controlled actions.**

Instead of the parent managing the child's state through multiple props, the child owns its state and exposes only the actions the parent can trigger.

```typescript
// ❌ WITHOUT the pattern - Parent manages everything
function Parent() {
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);

  return (
    <Modal
      visible={modalVisible}
      item={selectedItem}
      onClose={() => setModalVisible(false)}
    />
  );
}

// ✅ WITH the pattern - Child manages its own state
function Parent() {
  const modalRef = useRef<ModalRef>(null);

  return (
    <Modal ref={modalRef} />
    // Later: modalRef.current?.show(item)
  );
}
```

### 2. Inversion of Control

**The parent triggers actions, but doesn't control implementation.**

The parent doesn't need to know *how* the action is performed—it just says *what* should happen. This creates cleaner separation of concerns.

## When to Use Refs (Imperative Handle)

### ✅ Good Use Cases

#### 1. Modal/Dialog Management

Modals are event-driven and naturally imperative:

```typescript
export interface ModalRef {
  show: (data: Item) => void;
  hide: () => void;
}

export const ItemActionsMenu = forwardRef<ModalRef, Props>(
  function ItemActionsMenu({ onEdit, onMove }, ref) {
    const [visible, setVisible] = useState(false);
    const [item, setItem] = useState<Item | null>(null);

    useImperativeHandle(ref, () => ({
      show: (data) => {
        setItem(data);
        setVisible(true);
      },
      hide: () => {
        setVisible(false);
        setItem(null);
      }
    }));

    return (
      <Modal visible={visible} onClose={() => setVisible(false)}>
        {/* Modal content */}
      </Modal>
    );
  }
);

// Usage - Clean and imperative
function Parent() {
  const modalRef = useRef<ModalRef>(null);

  const handleItemLongPress = (item: Item) => {
    modalRef.current?.show(item);
  };

  return <ItemActionsMenu ref={modalRef} />;
}
```

#### 2. Focus Management

DOM focus operations are inherently imperative:

```typescript
export interface InputRef {
  focus: () => void;
  blur: () => void;
  clear: () => void;
}

export const CustomInput = forwardRef<InputRef, Props>(
  function CustomInput(props, ref) {
    const inputRef = useRef<TextInput>(null);

    useImperativeHandle(ref, () => ({
      focus: () => inputRef.current?.focus(),
      blur: () => inputRef.current?.blur(),
      clear: () => inputRef.current?.clear()
    }));

    return <TextInput ref={inputRef} {...props} />;
  }
);
```

#### 3. Animation Triggers

Animations are typically triggered imperatively:

```typescript
export interface AnimatedComponentRef {
  play: () => void;
  pause: () => void;
  reset: () => void;
}
```

#### 4. Form Operations

Form validation and submission benefit from imperative APIs:

```typescript
export interface FormRef {
  submit: () => Promise<void>;
  validate: () => boolean;
  reset: () => void;
  getValues: () => FormData;
}
```

#### 5. Navigation/Scroll Control

Position and navigation controls are naturally imperative:

```typescript
export interface NavigationRef {
  navigateToSpace: (space: Space) => void;
  navigateBack: () => void;
  resetToRoot: () => void;
}
```

### Summary of Good Use Cases

- **Imperative operations** that don't fit declarative props
- **Event-driven actions** triggered by user interactions
- **DOM manipulations** (focus, scroll, measure)
- **Animations and transitions**
- **Third-party library integration** requiring imperative control
- **Complex state machines** where parent just triggers transitions

## When NOT to Use Refs (Use Props Instead)

### ❌ Anti-patterns

#### 1. Simple Show/Hide Toggle

If the parent just needs to toggle visibility, use a prop:

```typescript
// ❌ BAD - Over-engineering with refs
const Dialog = forwardRef<DialogRef>((_, ref) => {
  const [visible, setVisible] = useState(false);

  useImperativeHandle(ref, () => ({
    toggle: () => setVisible(!visible)
  }));

  return <Modal visible={visible} />;
});

// ✅ GOOD - Simple prop
function Dialog({ visible, onClose }: Props) {
  return <Modal visible={visible} onRequestClose={onClose} />;
}
```

#### 2. Parent Owns the State Logically

If the parent's logic depends on knowing the child's state:

```typescript
// ❌ BAD - Parent needs to know state but can't see it
const Counter = forwardRef<CounterRef>((_, ref) => {
  const [count, setCount] = useState(0);

  useImperativeHandle(ref, () => ({
    increment: () => setCount(c => c + 1),
    getValue: () => count // Parent needs getter? Use props!
  }));

  return <Text>{count}</Text>;
});

// ✅ GOOD - Parent controls state it needs to know about
function Parent() {
  const [count, setCount] = useState(0);

  // Parent can use count in its own logic
  const isMaxed = count >= 10;

  return (
    <>
      <Counter value={count} />
      <Button
        onPress={() => setCount(c => c + 1)}
        disabled={isMaxed}
      />
    </>
  );
}
```

#### 3. Data That Flows Naturally Down

Use props for data that naturally flows from parent to child:

```typescript
// ❌ BAD - Fighting React's data flow
const UserProfile = forwardRef<ProfileRef>((_, ref) => {
  const [user, setUser] = useState<User | null>(null);

  useImperativeHandle(ref, () => ({
    setUser: (userData) => setUser(userData)
  }));

  return <div>{user?.name}</div>;
});

// ✅ GOOD - Natural data flow
function UserProfile({ user }: { user: User }) {
  return <div>{user.name}</div>;
}
```

#### 4. Breaking React's Mental Model

Don't use refs just to be different:

```typescript
// ❌ BAD - Confusing and unidiomatic
const ThemeToggle = forwardRef<ThemeRef>((_, ref) => {
  const [isDark, setIsDark] = useState(false);

  useImperativeHandle(ref, () => ({
    toggleTheme: () => setIsDark(!isDark)
  }));

  return <Switch value={isDark} />;
});

// ✅ GOOD - Standard React pattern
function ThemeToggle({ isDark, onToggle }: Props) {
  return <Switch value={isDark} onValueChange={onToggle} />;
}
```

## Comparison: Props vs Refs

### Props Approach (Declarative)

```typescript
// Parent manages all state
function Parent() {
  const [visible, setVisible] = useState(false);
  const [selectedItem, setSelectedItem] = useState<Item | null>(null);

  const handleItemLongPress = (item: Item) => {
    setSelectedItem(item);
    setVisible(true);
  };

  const handleClose = () => {
    setVisible(false);
    setSelectedItem(null);
  };

  return (
    <>
      <ItemList onItemLongPress={handleItemLongPress} />
      <ItemActionsMenu
        visible={visible}
        item={selectedItem}
        onClose={handleClose}
        onEdit={() => {/* ... */}}
        onMove={() => {/* ... */}}
        onDelete={() => {/* ... */}}
      />
    </>
  );
}

// Child is purely presentational
function ItemActionsMenu({ visible, item, onClose, onEdit, onMove, onDelete }: Props) {
  return (
    <Modal visible={visible} onRequestClose={onClose}>
      {/* Menu items */}
    </Modal>
  );
}
```

**Props count:** 6-7 props (visible, item, onClose, onEdit, onMove, onDelete, etc.)

### Refs Approach (Imperative)

```typescript
// Parent triggers actions
function Parent() {
  const menuRef = useRef<ItemActionsMenuRef>(null);

  const handleItemLongPress = (item: Item) => {
    menuRef.current?.showActions(item);
  };

  return (
    <>
      <ItemList onItemLongPress={handleItemLongPress} />
      <ItemActionsMenu
        ref={menuRef}
        onEdit={(item) => {/* ... */}}
        onMove={(item) => {/* ... */}}
      />
    </>
  );
}

// Child manages its own state
export const ItemActionsMenu = forwardRef<ItemActionsMenuRef, Props>(
  function ItemActionsMenu({ onEdit, onMove }, ref) {
    const [visible, setVisible] = useState(false);
    const [selectedItem, setSelectedItem] = useState<Item | null>(null);

    useImperativeHandle(ref, () => ({
      showActions: (item) => {
        setSelectedItem(item);
        setVisible(true);
      }
    }));

    const handleAction = (action: 'edit' | 'move' | 'delete') => {
      setVisible(false);
      if (action === 'edit') onEdit(selectedItem!);
      if (action === 'move') onMove(selectedItem!);
      if (action === 'delete') handleDelete(selectedItem!);
      setSelectedItem(null);
    };

    return (
      <Modal visible={visible} onRequestClose={() => setVisible(false)}>
        {/* Menu items */}
      </Modal>
    );
  }
);
```

**Props count:** 2-3 props (ref, onEdit, onMove)

## Trade-offs

### Refs (Imperative) - Our Chosen Approach

#### ✅ Pros

1. **Better Encapsulation**
   - Child owns its state completely
   - Internal implementation can change without affecting parent
   - Clear public API via ref interface

2. **Cleaner Parent Code**
   - Less state management in parent
   - Fewer props to pass
   - More readable component tree

3. **Easier to Refactor**
   - Component is more self-contained
   - Less coupling between parent and child
   - Can move component without restructuring parent

4. **Single Action**
   - One method call instead of multiple state setters
   - More atomic operations
   - Clearer intent

5. **Better for Event-Driven UIs**
   - Natural fit for user interactions
   - Aligns with how events work (imperative triggers)

#### ❌ Cons

1. **Less "React-like"**
   - Breaks from declarative paradigm
   - Can be confusing for developers expecting standard React patterns

2. **Harder to Debug**
   - State not visible in React DevTools as easily
   - Can't see child state from parent component tree

3. **Requires Understanding**
   - Developers need to understand refs and imperative handles
   - More complex than basic props

4. **Testing Complexity**
   - Need to test imperative methods separately
   - Can't just pass different props in tests

### Props (Declarative) - Traditional React

#### ✅ Pros

1. **More "React-like"**
   - Follows standard declarative patterns
   - Predictable data flow
   - Easier for React developers to understand

2. **Better Visibility**
   - All state visible in parent
   - Easy to see in React DevTools
   - Clear component tree in debugging

3. **Easier Testing**
   - Just pass different props
   - No need to mock refs
   - Standard React testing patterns

4. **Familiar Pattern**
   - Most React developers know this well
   - Abundant examples and documentation

#### ❌ Cons

1. **Parent Cluttered**
   - Parent manages child's internal state
   - More state variables in parent
   - Violates single responsibility principle

2. **More Props**
   - Many props to pass
   - Prop drilling issues
   - Harder to refactor

3. **Tight Coupling**
   - Parent knows too much about child
   - Hard to change child implementation
   - Violates encapsulation

4. **Violates Cohesion**
   - State far from where it's used
   - Child doesn't own its own behavior

## Real Examples from Our Codebase

### Example 1: FullScreenImageHandler

**Location:** `apps/mobile/src/pages/spaces-items-list/components/FullScreenImageHandler.tsx`

```typescript
export interface FullScreenImageHandlerRef {
  showImage: (imageUrl: string) => void;
}

export const FullScreenImageHandler = forwardRef<FullScreenImageHandlerRef>(
  function FullScreenImageHandler(_, ref) {
    const [fullScreenImageUrl, setFullScreenImageUrl] = useState<string | null>(null);

    useImperativeHandle(ref, () => ({
      showImage: (imageUrl: string) => {
        setFullScreenImageUrl(imageUrl);
      },
    }));

    return (
      <FullScreenImageModal
        visible={fullScreenImageUrl !== null}
        imageUrl={fullScreenImageUrl}
        onClose={() => setFullScreenImageUrl(null)}
      />
    );
  }
);
```

**Why refs?** The modal is triggered by image press events. Parent doesn't need to manage which image is showing—it just triggers "show this image."

### Example 2: NavigationSection

**Location:** `apps/mobile/src/pages/spaces-items-list/components/NavigationSection.tsx`

```typescript
export interface NavigationSectionRef {
  navigateToSpace: (space: StoredSpace) => void;
  navigateBack: () => void;
}

export const NavigationSection = forwardRef<NavigationSectionRef, Props>(
  function NavigationSection({ onNavigate, showSearch }, ref) {
    const [breadcrumbs, setBreadcrumbs] = useState<Breadcrumb[]>([]);
    const [searchQuery, setSearchQuery] = useState('');

    useImperativeHandle(ref, () => ({
      navigateToSpace: (space) => {
        const newBreadcrumbs = [...breadcrumbs, { id: space.id, name: space.name }];
        setBreadcrumbs(newBreadcrumbs);
        onNavigate(space.id, false, '');
      },
      navigateBack: () => {
        const newBreadcrumbs = breadcrumbs.slice(0, -1);
        setBreadcrumbs(newBreadcrumbs);
        const newSpaceId = newBreadcrumbs[newBreadcrumbs.length - 1]?.id || null;
        onNavigate(newSpaceId, false, '');
      }
    }));

    // Component manages its own breadcrumb state
    return (/* ... */);
  }
);
```

**Why refs?** Navigation is triggered by events (space clicks). The component owns the breadcrumb trail, and parent just triggers navigation actions.

### Example 3: ItemActionsMenu

**Location:** `apps/mobile/src/widgets/item-actions-menu/ItemActionsMenu.tsx`

```typescript
export interface ItemActionsMenuRef {
  showActions: (item: StoredItem) => void;
}

export const ItemActionsMenu = forwardRef<ItemActionsMenuRef, Props>(
  function ItemActionsMenu({ onEdit, onMove }, ref) {
    const [modalVisible, setModalVisible] = useState(false);
    const [selectedItem, setSelectedItem] = useState<StoredItem | null>(null);

    useImperativeHandle(ref, () => ({
      showActions: (item: StoredItem) => {
        setSelectedItem(item);
        setModalVisible(true);
      },
    }));

    const handleAction = (action: 'edit' | 'move' | 'retire' | 'delete') => {
      if (!selectedItem) return;
      setModalVisible(false);

      if (action === 'edit') {
        onEdit(selectedItem);
      } else if (action === 'move') {
        onMove(selectedItem);
      } else if (action === 'retire') {
        itemsStoreHelpers.toggleRetired(selectedItem.id);
      } else if (action === 'delete') {
        handleDelete(selectedItem);
      }

      setSelectedItem(null);
    };

    return (/* Modal UI */);
  }
);
```

**Why refs?** Long-press on item → show actions. Event-driven, modal-based interaction. Parent doesn't need to track modal state.

### Example 4: SpaceFormModals

**Location:** `apps/mobile/src/pages/spaces-items-list/components/SpaceFormModals.tsx`

```typescript
export interface SpaceFormModalsRef {
  openCreateModal: () => void;
  openEditModal: (space: StoredSpace) => void;
}

export const SpaceFormModals = forwardRef<SpaceFormModalsRef, Props>(
  function SpaceFormModals({ currentSpaceId }, ref) {
    const spaceForm = useSpaceForm({ currentSpaceId });

    useImperativeHandle(ref, () => ({
      openCreateModal: spaceForm.openCreateModal,
      openEditModal: spaceForm.openEditModal,
    }));

    return (/* Form modals */);
  }
);
```

**Why refs?** Button clicks → open form. Parent triggers form opening but doesn't manage form state.

## Decision Framework

Use this table to decide between Props and Refs:

| Scenario | Use Props ✅ | Use Refs ✅ | Reasoning |
|----------|-------------|------------|-----------|
| Parent needs to react to child state changes | ✅ | ❌ | Props allow parent to see and react to state |
| Triggering imperative actions (open, close, focus) | ❌ | ✅ | Natural fit for imperative operations |
| Simple data passing (user info, config) | ✅ | ❌ | Standard data flow, no need for complexity |
| Modal/Dialog triggered by events | ❌ | ✅ | Event-driven, parent doesn't need state |
| Form submission/validation | ❌ | ✅ | Imperative operation, form owns validation |
| Animation control | ❌ | ✅ | Imperative API for play/pause/reset |
| Focus management | ❌ | ✅ | DOM operation, inherently imperative |
| Parent owns the state logically | ✅ | ❌ | If parent logic depends on state, use props |
| Child is purely presentational | ✅ | ❌ | No internal state to manage |
| Complex state machine in child | ❌ | ✅ | Child manages machine, parent triggers transitions |
| Third-party library integration | ❌ | ✅ | Libraries often require imperative calls |
| Navigation/routing control | ❌ | ✅ | Navigation is imperative by nature |

### Quick Decision Tree

```
Does the parent need to KNOW the child's state?
├─ Yes → Use Props
└─ No
   └─ Is this an imperative operation (open/close/focus/submit)?
      ├─ Yes → Use Refs
      └─ No → Use Props (default to simplicity)
```

## Summary

### Key Takeaways

1. **Refs are for imperative operations** - When you need to trigger actions, not manage state from parent
2. **Props are for declarative state** - When parent needs to know and react to child state
3. **Modals are perfect for refs** - Event-driven, parent doesn't need to track visibility
4. **Encapsulation matters** - Refs allow child to own its behavior completely
5. **Don't over-engineer** - Use props for simple cases, refs only when beneficial

### When We Use Refs in This Codebase

We use the Imperative Handle Pattern for:
- **Modals** triggered by user actions (ItemActionsMenu, SpaceActionsMenu)
- **Navigation** triggered by events (NavigationSection)
- **Image viewing** triggered by clicks (FullScreenImageHandler)
- **Forms** triggered by button clicks (SpaceFormModals)

All these share common traits:
- Event-driven
- Child owns the state
- Parent just triggers actions
- Better encapsulation with refs

### The Bottom Line

**Use refs when:**
- Child should own its state
- Parent just triggers actions
- Operation is naturally imperative
- Event-driven interactions

**Use props when:**
- Parent needs to know state
- Standard data flow
- Simple show/hide
- Purely presentational child

The Imperative Handle Pattern is a powerful tool in React, but like all patterns, it should be used judiciously. When used correctly for event-driven, imperative operations, it creates cleaner, more maintainable code with better separation of concerns.

## References

- [React: forwardRef API](https://react.dev/reference/react/forwardRef)
- [React: useImperativeHandle Hook](https://react.dev/reference/react/useImperativeHandle)
- [React Docs: Manipulating the DOM with Refs](https://react.dev/learn/manipulating-the-dom-with-refs)
- [Component Cohesion vs Reusability](./component-cohesion-vs-reusability.md) - Related architectural patterns in this codebase

---

**Author:** Development Team
**Last Updated:** 2025-01-08
**Version:** 1.0
