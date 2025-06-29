'use client';

import { Typography, Pagination, InputLabel } from '@mui/material';
import Head from 'next/head';

import styles from '@/apps/web/styles/Home.module.css';
import ActionAreaCard from 'components/ActionAreaCard/ActionAreaCard';
import BoxSelector from 'components/BoxSelector/BoxSelector';
import EmptyState from 'components/EmptyState/EmptyState';
import ErrorMessage from 'components/ErrorMessage/ErrorMessage';
import FloatingActionButton from 'components/FloatingActionButton';
import LoadingList from 'components/LoadingList/LoadingList';
import NoResultFound from 'components/NoResultFound/NoResultFound';
import SearchInput from 'components/SearchInput/SearchInput';

import itemsPageStyles from './ItemsPage.module.css';
import { useItemsViewModel } from './useItemsViewModel';

const Home = () => {
  const vm = useItemsViewModel();

  return (
    <>
      <Head>
        <title>{vm.t('home_title')}</title>
      </Head>
      <div className={itemsPageStyles.container}>
        <div className={itemsPageStyles.inputSection}>
          <InputLabel>{vm.t('title')}</InputLabel>
          <SearchInput
            searchText={vm.searchText}
            handleTextChange={vm.handleTextChange}
            searchBtnDisabled={vm.searchBtnDisabled}
            onSearchClick={vm.onSearchClick}
          />
        </div>
        <BoxSelector
          onClear={vm.onClearSpaces}
          boxId={vm.boxId ? parseInt(vm.boxId) : undefined}
          boxes={vm.boxes?.data}
          onSpaceClick={vm.onSpaceClick}
        />

        <div className={styles.main2}>
          <div className={styles.content}>
            {vm.isLoading && <LoadingList />}
            {!vm.isLoading && vm.errorQuery && <ErrorMessage onRetry={vm.onRetry} />}
            {!vm.isLoading && !vm.errorQuery && vm.data?.data.length === 0 && vm.searchFiltersInUse && (
              <div className={itemsPageStyles.noResult}><NoResultFound /></div>
            )}
            {!vm.isLoading && !vm.errorQuery && (
              vm.data?.data?.length === 0 && !vm.searchFiltersInUse ? <EmptyState /> : (
                <>
                  <div className={styles.itemsContainer}>
                    {
                      vm.data?.data.map((item: { id: number; name: string }) => {
                        const thumbnail = vm.thumbnails?.find(t => t.itemId === item.id);
                        return (
                          <ActionAreaCard
                            onDelete={() => vm.onOpenAskBeforeDelete()}
                            onClick={() => vm.onEditItem(item.id)}
                            key={item.id}
                            src={thumbnail?.base64 || ""}
                            renderCardContent={() =>
                              <Typography gutterBottom variant="h5" component="div">
                                {item.name}
                              </Typography>
                            }
                          />)
                      })
                    }
                  </div>
                  {vm.showPagination() && <Pagination size='small' data-testid={"pagination"} count={vm.data?.totalPages} page={parseInt(vm.page)} className={styles.pagination} onChange={vm.handlePageChange} />}
                </>
              )
            )}
          </div>
        </div>
      </div>
      <FloatingActionButton onClick={vm.openCreateItem} />
    </>
  )
}

export default Home;