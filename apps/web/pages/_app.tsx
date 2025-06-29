// eslint-disable @typescript-eslint/no-unused-vars

import { useState, useEffect } from 'react';
import '@/apps/web/styles/globals.css';

import '@fontsource/roboto/300.css';
import '@fontsource/roboto/400.css';
import '@fontsource/roboto/500.css';
import '@fontsource/roboto/700.css';
import { ThemeProvider, CssBaseline } from '@mui/material';

import '../i18n';
import { GoogleOAuthProvider } from '@react-oauth/google';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { GetServerSideProps } from 'next';
import type { AppProps } from 'next/app';
import { useRouter } from 'next/router';
import { appWithTranslation } from 'next-i18next';
import { serverSideTranslations } from 'next-i18next/serverSideTranslations';

import 'react-toastify/dist/ReactToastify.css';
import CreateItem from '@/apps/web/components/CreateItem/CreateItem';
import Loading from '@/apps/web/components/Loading/Loading';
import { ModalRenderer } from '@/apps/web/components/ModalRenderer/ModalRenderer';
import ToastContainer from '@/apps/web/components/ToastContainerClient/ToastContainerClient';
import { ReactQueryClientProvider } from '@/apps/web/contexts/ReactQueryClientProvider';
import { SidebarProvider } from '@/apps/web/contexts/sidebarContext';
import { ToastProvider } from '@/apps/web/contexts/toastProvider';
import { useModalStore } from 'stores/modalStore';

import theme from '../../../theme';




function MyApp({ Component, pageProps }: AppProps) {

  const register = useModalStore((s) => s.register);

  if (process.env.NEXT_PUBLIC_USE_MOCKS === 'true') {
  console.log('Using mocks');
  import('../mocks').then(({ initMocks }) => initMocks())
}

  useEffect(() => {





    register('createItem', CreateItem);
  }, []);

  const [loading, setLoading] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const handleStart = () => setLoading(true);
    const handleComplete = () => setLoading(false);

    router.events.on('routeChangeStart', handleStart);
    router.events.on('routeChangeComplete', handleComplete);
    router.events.on('routeChangeError', handleComplete);

    return () => {
      router.events.off('routeChangeStart', handleStart);
      router.events.off('routeChangeComplete', handleComplete);
      router.events.off('routeChangeError', handleComplete);
    };
  }, [router]);

  return (
    <ReactQueryClientProvider>
      <ReactQueryDevtools initialIsOpen />
      <ToastProvider>
        <SidebarProvider>
          <GoogleOAuthProvider clientId='162074274870-37mjcqn4a59o9pn7olg2jc68s0djc2gv.apps.googleusercontent.com'>
            <ThemeProvider theme={theme}>
              <CssBaseline />
              <ModalRenderer />
              {loading ? <Loading /> : <Component {...pageProps} />}
              <ToastContainer />
            </ThemeProvider>
          </GoogleOAuthProvider>
        </SidebarProvider>
      </ToastProvider>
    </ReactQueryClientProvider>
  );
}

export const getServerSideProps: GetServerSideProps = async ({ locale }) => {
  return {
    props: {
      ...(await serverSideTranslations(locale as string, ['common'])),
    },
  };
};

export default appWithTranslation(MyApp);
