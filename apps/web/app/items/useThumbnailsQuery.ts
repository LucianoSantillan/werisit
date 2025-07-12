import { useQuery } from '@tanstack/react-query';

import { getItemThumbnails } from '@/infrastructure/items/api/getItemThumbnails';
import { GetThumbnailsParams, GetThumbnailsResponse } from '@/app/api/items.service';
import { bufferToBase64 } from '@/shared/utils/files';

interface Thumbnail {
    itemId: number;
    base64: string | null;
}

export function useThumbnailsQuery(itemsIds: number[]) {
    return useQuery<GetThumbnailsResponse[], GetThumbnailsParams, Thumbnail[]>({
        queryKey: ['thumbnails', itemsIds],
        queryFn: () => getItemThumbnails({ itemsId: itemsIds }),
        enabled: itemsIds && itemsIds.length > 0,
        select: (thumbnailsData) =>
            thumbnailsData.map(thumbnail => {
                const file = thumbnail.file;
                return {
                    itemId: thumbnail.itemId,
                    base64: file ? `data:image/jpeg;base64,${bufferToBase64(file)}` : null,
                };
            }),
    });
}