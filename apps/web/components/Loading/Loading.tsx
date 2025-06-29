// components/Loading.tsx
import { CircularProgress, Box } from '@mui/material';
import React from 'react';

const Loading = () => (
  <Box
    sx={{
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      height: '100vh',
      backgroundColor: '#fff',
    }}
  >
    <CircularProgress />
  </Box>
);

export default Loading;