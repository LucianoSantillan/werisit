import { useState, forwardRef, useImperativeHandle } from 'react';
import { FullScreenImageModal } from '../../../widgets/image-preview-modal';

export interface FullScreenImageHandlerRef {
  showImage: (imageUrl: string) => void;
}

export const FullScreenImageHandler = forwardRef<FullScreenImageHandlerRef>(
  function FullScreenImageHandler(_, ref) {
    const [fullScreenImageUrl, setFullScreenImageUrl] = useState<string | null>(null);

    useImperativeHandle(ref, () => ({
      showImage: (imageUrl: string) => setFullScreenImageUrl(imageUrl),
    }));

    return (
      <FullScreenImageModal
        visible={fullScreenImageUrl !== null}
        imageUrl={fullScreenImageUrl}
        onClose={() => setFullScreenImageUrl(null)}
      />
    );
  }
);
