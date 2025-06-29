'use client';
import AllInboxIcon from '@mui/icons-material/AllInbox';
import CameraAltIcon from '@mui/icons-material/CameraAlt'; 
import InventoryIcon from '@mui/icons-material/Inventory';
import LogoutIcon from '@mui/icons-material/Logout';
import MenuIcon from '@mui/icons-material/Menu';
import { Drawer, ListItem, ListItemButton, ListItemIcon, useMediaQuery, Box } from '@mui/material';
import { AlertColor } from '@mui/material/Alert';
import { useRouter } from 'next/navigation';
import React, { ReactNode, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import pageLayoutStyles from '@/apps/web/components//PageLayout/PageLayout.module.css';
import { useSidebar } from '@/apps/web/contexts/sidebarContext';
import { useQuery } from '@/apps/web/hooks/useQuery';
import { logoutApiHandler } from '@/apps/web/routeHandlers/auth';
import styles from '@/apps/web/styles/Home.module.css';

import { routes } from '../../../../routes';
import WebcamModal from '../WebcamModal/WebcamModal';

interface PageLayoutProps {
  children: ReactNode;
  toastOpen?: boolean;
  handleToastClose?: () => void;
  toastSeverity?: AlertColor;
  toastMessage?: string;
}

const PageLayout: React.FC<PageLayoutProps> = ({
  children,
  toastOpen,
  handleToastClose,
  toastSeverity,
  toastMessage,
}) => {
  const { t } = useTranslation();
  const isMobile = useMediaQuery("(max-width: 768px)");
  const router = useRouter();

  const { isOpen, toggleSidebar, setIsOpen } = useSidebar();

  const onMenuClick = () => {
    toggleSidebar();
  };

  const onSpacesClick = () => {
    router.push(`${routes.SPACES}`);
    setIsOpen(false);
  };

  const onHomeClick = () => {
    router.push(`${routes.HOME}`);
    setIsOpen(false);
  };

  const [showWebcamModal, setShowWebcamModal] = useState(false);
  const handleCameraClick = () => {
    setShowWebcamModal(true); 
  };

  const handleCloseWebcamModal = () => {
    setShowWebcamModal(false); 
  };

  const listItems = [
    {
      text: t('things'),
      Icon: <ListItemIcon sx={{ color: "text.secondary" }} className={styles.drawerListItemIcon}>
        <AllInboxIcon />
      </ListItemIcon>,
      onClick: onHomeClick,
      label: t('things'),
    },
    {
      text: t('spaces'),
      Icon: <ListItemIcon sx={{ color: "text.secondary" }} className={styles.drawerListItemIcon}>
        <InventoryIcon />
      </ListItemIcon>,
      onClick: onSpacesClick,
      label: t('spaces'),
    },
  ]

  const {
    recall: logoutCall,
  } = useQuery<void, void>(() => logoutApiHandler(), false)

  const handleLogout = async () => {
    try {
      await logoutCall();
      router.push(routes.LOGIN);
    }
    catch (error) {
      // HANDLE ERROR
    }
  }

  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);

  useEffect(() => {
    const handler = (e: any) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };

    window.addEventListener('beforeinstallprompt', handler);

    return () => {
      window.removeEventListener('beforeinstallprompt', handler);
    };
  }, []);

  return (
    <div data-testid="PageLayout" className={styles.main}>
      {isMobile && (
        <>
        <Drawer sx={{ ".MuiPaper-root": { minWidth: "250px", padding: "15px" } }} open={isOpen} onClose={() => setIsOpen(false)}>
            {listItems.map((item) => (
              <ListItem key={item.text} disablePadding className={pageLayoutStyles.drawerListItem}>
                <ListItemButton
                  style={{ padding: "0" }}
                  className={pageLayoutStyles.drawerListItemButton}
                  onClick={item.onClick}
                >
                  <ListItemIcon sx={{ ".MuiListItemIcon-root": { minWidth: 0, marginRight: "15px" } }} className={pageLayoutStyles.drawerListItemIcon}>
                    {item.Icon}
                  </ListItemIcon>
                  {item.label}
                </ListItemButton>
              </ListItem>
            ))}
            <ListItem onClick={handleLogout} disablePadding className={pageLayoutStyles.logoutIcon}>
              <ListItemButton style={{ padding: "0" }} className={pageLayoutStyles.drawerListItemButton}>
                <ListItemIcon sx={{ color: "text.secondary" }} className={pageLayoutStyles.drawerListItemIcon}>
                  <LogoutIcon className={styles.drawerListItemIcon} />
                </ListItemIcon>
                {t('logout')}
              </ListItemButton>
            </ListItem>
          </Drawer>
          <Box
            sx={{ backgroundColor: "primary.dark", color: "#fff" }}
            style={{
              display: 'flex',
              justifyContent: "space-between",
              padding: "10px",
              alignItems: "center"
            }}
          >
            <MenuIcon onClick={onMenuClick} sx={{ fontSize: 40, color: "#fff" }} />

            <CameraAltIcon
              onClick={handleCameraClick}
              sx={{ fontSize: 30, color: "#fff", cursor: "pointer" }}
            />
          </Box>
          {children}
        </>
      )}
      {showWebcamModal && (
        <WebcamModal onClose={handleCloseWebcamModal} />
      )}
    </div>
  );
};

export default PageLayout;