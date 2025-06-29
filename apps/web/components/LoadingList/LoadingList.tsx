import List from '@mui/material/List';
import Skeleton from '@mui/material/Skeleton';
import React from 'react';

export const LOADING_LIST_DATA_TEST_ID = "LoadingList";

const LoadingList: React.FC = () => {
  return (
    <List data-testid={LOADING_LIST_DATA_TEST_ID} sx={{ display: "flex", flexDirection: "column", alignItems: "center", marginTop: "15px", gap: "15px" }}>
      <Skeleton sx={{ borderRadius: "10px" }} variant="rectangular" width={280} height={200} />
      <Skeleton sx={{ borderRadius: "10px" }} variant="rectangular" width={280} height={200} />
      <Skeleton sx={{ borderRadius: "10px" }} variant="rectangular" width={280} height={200} />
    </List>
  );
};

export default LoadingList;