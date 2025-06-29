import { Box } from '@mui/material';
import React, { FC } from 'react';

import DeleteImageButton from '../DeleteButton/DeleteButton';

import styles from './ImagePreview.module.css';

interface ImagePreviewProps {
    imageUrl: string;
    index: number;
    onRemove: (index: number) => void;
    onClick?: () => void;
}

export const IMAGE_PREVIEW_WIDTH = "100px"
export const IMAGE_PREVIEW_HEIGHT = "100px"
export const IMAGE_BORDER_RADIUS = "5px"

const ImagePreview: FC<ImagePreviewProps> = ({ imageUrl, index, onRemove, onClick }) => {
    console.log({ imageUrl })
    return (
        <Box onClick={onClick} key={imageUrl} sx={{
            position: "relative",
            width: IMAGE_PREVIEW_WIDTH,
            height: IMAGE_PREVIEW_HEIGHT
        }}>
            <DeleteImageButton aria-label={`delete item`} onClick={() => onRemove(index)} />
            <img 
            className={styles.imgItem}
            style={{
                width: "100%",
                objectFit: "cover",
                borderRadius: "5px",
            }} src={imageUrl} alt={`Uploaded ${index}`} />
        </Box>
    );
};

export default ImagePreview;