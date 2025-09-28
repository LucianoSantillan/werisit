'use client';

import Head from 'next/head';
import { useTranslation } from 'react-i18next';

import { useColumnNavigation } from './(hooks)';
import { ColumnView, Breadcrumb, CreateItemFab } from './components';
import styles from './styles.module.css';

const ItemsListPage = () => {
  const { columns, currentColumn, navigateTo } = useColumnNavigation();

  return (
    <>
      <Head>
        <title>{useTranslation().t('home_title')}</title>
      </Head>
      <div id="items-list-page" className={styles.container}>
        <div id="items-list-content" style={{ width: '100%', padding: '20px' }}>
            <>
              <Breadcrumb
                columns={columns}
                navigateTo={navigateTo}
              />
              <ColumnView
                currentColumn={currentColumn}
                navigateTo={navigateTo}
              />
            </>
        </div>
      </div>
      <div id="create-item-fab">
        <CreateItemFab />
      </div>
    </>
  )
}

export default ItemsListPage;