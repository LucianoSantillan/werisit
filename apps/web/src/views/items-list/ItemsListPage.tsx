'use client';

import { ActionAreaCard, FloatingActionButton, Typography } from '@fordevreason/ui';
import Head from 'next/head';

import styles from './styles.module.css';
import { useItemsViewModel } from './viewModel';

const ItemsListPage = () => {
  const vm = useItemsViewModel();

  console.log('Items in view model:', vm.state.items);
  console.log('View model state:', vm.state);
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
                {vm.state.isReady ? (
                  vm.state.items?.map(item => {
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
                ) : (
                  <Typography>Loading items...</Typography>
                )}
              </div>
            </>
          </div>
        </div>
      </div>
      <FloatingActionButton onClick={vm.actions.handleOpenCreateItemForm} />
    </>
  )
}

export default ItemsListPage;