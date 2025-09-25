'use client';
import { ModalRenderer } from '@fordevreason/ui';
import { useModalStore } from '@fordevreason/ui/components/overlay/ModalRenderer/modalStore';
import { ThemeProvider, CssBaseline } from '@mui/material';
import { GoogleOAuthProvider } from '@react-oauth/google';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { useEffect } from 'react';
import { ToastContainer } from 'react-toastify';

import { PageLayout } from '@/widgets/page-layout';

import { ReactQueryClientProvider } from '@/shared/contexts/ReactQueryClientProvider';
import { ReplicacheProvider } from '@/shared/contexts/ReplicacheProvider';
import { SidebarProvider } from '@/shared/contexts/sidebarContext';

import theme from '../../../theme';

import CreateItem from './items/list/(components)/CreateItem/CreateItem';
import DeleteConfirmModal from './items/list/(components)/DeleteConfirmModal';

import '@fontsource/roboto/300.css';
import '@fontsource/roboto/400.css';
import '@fontsource/roboto/500.css';
import '@fontsource/roboto/700.css';
import '../i18n';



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
      </body>
    </html>
  )
}
