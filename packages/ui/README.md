# 📁 components/ – Guía de organización

Esta carpeta contiene todos los componentes visuales de la librería `@org/ui`.  
Están organizados semánticamente por **propósito funcional**, no por complejidad (como en Atomic Design).

---

## 📦 Estructura de carpetas

| Carpeta        | Qué contiene                                                                 |
|----------------|-------------------------------------------------------------------------------|
| `ui/`          | Elementos UI atómicos reutilizables (ej: `Button`, `Input`, `Text`)          |
| `forms/`       | Formularios o inputs compuestos con lógica (ej: `LoginForm`, `SearchForm`)   |
| `layout/`      | Estructura general de páginas o contenedores (ej: `Header`, `Grid`, `Section`)|
| `feedback/`    | Componentes que responden al usuario (ej: `Toast`, `Alert`, `Spinner`)        |
| `navigation/`  | Controles de navegación (ej: `Tabs`, `Breadcrumbs`, `Pagination`)             |
| `data-display/`| Representaciones visuales de datos (ej: `Card`, `Table`, `List`, `Badge`)     |
| `overlay/`     | Elementos que se muestran sobre la UI (ej: `Modal`, `Drawer`, `Popover`)      |
| `media/`       | Elementos gráficos o de contenido visual (ej: `Image`, `Avatar`, `Video`)     |
| `charts/`      | Gráficos de datos (ej: `BarChart`, `PieChart`, `DonutChart`)                  |
| `indicators/`  | Indicadores de estado o progreso (ej: `ProgressBar`, `Stepper`, `StatusDot`)  |
| `icons/`       | Iconos SVG propios (ej: `CheckIcon.tsx`, `AlertIcon.tsx`)                     |
| `hooks/`       | Hooks de UI asociados a componentes visuales (ej: `useModal`, `useFormState`) |

---

## 🧠 Criterios generales

- Cada componente vive en su propia carpeta (por ejemplo: `Button/`, `LoginForm/`, etc.)
- Debe tener al menos estos archivos:
  - `MyComponent.tsx`
  - `MyComponent.stories.tsx`
  - `MyComponent.test.tsx` (si aplica)
  - `index.ts` (opcional para importar limpio)
- Si un componente depende de hooks o utilidades internas, incluirlos en una subcarpeta `utils/` o `hooks/`.

---

## 📌 Notas adicionales

- No usar `atoms/`, `molecules/`, `organisms/` a menos que todo el equipo siga Atomic Design.
- Si un componente tiene lógica de negocio, debería estar en la app (`apps/web`) y **no** en esta librería.
- Evitá duplicar componentes. Extraé lo común a `ui/` o `data-display/` si se repite.
- Los íconos deben ir siempre en `icons/`, no en `ui/`.
- Storybook debe reflejar esta misma estructura con `title: 'forms/LoginForm'`, etc.

---

> Esta organización apunta a mejorar la mantenibilidad, onboarding de nuevos devs, y reutilización profesional de la UI.