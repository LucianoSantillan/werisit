'use client';
import AllInboxIcon from '@mui/icons-material/AllInbox';
import LogoutIcon from '@mui/icons-material/Logout';
import MenuIcon from '@mui/icons-material/Menu';
import { Drawer, ListItem, ListItemButton, ListItemIcon, useMediaQuery, Box } from '@mui/material';
import { AlertColor } from '@mui/material/Alert';
import { useRouter } from 'next/navigation';
import React, { ReactNode, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useMutation } from '@tanstack/react-query';

import pageLayoutStyles from '@/apps/web/components/PageLayout/PageLayout.module.css';
import { useSidebar } from '@/(contexts)/sidebarContext';
import { routes } from '../../hooks/navigation/routes';

interface PageLayoutProps {
  children: ReactNode;
  toastOpen?: boolean;
  handleToastClose?: () => void;
  toastSeverity?: AlertColor;
  toastMessage?: string;
}

const PageLayout: React.FC<PageLayoutProps> = ({
  children,
}) => {
  const { t } = useTranslation();
  const isMobile = useMediaQuery("(max-width: 768px)");
  const router = useRouter();

  const { isOpen, toggleSidebar, setIsOpen } = useSidebar();

  const onMenuClick = () => {
    toggleSidebar();
  };

  const onHomeClick = () => {
    router.push(`${routes.HOME}`);
    setIsOpen(false);
  };

  const listItems = [
    {
      text: t('things'),
      Icon: <ListItemIcon sx={{ color: "text.secondary" }} className={pageLayoutStyles.drawerListItemIcon}>
        <AllInboxIcon />
      </ListItemIcon>,
      onClick: onHomeClick,
      label: t('things'),
    },
  ]

  return (
    <div data-testid="PageLayout" className={pageLayoutStyles.main}>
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

          </Box>
          {children}
        </>
      )}
    </div>
  );
};

export default PageLayout;