import CloseIcon from '@mui/icons-material/Close';
import { Box, IconButton } from '@mui/material';
import Modal from '@mui/material/Modal';
import * as React from 'react';

import styles from './NewServerModal.module.css';


export const NEW_SERVER_MODAL_DATA_TEST_ID = "NewServerModal";

const NewServerModal: React.FC<
    {
        open: boolean,
        handleClose: () => void,
        children: React.ReactElement
    }> = (
        { open, children, handleClose }) => {

        return (
            <Modal
                data-testid={NEW_SERVER_MODAL_DATA_TEST_ID}
                disablePortal
                disableEnforceFocus
                disableAutoFocus
                open={open}
                aria-labelledby="server-modal-title"
                aria-describedby="server-modal-description"
                className={styles.modal}
            >
                <Box
                    className={styles.modalBox}
                >
                    <IconButton
                        aria-label="close"
                        onClick={handleClose}
                        className={styles.closeButton}
                        style={{ position: "absolute", right: 0, top: 0 }}
                    >
                        <CloseIcon />
                    </IconButton>
                    <div className={styles.modalContent}>
                        {children}
                    </div>
                </Box>
            </Modal>
        );
    }

export default NewServerModal;