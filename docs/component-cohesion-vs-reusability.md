# Component Design: Cohesion vs Premature Reusability

**A Software Architecture Guide**

---

## The Reusability Trap

Many developers fall into the trap of making components "reusable" before they need to be. This leads to over-engineered code that's harder to maintain, not easier.

### The Problem

When we try to make a component reusable before we have actual reuse cases, we create:

1. **Props Explosion** - Dozens of configuration props "just in case"
2. **Unclear Contracts** - Hard to know what's required vs optional
3. **False Flexibility** - Creating flexibility we'll never use
4. **Coupling Through Props** - Changes ripple across files((I do not understand))
5. **Mental Overhead** - Complex APIs instead of simple behavior

---

((DELETE:
## Core Principle

> **"Don't make it reusable until you need it twice. Make it cohesive from day one."**

---))

## What is Cohesion?

**Cohesion** = Keeping related data and logic together in one place.

**High Cohesion** means:
- State that changes together lives together
- Logic that operates on data is near that data
- Clear single responsibility

**Example:**
```tsx
// ❌ Low Cohesion - State scattered across parent
const [searchQuery, setSearchQuery] = useState('');
const [filterType, setFilterType] = useState('all');
const [orderType, setOrderType] = useState('none');
const [isSearching, setIsSearching] = useState(false);
// Parent must coordinate all these related states

// ✅ High Cohesion - State encapsulated in component
<NavigationSection
  spaces={spaces}
  onNavigate={(spaceId, filteredData) => {...}}
/>
// Component internally manages all navigation state
```

---

## The Two Approaches

### ❌ Over-Reusable Component (Premature Optimization)

**Characteristics:**
- Many configuration props
- Parent controls most state
- Generic, flexible interface
- Complex to use

**Example:**
```tsx
<NavigationSection
  searchQuery={searchQuery}
  onSearchChange={setSearchQuery}
  filterType={filterType}
  onFilterChange={setFilterType}
  orderType={orderType}
  onOrderChange={setOrderType}
  enableBreadcrumbs={true}
  enableSearch={showSearch}
  searchPlaceholder="Search..."
  filterOptions={['all', 'retired', 'expired']}
  spaces={spaces}
  onNavigateToSpace={navigateToSpace}
  showEmptyState={true}
  // ... 15+ props
/>
```

**Problems:**
- ⚠️ Parent must manage 6+ pieces of state
- ⚠️ Developer must understand 15+ props
- ⚠️ Adding new filter requires changes in 4+ places((WHAT 4 PLACES))
- ⚠️ Hard to know which props are actually needed

---

### ✅ Encapsulated Component (High Cohesion)

**Characteristics:**
- Minimal props (only essential data)
- Component owns its state
- Clear, specific purpose
- Simple to use

**Example:**
```tsx
<NavigationSection
  spaces={spaces}
  onNavigate={(spaceId, filteredData) => {
    // Parent only cares about the final result
  }}
/>
```

**Component Implementation:**
```tsx
function NavigationSection({ spaces, onNavigate }) {
  // All state lives HERE - where it's used
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [orderType, setOrderType] = useState('none');

  // All logic lives HERE - near the data
  const filteredData = useMemo(() => {
    // Complex filtering logic
  }, [searchQuery, filterType, orderType, spaces]);

  // Expose only the result to parent
  useEffect(() => {
    onNavigate(currentSpaceId, filteredData);
  }, [filteredData]);

  return (
    <>
      <Breadcrumbs />
      <SearchBar />
      <FilterBar />
    </>
  );
}
```

**Benefits:**
- ✅ Parent has 2 props instead of 15
- ✅ All navigation logic in one place
- ✅ Easy to add new features (change one component)((Why it would be difficult?))
- ✅ Clear responsibility: "handles navigation"

---

## Comparing Impact: Adding a New Feature

**Scenario:** Add a "favorites" filter option

### Over-Reusable Approach

**Files Changed: 5**

