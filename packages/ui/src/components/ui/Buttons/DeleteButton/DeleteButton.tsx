import CancelIcon from '@mui/icons-material/Cancel';
import { IconButton } from '@mui/material';
import React from 'react';

import { DELETE_IMAGE_BACKGROUND } from "@/apps/web/constants/colors";

import styles from './DeleteButton.module.css';

interface DeleteImageButtonProps {
  onClick: () => void;
}

const DeleteImageButton: React.FC<DeleteImageButtonProps> = ({ onClick, ...props }) => {
  return (
    <IconButton
      aria-label="delete"
      onClick={onClick}
      className={styles.deleteImageBtn}
      style={{ position: "absolute", right: "-5px", top: "-5px", backgroundColor: DELETE_IMAGE_BACKGROUND }}
      sx={{
        "&:hover": {
          backgroundColor: DELETE_IMAGE_BACKGROUND,
        },
       
      }}
      {...props}
      >
      <CancelIcon className={styles.cancelIcon} fontSize="small" />
    </IconButton>
  );
};

export default DeleteImageButton;