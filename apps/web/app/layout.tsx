'use client';
import { ThemeProvider, CssBaseline } from '@mui/material';
import { GoogleOAuthProvider } from '@react-oauth/google';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
// import { Button } from '@tu-org/ui';
import { useEffect } from 'react';

import { ReactQueryClientProvider } from '@/apps/web/contexts/ReactQueryClientProvider';
import { SidebarProvider } from '@/apps/web/contexts/sidebarContext';
import { ToastProvider } from '@/apps/web/contexts/toastProvider';
import { MockAwareApp } from '@/components/MockAwareApp';
import PageLayout from '@/components/PageLayout/PageLayout';
import { ModalRenderer } from 'components/ModalRenderer/ModalRenderer';
import ToastContainer from 'components/ToastContainerClient/ToastContainerClient';
import { useModalStore } from 'stores/modalStore';
import { useItemsViewModel } from './items/useItemsViewModel';

import theme from '../../../theme';


import '@/apps/web/styles/globals.css';
import '@fontsource/roboto/300.css';
import '@fontsource/roboto/400.css';
import '@fontsource/roboto/500.css';
import '@fontsource/roboto/700.css';
import '../i18n';
import CreateItem from '../components/CreateItem/CreateItem';
import ConfirmDialog from '@fordevreason/ui/components/overlay/ConfirmDialog/ConfirmDialog';
import DeleteConfirmModal from './items/components/DeleteConfirmModal';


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
            <ToastProvider>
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
            </ToastProvider>
          </ReactQueryClientProvider>
        </MockAwareApp>
      </body>
    </html>
  )
}
