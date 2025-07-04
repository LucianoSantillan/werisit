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
        <title>{vm.t('home_title')}</title>
      </Head>
      <div className={itemsPageStyles.container}>

        <div className={styles.main2}>
          <div className={styles.content}>

            <>
              <div className={styles.itemsContainer}>
                {
                  vm.data?.data.map((item: { id: number; name: string }) => {
                    const thumbnail = vm.thumbnails?.find(t => t.itemId === item.id);
                    return (
                      <ActionAreaCard
                        onDelete={() => {}}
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
          </div>
        </div>
      </div>
      <FloatingActionButton onClick={vm.openCreateItem} />
    </>
  )
}

export default Home;