import CloseIcon from '@mui/icons-material/Close';
import Box from '@mui/material/Box';
import IconButton from '@mui/material/IconButton';
import Modal from '@mui/material/Modal';
import React from 'react';
import Zoom from 'react-medium-image-zoom';

import 'react-medium-image-zoom/dist/styles.css';
import styles from './ImageModal.module.css';

interface ImageModalProps {
  open: boolean;
  imageUrl: string | null;
  handleClose: () => void;
}

const ImageModal: React.FC<ImageModalProps> = ({ open, imageUrl, handleClose }) => {
  return (
    <Modal
      open={open}
      onClose={handleClose}
      className={styles.imageModal}
    >
      <Box className={styles.imageModalBox}>
        <IconButton
          aria-label="close"
          onClick={handleClose}
          className={styles.closeButton}
        >
          <CloseIcon />
        </IconButton>
        {imageUrl && (
          <Zoom>
            <img
              src={imageUrl}
              alt="Selected"
              className={styles.fullImage}
            />
          </Zoom>
        )}
      </Box>
    </Modal>
  );
};

export default ImageModal;