export async function initMocks() {
  if (typeof window === 'undefined') return;

  console.log('[MSW] Inicializando...');

  const { worker } = await import('./browser');
  await worker.start({
    onUnhandledRequest: 'warn',
  });

  console.log('[MSW] Listo');
}
