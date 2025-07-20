import AddIcon from '@mui/icons-material/Add';
import Fab from '@mui/material/Fab';
import React from 'react';
// import { BTN_BACKGROUND } from '@/apps/web/constants/colors';

interface FloatingActionButtonProps {
  onClick: () => void;
}

const FloatingActionButton: React.FC<FloatingActionButtonProps> = ({ onClick }) => {
  return (
    <Fab
      data-testid="FloatingActionButton"
      color="primary"
      aria-label="add"
      sx={{ position: 'fixed', bottom: 16, right: 16 }}
      onClick={onClick}
    >
      <AddIcon />
    </Fab>
  );
};

export default FloatingActionButton;