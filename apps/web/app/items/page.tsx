'use client';

import Head from 'next/head';
import styles from '@/apps/web/styles/Home.module.css';
import FloatingActionButton from 'components/FloatingActionButton';
import { ActionAreaCard, Pagination, Typography } from '@fordevreason/ui';
import itemsPageStyles from './ItemsPage.module.css';
import { useItemsViewModel } from './useItemsViewModel';

const Home = () => {
  const vm = useItemsViewModel();

  return (
    <>
      <Head>
        <title>{vm.ui.title}</title>
      </Head>
      <div className={itemsPageStyles.container}>

        <div className={styles.main2}>
          <div className={styles.content}>

            <>
              <div className={styles.itemsContainer}>
                {
                  vm.state.pagination.data?.map((item: { id: number; name: string }) => {
                    return (
                      <ActionAreaCard
                        onDelete={() => vm.actions.handleShowDeleteItemConfirmation(item.id)}
                        onClick={() => vm.actions.handleNavigateToItemEditionPage(item.id)}
                        key={item.id}
                        src={""}
                        renderCardContent={() =>
                          <Typography gutterBottom variant="h5" component="div">
                            {item.name}
                          </Typography>
                        }
                      />)
                  })
                }
              </div>
              {vm.state.showPagination() && <Pagination size='small' data-testid={"pagination"} count={vm.state.pagination?.totalPages} page={parseInt(vm.state.pagination.page)} className={styles.pagination} onChange={vm.actions.handleChangePaginationPage} />}
            </>
          </div>
        </div>
      </div>
      <FloatingActionButton onClick={vm.actions.handleOpenCreateItemForm} />
    </>
  )
}

export default Home;