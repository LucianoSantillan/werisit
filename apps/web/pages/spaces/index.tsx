import { InputLabel, Pagination, Typography } from '@mui/material';
import { AlertColor } from '@mui/material/Alert';
import { useMutation } from '@tanstack/react-query';
import { useRouter } from 'next/router';
import { ChangeEvent, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import ActionAreaCard from '@/apps/web/components//ActionAreaCard/ActionAreaCard';
import AlertDialog from '@/apps/web/components//AlertDialog/AlertDialog';
import CreateSpace from '@/apps/web/components//CreateSpace/CreateSpace';
import EmptyState from '@/apps/web/components//EmptyState/EmptyState';
import ErrorMessage from '@/apps/web/components//ErrorMessage/ErrorMessage';
import FloatingActionButton from '@/apps/web/components//FloatingActionButton';
import LoadingList from '@/apps/web/components//LoadingList/LoadingList';
import NewServerModal from '@/apps/web/components//NewServerModal/NewServerModal';
import NoResultFound from '@/apps/web/components//NoResultFound/NoResultFound';
import PageLayout from '@/apps/web/components//PageLayout/PageLayout';
import SearchInput from '@/apps/web/components//SearchInput/SearchInput';
import { useSpacesQuery } from '@/apps/web/hooks/api/useBoxesQuery';
import useSpacesThumbnails from '@/apps/web/hooks/api/useGetSpacesThumbnails';
import { deleteSpaceApiHandler, DeleteSpaceApiHandlerParams } from '@/apps/web/routeHandlers/deleteSpace';
import styles from '@/apps/web/styles/Home.module.css';
import { Space } from '@/domainOLD/box';

import { routes } from '../../../../routes';

export default function Home() {
  const { t } = useTranslation();
  const [toastOpen, setToastOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [toastSeverity, setToastSeverity] = useState<AlertColor>('success');
  const router = useRouter();
  const { page = '1', filterText } = router.query as { page: string, filterText: string | undefined };
  const [askBeforeDeleteSpace, setAskBeforeDeleteSpace] = useState(false);
  const [deleteSpaceId, setDeleteSpaceId] = useState<number>();
  const pageNumber = parseInt(page);
  const [openCreateSpaceModal, setOpenCreateSpaceModal] = useState(false);
  const [searchText, setSearchText] = useState(filterText || '');

  const { spaces: data, refetch, isLoading, error: errorQuery } = useSpacesQuery({ pageNumber, filterText });
  const {
    mutate: deleteSpaceCall,
  } = useMutation<Space, Error, DeleteSpaceApiHandlerParams>({
    mutationFn: (params) => deleteSpaceApiHandler({ id: params.id ?? 0 }),
    onSuccess: () => {
      refetch();
      onCloseAskBeforeDeleteSpace();
      setToastMessage(t('space_deleted_successfully'));
      setToastSeverity('success');
      setToastOpen(true);
    },
    onError: () => {
      setToastMessage(t('error_occurred'));
      setToastSeverity('error');
      setToastOpen(true);
    }
  });

  const onEditSpace = (spaceId: number) => {
    router.push(`${routes.SPACES}/${spaceId}`);
  };

  const { thumbnails } = useSpacesThumbnails({ data });

  useEffect(() => {
    setSearchText(filterText || '');
  }, [filterText]);


  const onDeleteSpace = async () => {
    if (!deleteSpaceId) return console.error(t('delete_space_id_not_defined'));
    deleteSpaceCall({ id: deleteSpaceId });
  }

  const handleToastClose = () => {
    setToastOpen(false);
  };

  const onRetry = () => {
    refetch();
  }

  const handlePageChange = (event: ChangeEvent<unknown>, value: number) => {
    router.push(`${routes.SPACES}?page=${value}&filterText=${searchText}`);
  };

  const onOpenAskBeforeDelete = (itemId: number) => {
    setDeleteSpaceId(itemId)
    setAskBeforeDeleteSpace(true);
  }

  const onCloseAskBeforeDeleteSpace = () => {
    setAskBeforeDeleteSpace(false);
  }

  const onCreateSpaceSuccessfully = () => {
    refetch();
    setToastMessage(t('success'));
    setToastSeverity('success');
    setToastOpen(true);
    setOpenCreateSpaceModal(false);
  }

  const onSaveItemFailed = () => {
    setToastMessage(t('error_occurred'));
    setToastSeverity('error');
    setToastOpen(true);
  };

  const onOpenCreateSpaceModal = () => {
    setOpenCreateSpaceModal(true);
  }

  const onSearchClick = () => {
    router.push(`${routes.SPACES}?page=${page}&filterText=${searchText}`);
  }

  const onCloseCreateSpaceModal = () => {
    setOpenCreateSpaceModal(false);
  }

  const handleTextChange = (event: ChangeEvent<HTMLInputElement>) => {
    setSearchText(event.target.value);
  };

  const searchFiltersInUse = !!searchText;

  const showPagination = () => {
    return !!(data?.data.length && data?.data.length > 0)
  }

  return (
    <PageLayout
      toastOpen={toastOpen}
      handleToastClose={handleToastClose}
      toastSeverity={toastSeverity}
      toastMessage={toastMessage}
    >
      <div style={{ padding: "15px", display: "flex", flexDirection: "column", gap: "5px" }}>

        <InputLabel>{t('title')}</InputLabel>
        <div style={{ display: "flex" }}>
          <SearchInput
            searchText={searchText}
            handleTextChange={handleTextChange}
            searchBtnDisabled={searchText === (filterText ? filterText : "")} onSearchClick={onSearchClick}
          />
        </div>
        {openCreateSpaceModal && (
          <NewServerModal
            open={openCreateSpaceModal}
            handleClose={onCloseCreateSpaceModal}>
            <CreateSpace onCreateSuccessfully={onCreateSpaceSuccessfully} onCreateFailure={onSaveItemFailed} />
          </NewServerModal>
        )}
        <div className={styles.main2}>
          <div className={styles.content}>
            {isLoading && <LoadingList />}
            {!isLoading && errorQuery && <ErrorMessage onRetry={onRetry} />}
            {!isLoading && !errorQuery && data?.data.length === 0 && searchFiltersInUse && <div style={{ margin: "auto", marginTop: "30px" }}><NoResultFound /></div>}
            {!isLoading && !errorQuery && (
              data?.data?.length === 0 && !searchFiltersInUse ? <EmptyState /> : (
                <>
                  <div className={styles.itemsContainer}>
                    {
                      data?.data?.map(space => {
                        const thumbnail = thumbnails.find(t => t.spaceId === space.id);
                        return (
                          <ActionAreaCard
                            onDelete={() => onOpenAskBeforeDelete(space.id)}
                            onClick={() => onEditSpace(space.id)}
                            key={space.id}
                            src={thumbnail?.base64 || ""}
                            renderCardContent={() =>
                              <>
                                <Typography gutterBottom variant="h5" component="div">
                                  {space.name}
                                </Typography>
                                <Typography sx={{marginBottom: 0}} variant="caption" component="div">
                                  Id: {space.id}
                                </Typography>
                              </>
                            } />)
                      })
                    }
                  </div>
                  {showPagination() && <Pagination data-testid={"pagination"} count={data?.totalPages} page={parseInt(page)} className={styles.pagination} onChange={handlePageChange} />}
                </>
              )
            )}

            {askBeforeDeleteSpace && <AlertDialog title={t('confirm_delete_space')} onDelete={onDeleteSpace} open={askBeforeDeleteSpace} handleClose={onCloseAskBeforeDeleteSpace} />}
            <FloatingActionButton onClick={onOpenCreateSpaceModal} />
          </div>
        </div>
      </div>
    </PageLayout>
  )
}

// export const getServerSideProps = async ({ locale }: { locale: string }) => ({
//   props: {
//     ...(await serverSideTranslations(locale, ['common'], { i18n: { defaultLocale: 'es', locales: ['en', 'es'] } })),
//   }
// })