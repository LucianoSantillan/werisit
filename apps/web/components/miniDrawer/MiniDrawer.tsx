import AllInboxIcon from '@mui/icons-material/AllInbox';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import LogoutIcon from '@mui/icons-material/Logout';
import SearchIcon from '@mui/icons-material/Search';
import { Button } from '@mui/material';
import Box from '@mui/material/Box';
import CssBaseline from '@mui/material/CssBaseline';
import Divider from '@mui/material/Divider';
import MuiDrawer from '@mui/material/Drawer';
import IconButton from '@mui/material/IconButton';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import { styled, Theme, CSSObject } from '@mui/material/styles';
import { AxiosResponse } from 'axios';
import { useRouter } from 'next/router';
import { serverSideTranslations } from 'next-i18next/serverSideTranslations';
import * as React from 'react';
import { useTranslation } from 'react-i18next';

import { useQuery } from '@/apps/web/hooks/useQuery';
import { logoutApiHandler } from '@/apps/web/routeHandlers/auth';
import { CreateSpaceParams, createSpace } from '@/apps/web/services/boxes.service';
import styles from '@/apps/web/styles/Drawer.module.css';
import { useSidebar } from '@/contexts/sidebarContext';
import { SpaceMenuProvider } from '@/contexts/spaceMenuContext';
import CreateSpace from 'components/CreateSpace/CreateSpace';
import NewServerModal from 'components/NewServerModal/NewServerModal';
import CustomizedTreeView from 'components/TreeView/TreeView';


import { routes } from '../../../..//routes';

import minidrawerStyles from './articles.module.css';





// import { useTranslation } from 'next-i18next';

const drawerWidth = 330;

const muiPaperCommonStyles: CSSObject = {
  overflowY: 'unset',
};

const openedMixin = (theme: Theme): CSSObject => ({
  ...muiPaperCommonStyles,
  width: drawerWidth,
  transition: theme.transitions.create('width', {
    easing: theme.transitions.easing.sharp,
    duration: theme.transitions.duration.enteringScreen,
  }),
});

const closedMixin = (theme: any): CSSObject => ({
  ...muiPaperCommonStyles,
  transition: theme.transitions.create('width', {
    easing: theme.transitions.easing.sharp,
    duration: theme.transitions.duration.leavingScreen,
  }),
  color: theme.palette.primary.contrastText,
  width: `calc(${theme.spacing(7)} + 15px)`,
  [theme.breakpoints.up('sm')]: {
    width: `calc(${theme.spacing(8)} + 15px)`,
  },
});

const Drawer = styled(MuiDrawer, { shouldForwardProp: (prop: string) => prop !== 'open' })(
  ({ theme, open }: { theme: Theme | undefined; open: boolean }) => {
    if (!theme) return {}
    return {
      width: drawerWidth,
      flexShrink: 0,
      whiteSpace: 'nowrap',
      boxSizing: 'border-box',

      ...(open && {
        ...openedMixin(theme),
        '& .MuiDrawer-paper': openedMixin(theme),
      }),
      ...(!open && {
        ...closedMixin(theme),
        '& .MuiDrawer-paper': closedMixin(theme),
      }),
    }
  }
);

