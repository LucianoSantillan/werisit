import { Pagination as MuiPagination, PaginationProps } from '@mui/material';
import React from 'react';

export type MyPaginationProps = PaginationProps

/** Pagination component wrapping MUI Pagination */
const Pagination: React.FC<MyPaginationProps> = (props) => {
  return <MuiPagination {...props} />;
};

export default Pagination;