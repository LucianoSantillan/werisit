'use client';
import { ReactNode, useEffect, useState } from 'react';

interface Props {
  children: ReactNode;
}

export const MockAwareApp = ({ children }: Props) => {
  const isMockMode = process.env.NEXT_PUBLIC_USE_MOCKS === 'true';
  const [ready, setReady] = useState(!isMockMode); // En producción: listo inmediatamente

  useEffect(() => {
    if (!isMockMode) return;

    const enableMocks = async () => {
      const { initMocks } = await import('@/mocks');
      await initMocks();
      setReady(true);
    };

    enableMocks();
  }, [isMockMode]);

  if (!ready) {
    return null; // ❗ Nada de UI, evita contaminar producción o SEO
  }

  return <>{children}</>;
};
