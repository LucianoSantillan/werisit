'use client';

import { FloatingActionButton, Typography } from '@fordevreason/ui';
import Head from 'next/head';
import { useState } from 'react';

import { Space } from '@/entities/space';
import { Item } from '@/entities/item';

import { ColumnView, Breadcrumb } from './components';
import styles from './styles.module.css';
import { RowContent } from './types';
import { useItemsViewModel } from './viewModel';
import { useSpaces, useItems } from './(hooks)';

interface Column {
  id: string;
  title: string;
  content: RowContent[];
  parentSpaceId?: number;
}

const ItemsListPage = () => {
  const vm = useItemsViewModel();

  // Mock data arrays - replace with actual data from viewModel/API
  const mockSpaces: Space[] = [
    { id: 1, name: 'Kitchen Space', parentSpaceId: undefined },
    { id: 2, name: 'Office Space', parentSpaceId: undefined },
    { id: 3, name: 'Garage Space', parentSpaceId: undefined },
    { id: 11, name: 'Appliances Space', parentSpaceId: 1 },
    { id: 12, name: 'Utensils Space', parentSpaceId: 1 },
    { id: 21, name: 'Electronics Space', parentSpaceId: 2 },
  ];

  const mockItems: Item[] = [
    { id: 201, name: 'Free Book', spaceId: undefined },
    { id: 202, name: 'Free Laptop', spaceId: undefined },
    { id: 203, name: 'Free Phone', spaceId: undefined },
    { id: 301, name: 'Coffee Maker', spaceId: 1 },
    { id: 302, name: 'Microwave', spaceId: 1 },
    { id: 401, name: 'Desk Lamp', spaceId: 2 },
    { id: 402, name: 'Office Chair', spaceId: 2 },
    { id: 403, name: 'Printer', spaceId: 2 },
    { id: 501, name: 'Hammer', spaceId: 3 },
    { id: 502, name: 'Screwdriver Set', spaceId: 3 },
    { id: 601, name: 'Blender', spaceId: 11 },
    { id: 602, name: 'Toaster', spaceId: 11 },
    { id: 603, name: 'Food Processor', spaceId: 11 },
    { id: 701, name: 'Knife Set', spaceId: 12 },
    { id: 702, name: 'Cutting Board', spaceId: 12 },
    { id: 801, name: 'Monitor', spaceId: 21 },
    { id: 802, name: 'Keyboard', spaceId: 21 },
    { id: 803, name: 'Mouse', spaceId: 21 },
  ];

  // Use hooks to get root content
  const rootSpaces = useSpaces({
    spaces: mockSpaces,
    where: { parentSpaceId: null }
  });
  const freeItems = useItems({
    items: mockItems,
    where: { spaceId: null }
  });

  const getRootContent = (): RowContent[] => {
    return [...rootSpaces.filteredSpaces, ...freeItems.filteredItems];
  };

  const getContentForSpace = (spaceId: number): RowContent[] => {
    const childSpaces = mockSpaces.filter(space => space.parentSpaceId === spaceId);
    const spaceItems = mockItems.filter(item => item.spaceId === spaceId);
    return [...childSpaces, ...spaceItems];
  };

  // Column state management
  const [columns, setColumns] = useState<Column[]>([
    {
      id: 'root',
      title: 'Items & Spaces',
      content: getRootContent(),
      parentSpaceId: undefined
    }
  ]);

  console.log('Items in view model:', vm.state.items);
  console.log('View model state:', vm.state);

  const handleRowClick = (id: number, type: 'space' | 'item', columnId: string) => {
    if (type === 'space') {
      console.log('Space clicked:', id, 'in column:', columnId);

      // Find the space name for the column title
      const clickedSpace = columns.find(col => col.id === columnId)?.content.find(content => content.id === id);
      const spaceName = clickedSpace?.name || `Space ${id}`;

      // Remove columns to the right of the clicked column
      const currentColumnIndex = columns.findIndex(col => col.id === columnId);
      const newColumns = columns.slice(0, currentColumnIndex + 1);

      // Add new column with space contents
      const newColumn: Column = {
        id: `space-${id}`,
        title: spaceName,
        content: getContentForSpace(id),
        parentSpaceId: id
      };

      setColumns([...newColumns, newColumn]);
    } else {
      console.log('Item clicked:', id, '- Will navigate to item edit');
      vm.actions.handleNavigateToItemEditionPage(id.toString());
    }
  };

  const handleRowDelete = (id: number, type: 'space' | 'item') => {
    if (type === 'space') {
      console.log('Space delete:', id);
      // Future: Handle space deletion
    } else {
      console.log('Item delete:', id);
      vm.actions.handleShowDeleteItemConfirmation(id.toString());
    }
  };

  const handleBreadcrumbClick = (columnIndex: number) => {
    // Remove columns after the clicked column
    const newColumns = columns.slice(0, columnIndex + 1);
    setColumns(newColumns);
  };

  return (
    <>
      <Head>
        <title>{vm.ui.title}</title>
      </Head>
      <div id="items-list-page" className={styles.container}>
        <div id="items-list-content" style={{ width: '100%', padding: '20px' }}>
          {vm.state.isReady ? (
            <>
              <Breadcrumb
                columns={columns}
                onColumnClick={handleBreadcrumbClick}
              />
              <ColumnView
                columns={columns}
                onRowClick={handleRowClick}
                onRowDelete={handleRowDelete}
              />
            </>
          ) : (
            <Typography id="loading-message">Loading items...</Typography>
          )}
        </div>
      </div>
      <div id="create-item-fab">
        <FloatingActionButton
          onClick={vm.actions.handleOpenCreateItemForm}
        />
      </div>
    </>
  )
}

export default ItemsListPage;