```tsx
// 1. shared/types.ts
export type FilterType = 'all' | 'retired' | 'expired' | 'favorites'; // ✏️ Modified

// 2. Parent component
const [filterType, setFilterType] = useState<FilterType>('all'); // ✏️ Modified type

// 3. Parent component (filter logic)
const applyFilter = (data) => {
  if (filterType === 'favorites') { // ✏️ Added
    return data.filter(item => item.isFavorite);
  }
  // ... existing logic
};

// 4. Props interface
interface NavigationSectionProps {
  filterOptions: FilterType[]; // ✏️ Modified
  // ...
}

// 5. Component implementation
function NavigationSection({ filterOptions, onFilterChange }) {
  return (
    <>
      {filterOptions.map(option => ( // ✏️ Modified
        <Button onClick={() => onFilterChange(option)}>
          {option}
        </Button>
      ))}
    </>
  );
}
```

**Risk:** Breaking other components that use `FilterType`

---

### Encapsulated Approach

**Files Changed: 1**

```tsx
// NavigationSection.tsx (ONLY file changed)
function NavigationSection({ spaces, onNavigate }) {
  const [filterType, setFilterType] = useState<FilterType>('all');

  const filteredData = useMemo(() => {
    if (filterType === 'favorites') { // ✏️ Added
      return data.filter(item => item.isFavorite);
    }
    // ... existing logic
  }, [filterType, spaces]);

  return (
    <FilterBar>
      <FilterButton onClick={() => setFilterType('all')}>All</FilterButton>
      <FilterButton onClick={() => setFilterType('retired')}>Retired</FilterButton>
      <FilterButton onClick={() => setFilterType('expired')}>Expired</FilterButton>
      <FilterButton onClick={() => setFilterType('favorites')}>Favorites</FilterButton> {/* ✏️ Added */}
    </FilterBar>
  );
}
```

**Isolated change. No ripple effects.**

---

## Mental Overhead Comparison

### Over-Reusable Component

**Developer Questions:**
- What does each prop do?
- Which props are required?
- What happens if I don't provide X?
- What values are valid for Y?
- How do these props interact?
- Am I using this correctly?

**Time to understand:** 15-20 minutes((delete this time estimation))

---

### Encapsulated Component

**Developer Questions:**
- What does it do? (handles navigation)
- What does it need? (spaces data)
- What do I get back? (spaceId and filtered results)

**Time to understand:** 2-3 minutes((delete this time estimation))

---

## When to Make Components Reusable?

### ✅ Make Reusable When:

1. **Actually used in 2+ places RIGHT NOW**
   - Not "might be used someday"
   - Real, current usage

2. **Part of a design system**
   - Button, Modal, Card, Input
   - Generic UI widgets

3. **Very simple, stable contract**
   - Won't change frequently
   - Clear, minimal props

### ❌ Don't Make Reusable When:

1. **Single use case**
   - Only used in one page/feature
   - Page-specific components

2. **Complex, evolving requirements**
   - Feature still being developed
   - Requirements unclear((requirements unclear?))

3. **Tight coupling to specific feature**
   - Knows too much about business logic
   - Not actually generic

---

## Best Practices for Page Components

### 1. Maximum Encapsulation
```tsx
// Component owns ALL its state
function MoveModalsSection({ spaces, items }) {
  const [moveItemModalVisible, setMoveItemModalVisible] = useState(false);
  const [itemToMove, setItemToMove] = useState(null);
  const [moveSpaceModalVisible, setMoveSpaceModalVisible] = useState(false);
  const [spaceToMove, setSpaceToMove] = useState(null);

  // All move logic here
  const openMoveItem = (item) => {
    setItemToMove(item);
    setMoveItemModalVisible(true);
  };

  // Expose only the interface
  useImperativeHandle(ref, () => ({
    openMoveItem,
    openMoveSpace,
  }));

  return (
    <>
      <MoveItemModal ... />
      <MoveSpaceModal ... />
    </>
  );
}
```

### 2. Expose Minimal Interface
```tsx
// ✅ Good - Parent only knows about results
<NavigationSection
  spaces={spaces}
  onNavigate={(spaceId, filteredData) => {...}}
/>

// ❌ Bad - Parent knows about internals
<NavigationSection
  spaces={spaces}
  searchQuery={searchQuery}
  onSearchChange={setSearchQuery}
  filterType={filterType}
  onFilterChange={setFilterType}
/>
```

### 3. Use Callbacks, Not State Setters((Why not setters?))
```tsx
// ✅ Good - Action-oriented
<AddButton
  onAddItem={() => itemForm.openCreateModal()}
  onAddSpace={() => spaceForm.openCreateModal()}
/>

// ❌ Bad - State-oriented
<AddButton
  showMenu={showActionMenu}
  onMenuChange={setShowActionMenu}
  onItemClick={() => {...}}
  onSpaceClick={() => {...}}
/>
```

