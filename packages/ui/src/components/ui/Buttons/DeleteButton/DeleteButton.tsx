import CancelIcon from '@mui/icons-material/Cancel';
import { IconButton } from '@mui/material';
import React from 'react';

// Local color constant for delete button background
const DELETE_IMAGE_BACKGROUND = 'rgba(255, 0, 0, 0.7)';

interface DeleteImageButtonProps {
  onClick: () => void;
}

const DeleteImageButton: React.FC<DeleteImageButtonProps> = ({ onClick, ...props }) => {
  return (
    <IconButton
      aria-label="delete"
      onClick={onClick}
      style={{ 
        position: "absolute", 
        right: "-5px", 
        top: "-5px", 
        backgroundColor: DELETE_IMAGE_BACKGROUND,
        width: '20px',
        height: '20px',
        zIndex: 1
      }}
      sx={{
        "&:hover": {
          backgroundColor: DELETE_IMAGE_BACKGROUND,
        },
       
      }}
      {...props}
      >
      <CancelIcon sx={{ color: '#fff' }} fontSize="small" />
    </IconButton>
  );
};

export default DeleteImageButton;