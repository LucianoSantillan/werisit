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
import { ModalRenderer } from '@/apps/web/components/ModalRenderer/ModalRenderer';
import ToastContainer from '@/apps/web/components/ToastContainerClient/ToastContainerClient';
import { ReactQueryClientProvider } from '@/apps/web/contexts/ReactQueryClientProvider';
import { SidebarProvider } from '@/apps/web/contexts/sidebarContext';
import { ToastProvider } from '@/apps/web/contexts/toastProvider';
import { useModalStore } from 'stores/modalStore';

import theme from '../../../theme';




function MyApp({ Component, pageProps }: AppProps) {

  
  if (process.env.NEXT_PUBLIC_USE_MOCKS === 'true') {
    import('../mocks').then(({ initMocks }) => initMocks())
  }
  
  const register = useModalStore((s) => s.register);
  useEffect(() => {
    register('createItem', CreateItem);
  }, []);

  const router = useRouter();

  return (
    <ReactQueryClientProvider>
      <ReactQueryDevtools initialIsOpen />
      <ToastProvider>
        <SidebarProvider>
          <GoogleOAuthProvider clientId='162074274870-37mjcqn4a59o9pn7olg2jc68s0djc2gv.apps.googleusercontent.com'>
            <ThemeProvider theme={theme}>
              <CssBaseline />
              <ModalRenderer />
             <Component {...pageProps} />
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
