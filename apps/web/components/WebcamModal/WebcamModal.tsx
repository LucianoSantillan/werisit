'use client';
import { List, ListItem, ListItemButton, ListItemAvatar, ListItemText } from '@mui/material';
import { useRouter } from 'next/navigation';
import React, { useState } from 'react';
import ReactWebcam from 'react-webcam';

import useThumbnails from '@/apps/web/hooks/useGetThumbnails';
import useImageMetadata from '@/apps/web/hooks/useImageMetadata';
import { ItemMatchDTO } from '@/infrastructure/items/api/dtos/ItemMatchDTO';
import { findItemByCoincidence } from '@/infrastructure/items/api/findItemByCoincidence';
import NewServerModal from 'components/NewServerModal/NewServerModal';

interface WebcamModalProps {
  onClose: () => void;
}

const WebcamModal: React.FC<WebcamModalProps> = ({ onClose }) => {
  const webcamRef = React.useRef<ReactWebcam>(null);
  const { fetchImageMetadata } = useImageMetadata();
  const [matchingItems, setMatchingItems] = useState<ItemMatchDTO[]>([]);
  const [showItemsModal, setShowItemsModal] = useState(false);
  const [previewImage, setPreviewImage] = useState<string | null>(null);

  const router = useRouter();

  const itemsForThumbnails = matchingItems.map((item) => ({
    ...item,
    images: [],
    boxId: "0",
  }));
  const { thumbnails } = useThumbnails({
    data: {
      data: itemsForThumbnails,
      page: 0,
      totalPages: 0,
    },
  });

  const takePhotoPreview = () => {
    const imageSrc = webcamRef.current?.getScreenshot();
    if (imageSrc) {
      setPreviewImage(imageSrc);
    }
  };

  const captureImage = async () => {
    if (!previewImage) {
      console.error("No preview image available.");
      return;
    }

    try {
      const response = await fetch(previewImage);
      const blob = await response.blob();
      const file = new File([blob], "captured-image.png", { type: blob.type });

      const metadata = await fetchImageMetadata(file, "");
      if (metadata) {
        const { title, tags } = metadata;
        const items = await findItemByCoincidence({ title, tags });
        setMatchingItems(items);
        setShowItemsModal(true);
      }
    } catch (error) {
      console.error("Failed to process the image:", error);
    }
  };

  const handleItemClick = (itemId: string) => {
    router.push(`/items/edit/${itemId}`);
  };

  return (
    <>
      <div
        style={{
          position: "fixed",
          top: "0",
          left: "0",
          width: "100%",
          height: "100%",
          backgroundColor: "rgba(0, 0, 0, 0.8)",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        {!previewImage ? (
          <ReactWebcam
            audio={false}
            ref={webcamRef}
            screenshotFormat="image/png"
            videoConstraints={{ facingMode: { ideal: "environment" } }}
            style={{ maxWidth: "90%", maxHeight: "70%" }}
          />
        ) : (
          <img
            src={previewImage}
            alt="Preview"
            style={{
              marginTop: "20px",
              maxWidth: "90%",
              maxHeight: "70%",
              border: "2px solid #fff",
            }}
          />
        )}
        <button
          onClick={takePhotoPreview}
          style={{
            marginTop: "20px",
            padding: "10px 20px",
            fontSize: "16px",
            cursor: "pointer",
          }}
        >
          Take Photo Preview
        </button>
        <button
          onClick={captureImage}
          style={{
            marginTop: "10px",
            padding: "10px 20px",
            fontSize: "16px",
            cursor: "pointer",
          }}
        >
          Capture Image
        </button>
        <button
          onClick={onClose}
          style={{
            marginTop: "10px",
            padding: "10px 20px",
            fontSize: "16px",
            cursor: "pointer",
          }}
        >
          Close
        </button>
      </div>

      <NewServerModal
        open={showItemsModal}
        handleClose={() => setShowItemsModal(false)}
      >
        <div>
          <h2>Matching Items</h2>
          <List>
            {matchingItems.map((item) => {
              const thumbnail = thumbnails?.find((t) => t.itemId === item.id);
              return (
                <ListItem key={item.id} disablePadding>
                  <ListItemButton onClick={() => handleItemClick(item.id.toString())}>
                    <ListItemAvatar>
                      <img
                        src={thumbnail?.base64 || item.thumbnail}
                        alt={item.name}
                        style={{
                          width: 40,
                          height: 40,
                          borderRadius: "50%",
                          objectFit: "cover",
                        }}
                      />
                    </ListItemAvatar>
                    <ListItemText primary={item.name} />
                  </ListItemButton>
                </ListItem>
              );
            })}
          </List>
        </div>
      </NewServerModal>
    </>
  );
};

export default WebcamModal;