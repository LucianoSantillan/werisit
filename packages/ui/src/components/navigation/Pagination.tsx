import { Pagination as MuiPagination, PaginationProps } from '@mui/material';
import React from 'react';

export interface MyPaginationProps extends PaginationProps {
  // Add custom props if needed
}

/** Pagination component wrapping MUI Pagination */
const Pagination: React.FC<MyPaginationProps> = (props) => {
  return <MuiPagination {...props} />;
};

export default Pagination;