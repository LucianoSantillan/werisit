import AddAPhotoIcon from '@mui/icons-material/AddAPhoto';
import { IconButton, SxProps, Theme } from '@mui/material';
import { useTranslation } from 'next-i18next'
import React, { FC, RefObject } from 'react';

import { compressItemImage } from '@/apps/web/utils/files';

import styles from './ImageUploadButton.module.css';


interface ImageUploadButtonProps {
    fileInputRef: RefObject<HTMLInputElement>;
    onClick?: () => void;
    onChange: (file: File) => void;
    sx?: SxProps<Theme>
}

const ImageUploadButton: FC<ImageUploadButtonProps> = ({ fileInputRef, onClick, onChange, sx }) => {
    const { t } = useTranslation();

    const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
        if (event.target.files && event.target.files.length > 0) {
            try {
                const compressedFile = await compressItemImage(event.target.files[0]);
                onChange(compressedFile);
            } catch (error) {
                console.error('Error compressing the image:', error);
            } finally {
                event.target.value = '';
            }
        }
    };

    return (
        <>
            <input
                type="file"
                onChange={handleFileChange}
                className={styles.fileInput}
                accept="image/*"
                ref={fileInputRef}
                data-testid="file-input"
            />
            <IconButton
                className={styles.imageButton}
                onClick={() => {
                    if (onClick) onClick();
                    fileInputRef?.current?.click();
                }}
                sx={{
                    borderRadius: "7px",
                    height: "var(--item-img-height)",
                    backgroundColor: "grey.100",
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "center",
                    alignSelf: "flex-start",
                    ...sx
                }}
            >
                <AddAPhotoIcon className={styles.addPhotoIcon} />
                <div className={styles.addPhotoText}>{t("add_image")}</div>
            </IconButton>
        </>
    );
};

export default ImageUploadButton;