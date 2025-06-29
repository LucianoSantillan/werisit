// components/ToastContainerClient.tsx
'use client';

import dynamic from 'next/dynamic';

const ToastContainer = dynamic(
  () => import('react-toastify').then(mod => mod.ToastContainer),
  { ssr: false }
);

export default ToastContainer;
