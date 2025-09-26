'use client';

import { FloatingActionButton, Typography } from '@fordevreason/ui';
import Head from 'next/head';
import { useState } from 'react';

import { ColumnView, Breadcrumb } from './components';
import styles from './styles.module.css';
import { RowContent } from './types';
import { Space } from '@/entities/space';
import { Item } from '@/entities/item';
import { useItemsViewModel } from './viewModel';

interface Column {
  id: string;
  title: string;
  content: RowContent[];
  parentSpaceId?: number;
}

const ItemsListPage = () => {
  const vm = useItemsViewModel();

  // Mock data for demonstration - replace with actual data from viewModel
  const getMockDataForSpace = (spaceId?: number): RowContent[] => {
    if (!spaceId) {
      // Root level - top-level spaces and free items
      return [
        { id: 1, name: 'Kitchen Space', parentSpaceId: undefined } as Space,
        { id: 2, name: 'Office Space', parentSpaceId: undefined } as Space,
        { id: 201, name: 'Free Book', spaceId: undefined } as Item,
        { id: 202, name: 'Free Laptop', spaceId: undefined } as Item,
        { id: 3, name: 'Garage Space', parentSpaceId: undefined } as Space,
        { id: 203, name: 'Free Phone', spaceId: undefined } as Item,
      ];
    } else if (spaceId === 1) {
      // Kitchen Space contents
      return [
        { id: 11, name: 'Appliances Space', parentSpaceId: 1 } as Space,
        { id: 12, name: 'Utensils Space', parentSpaceId: 1 } as Space,
        { id: 301, name: 'Coffee Maker', spaceId: 1 } as Item,
        { id: 302, name: 'Microwave', spaceId: 1 } as Item,
      ];
    } else if (spaceId === 2) {
      // Office Space contents
      return [
        { id: 21, name: 'Electronics Space', parentSpaceId: 2 } as Space,
        { id: 401, name: 'Desk Lamp', spaceId: 2 } as Item,
        { id: 402, name: 'Office Chair', spaceId: 2 } as Item,
        { id: 403, name: 'Printer', spaceId: 2 } as Item,
      ];
    } else if (spaceId === 3) {
      // Garage Space contents
      return [
        { id: 501, name: 'Hammer', spaceId: 3 } as Item,
        { id: 502, name: 'Screwdriver Set', spaceId: 3 } as Item,
      ];
    } else if (spaceId === 11) {
      // Appliances Space contents (nested in Kitchen)
      return [
        { id: 601, name: 'Blender', spaceId: 11 } as Item,
        { id: 602, name: 'Toaster', spaceId: 11 } as Item,
        { id: 603, name: 'Food Processor', spaceId: 11 } as Item,
      ];
    } else if (spaceId === 12) {
      // Utensils Space contents (nested in Kitchen)
      return [
        { id: 701, name: 'Knife Set', spaceId: 12 } as Item,
        { id: 702, name: 'Cutting Board', spaceId: 12 } as Item,
      ];
    } else if (spaceId === 21) {
      // Electronics Space contents (nested in Office)
      return [
        { id: 801, name: 'Monitor', spaceId: 21 } as Item,
        { id: 802, name: 'Keyboard', spaceId: 21 } as Item,
        { id: 803, name: 'Mouse', spaceId: 21 } as Item,
      ];
    }
    return [];
  };

  // Column state management
  const [columns, setColumns] = useState<Column[]>([
    {
      id: 'root',
      title: 'Items & Spaces',
      content: getMockDataForSpace(),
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
        content: getMockDataForSpace(id),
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
      <FloatingActionButton
        id="create-item-fab"
        onClick={vm.actions.handleOpenCreateItemForm}
      />
    </>
  )
}

export default ItemsListPage;