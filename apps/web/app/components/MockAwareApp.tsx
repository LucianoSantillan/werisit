'use client';
import { ReactNode, useEffect, useState } from 'react';

interface Props {
  children: ReactNode;
}
/**
This component is used to conditionally enable mock data in development mode.
It initializes the mock data only if the environment variable NEXT_PUBLIC_USE_MOCKS is set to 'true'.
It prevents any UI from rendering while the mocks are being initialized, ensuring that production environments remain unaffected.
This is useful for testing and development purposes without affecting the production build or SEO.
*/
export const MockAwareApp = ({ children }: Props) => {
  const isMockMode = process.env.NEXT_PUBLIC_USE_MOCKS === 'true';
  const [ready, setReady] = useState(!isMockMode); // En producción: listo inmediatamente

  useEffect(() => {
    if (!isMockMode) return;

    const enableMocks = async () => {
      const { initMocks } = await import('@/infrastructure/http/browser/mocks');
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