---

## Real-World Benefits

### Before (Over-Reusable)
```tsx
const SpacesItemsListPage = () => {
  // 15+ pieces of state managed in parent
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [orderType, setOrderType] = useState('none');
  const [showActionMenu, setShowActionMenu] = useState(false);
  const [fullScreenImageUrl, setFullScreenImageUrl] = useState(null);
  const [moveItemModalVisible, setMoveItemModalVisible] = useState(false);
  const [itemToMove, setItemToMove] = useState(null);
  const [moveSpaceModalVisible, setMoveSpaceModalVisible] = useState(false);
  const [spaceToMove, setSpaceToMove] = useState(null);
  // ... 6 more states

  // 200+ lines of coordinating logic

  return (
    <SafeAreaView>
      {/* 300+ lines of JSX */}
    </SafeAreaView>
  );
};
```

**Problems:**
- 500+ lines in one file
- Hard to find what you need
- State management nightmare
- Testing is difficult

---

### After (Encapsulated)
```tsx
const SpacesItemsListPage = () => {
  // Only global data
  const items = itemsStore$.items.get();
  const spaces = spacesStore$.spaces.get();

  // Domain hooks
  const itemForm = useItemForm({ currentSpaceId });
  const spaceForm = useSpaceForm({ currentSpaceId });
  const itemActions = useItemActions({ ... });
  const spaceActions = useSpaceActions({ ... });

  return (
    <SafeAreaView>
      <NavigationSection
        spaces={spaces}
        onNavigate={(spaceId, filteredData) => {...}}
      />

      <ItemsListSection
        data={filteredData}
        itemActions={itemActions}
        spaceActions={spaceActions}
      />

      <AddButton
        onAddItem={() => itemForm.openCreateModal()}
        onAddSpace={() => spaceForm.openCreateModal()}
      />

      <ItemFormModals itemForm={itemForm} />
      <SpaceFormModals spaceForm={spaceForm} />
      <MoveModalsSection ref={moveModalsRef} />
    </SafeAreaView>
  );
};
```

**Benefits:**
- ✅ 100 lines instead of 500
- ✅ Clear structure and responsibilities
- ✅ Easy to locate functionality
- ✅ Components testable in isolation
- ✅ Changes stay isolated

---

## Key Takeaways

### 1. Cohesion > Reusability
For page-specific components, high cohesion is more valuable than premature reusability.

### 2. YAGNI (You Aren't Gonna Need It)((where did you get this concepts?))
Don't add flexibility until you need it. The second time you use something, THEN make it reusable.

### 3. Encapsulation Reduces Complexity
When state lives near where it's used, code is easier to understand and maintain.

### 4. Props Create Coupling
Every prop is a connection point that can break((why?)). Minimize props for page components.

### 5. Extract When It Hurts
If a component is hard to work with, extract focused sub-components. Don't wait for "reuse."

---

## Decision Framework

**When designing a component, ask:**

### Question 1: Is it used in multiple places RIGHT NOW?
- **No** → Make it encapsulated (high cohesion)
- **Yes** → Continue to Question 2

### Question 2: Is it truly generic or feature-specific?
- **Generic** (Button, Modal, Card) → Make it reusable
- **Feature-specific** → Keep it encapsulated, even if used twice((an example please))

### Question 3: Would changing it affect other features?
- **Yes** → Too much coupling, keep separate implementations((i did not understand))
- **No** → Safe to share, make it reusable

---

## Conclusion

**The software architecture principle:**

> "Optimize for change, not reuse. Encapsulation enables change. Premature reusability prevents it."

For page-specific components:
- **High Cohesion** = Easy to change
- **Low Coupling** = Safe to change((why?))
- **Simple Interface** = Easy to understand

This leads to maintainable, evolvable code that serves the business better than prematurely "reusable" components.

---

## References & Further Reading

- **SOLID Principles** - Single Responsibility, especially((why is it related to this topic?))
- **Domain-Driven Design** - Bounded Contexts concept((why this topic is related?))
- **Rule of Three** - Extract when used three times, not before((tell me more about this rule))

---

*Document created for internal software architecture discussion*
*Author: Development Team*
*Date: 2025-11-01*
