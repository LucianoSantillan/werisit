'use client';
import { ThemeProvider, CssBaseline } from '@mui/material';
import { GoogleOAuthProvider } from '@react-oauth/google';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
// import { Button } from '@tu-org/ui';
import { useEffect } from 'react';

import { ReactQueryClientProvider } from '@/contexts/ReactQueryClientProvider';
import { SidebarProvider } from '@/contexts/sidebarContext';
import { ToastContainer } from 'react-toastify';
import { useModalStore } from '@fordevreason/ui/components/overlay/ModalRenderer/modalStore';


import theme from '../../../theme';


import '@fontsource/roboto/300.css';
import '@fontsource/roboto/400.css';
import '@fontsource/roboto/500.css';
import '@fontsource/roboto/700.css';
import '../i18n';
import CreateItem from './items/list/(components)/CreateItem/CreateItem';

import DeleteConfirmModal from './items/list/(components)/DeleteConfirmModal';
import { ModalRenderer } from '@fordevreason/ui';
import { MockAwareApp } from '../components/MockAwareApp';
import PageLayout from '../components/PageLayout/PageLayout';
import { validateEnv } from '@/config/env/validateEnv';
import { ReplicacheProvider } from '@/contexts/ReplicacheProvider';


export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {


  const register = useModalStore((s) => s.register);

  useEffect(() => {
    register('createItem', CreateItem);
    register('confirmDelete', DeleteConfirmModal); // Register custom delete confirm modal
  }, [register]);

  return (
    <html lang="en">
      <body>
        <MockAwareApp>
          <ReactQueryClientProvider>
            <ReactQueryDevtools initialIsOpen />
            <ReplicacheProvider>
              <SidebarProvider>
                <GoogleOAuthProvider clientId='162074274870-37mjcqn4a59o9pn7olg2jc68s0djc2gv.apps.googleusercontent.com'>
                  <ThemeProvider theme={theme}>
                    <CssBaseline />
                    <ModalRenderer />
                    <PageLayout>
                      {children}
                    </PageLayout>
                    <ToastContainer />
                  </ThemeProvider>
                </GoogleOAuthProvider>
              </SidebarProvider>
            </ReplicacheProvider>
          </ReactQueryClientProvider>
        </MockAwareApp>
      </body>
    </html>
  )
}