const MiniDrawer: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { t } = useTranslation();
  const router = useRouter();
  const [openCreateSpaceModal, setOpenCreateSpaceModal] = React.useState(false);
  const [name, setName] = React.useState('');
  const { boxId } = router.query as { boxId: string };

  const {
    isLoading: isLoadingBoxCreation,
    recall: createBox,
  } = useQuery<AxiosResponse, CreateSpaceParams>((params) => createSpace({
    name,
    wrapperSpaceId: 0
  }), false)

  const {
    recall: logoutCall,
  } = useQuery<void, void>(() => logoutApiHandler(), false)

  const pathname = router.pathname;

  const boxes: string | any[] = [] // useBoxesQuery({ pageNumber: undefined, filterText: undefined }).spaces?.content;

  const onSearchSection = pathname === routes.SEARCH

  const recallBoxes = async () => {
    // TODO: implement recallBoxes logic
  }

  const { isOpen, toggleSidebar, setIsOpen } = useSidebar();

  React.useEffect(() => {
    onSearchSection && setIsOpen(false)
  }, [])

  const handleDrawerClose = () => {
    toggleSidebar()
  };

  const handleNameChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setName(event.target.value);
  }

  const onBoxClick = (boxId: string) => {
    router.push(`${routes.HOME}?boxId=${boxId}`);
  }

  const onSearchClick = () => {
    router.push(`${routes.SEARCH}`);
  }

  const onHomeClick = () => {
    router.push(`${routes.HOME}`);
  }

  const onCloseCreateItemModal = () => {
    setOpenCreateSpaceModal(false);
  }

  const onOpenCreateSpaceModal = () => {
    setOpenCreateSpaceModal(true);
  }

  const CustomListItem: React.FC<{ icon: React.ReactNode, text: string, onClick: () => void }> = ({ icon, text, onClick }) => {
    return (
      <ListItem onClick={onClick} key={text} disablePadding className={styles.drawerListItem}>
        <ListItemButton
          className={styles.drawerListItemButton}
        >
          <ListItemIcon className={styles.drawerListItemIcon}
          >
            {icon}
          </ListItemIcon>
        </ListItemButton>
      </ListItem>
    )
  }

  const listItems = [
    {
      text: t('things'),
      Icon:
        <AllInboxIcon />,
      onclick: onHomeClick
    },

    {
      text: t('search'),
      Icon:
        <SearchIcon />,
      onclick: onSearchClick
    }
  ]

  const noneSpaceHasBeenCreatedYet = boxes?.length === 0;

  const onCreateSpaceSuccessfully = () => {
    setOpenCreateSpaceModal(false);
    recallBoxes()
  }

  const handleLogout = async () => {
    try {
      await logoutCall();
      router.push(routes.LOGIN);
    }
    catch (error) {
      // HANDLE ERROR
    }
  }

  return (
    <>
      <CssBaseline />
      <Drawer variant="permanent" open={isOpen} theme={undefined}>
        {!onSearchSection && <IconButton className={styles.drawerButton} size='small' onClick={handleDrawerClose}>
          {isOpen ? <ChevronLeftIcon /> : <ChevronRightIcon />}
        </IconButton>
        }
        <Divider />
        <div className={styles.drawerContent}>

          <List className={styles.drawerList}>
            {listItems.map((item) => (
              <CustomListItem key={item.text} icon={item.Icon} text={item.text} onClick={item.onclick} />
            ))}

            <ListItem onClick={handleLogout} disablePadding className={minidrawerStyles.logoutIcon}>
              <ListItemButton
                className={styles.drawerListItemButton}
              >
                <ListItemIcon className={styles.drawerListItemIcon}
                >
                  <LogoutIcon />
                </ListItemIcon>
              </ListItemButton>
            </ListItem>
          </List>

          <div style={{ visibility: isOpen ? 'visible' : 'hidden' }} className={styles.drawerTree} >
            {noneSpaceHasBeenCreatedYet &&
              (
                <Button variant="contained" onClick={onOpenCreateSpaceModal}>{t('create_first_space')}</Button>

              )
            }
            {boxes && !noneSpaceHasBeenCreatedYet &&
              (
                <SpaceMenuProvider>
                  <CustomizedTreeView boxes={boxes ?? []} onBoxClick={onBoxClick} />
                </SpaceMenuProvider>
              )}
          </div>

          {openCreateSpaceModal &&
            <NewServerModal
              open={openCreateSpaceModal}
              handleClose={onCloseCreateItemModal}>
              <CreateSpace onCreateSuccessfully={onCreateSpaceSuccessfully} 
              onCreateFailure={() => {return undefined }} 
              />
            </NewServerModal>
          }
        </div>
      </Drawer >
      <Box className={styles.drawerContent2}
        component="main">
        {children}
      </Box>
    </>
  );
}

export const getServerSideProps = async ({ locale }: { locale: string }) => ({
  props: {
      ...(await serverSideTranslations(locale, ['common'], { i18n: { defaultLocale: 'es', locales: ['en', 'es'] } })),
  }
});

export default MiniDrawer;