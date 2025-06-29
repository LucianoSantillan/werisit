import '@testing-library/jest-dom';
// import { useMediaQuery } from '@mui/material';
// import i18n from 'i18next';
// import { initReactI18next } from 'react-i18next';

// import homeES from '@/apps/web/public//locales/es/common.json';
// import homeEN from '@/apps/web/public//locales/en/common.json';

// // Mock useMediaQuery to return true for mobile view
// jest.mock('@mui/material', () => {
//   const originalModule = jest.requireActual('@mui/material');
//   return {
//     ...originalModule,
//     useMediaQuery: jest.fn().mockImplementation(() => true),
//   };
// });

// Initialize i18n for tests
// i18n.use(initReactI18next).init({
//   lng: 'es',
//   resources: {
//     en: {
//       home: homeEN,
//     },
//     es: {
//       home: homeES,
//     },
//   },
//   fallbackLng: 'es',
//   debug: false,
// });

// jest.mock('react-i18next', () => ({
//   ...jest.requireActual('react-i18next'),
//   useTranslation: () => ({
//     t: (key) => i18n.t(key),
//   }),
// }));