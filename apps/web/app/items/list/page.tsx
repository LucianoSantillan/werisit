'use client';

import { ActionAreaCard, FloatingActionButton, Pagination, Typography } from '@fordevreason/ui';
import Head from 'next/head';

import styles from './styles.module.css';
import { useItemsViewModel } from './viewModel';

const Home = () => {
  const vm = useItemsViewModel();

  return (
    <>
      <Head>
        <title>{vm.ui.title}</title>
      </Head>
      <div className={styles.container}>
        <div >
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "1rem" }}>
            <>
              <div >
                {
                  vm.state.pagination.data?.map(item => {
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
              {vm.state.showPagination() && <Pagination size='small' data-testid={"pagination"} count={vm.state.pagination?.totalPages} page={vm.state.pagination.page} onChange={vm.actions.handleChangePaginationPage} />}
            </>
          </div>
        </div>
      </div>
      <FloatingActionButton onClick={vm.actions.handleOpenCreateItemForm} />
    </>
  )
}

export default Home;