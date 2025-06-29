import { useQuery } from '@tanstack/react-query';

import { GetThumbnailsParams, GetThumbnailsResponse, DEPRECATEDPagination } from '@/apps/web/services/items.service';
import { bufferToBase64 } from '@/apps/web/utils/files';
import { Item } from '@/domainOLD/item';
import { getItemThumbnails } from '@/infrastructure/items/api/getItemThumbnails';

interface Thumbnail {
    itemId: number;
    base64: string | null;
}

const useThumbnails = ({ data }: { data?: DEPRECATEDPagination<Item[]> }) => {
    const itemsIds = data?.data.map(item => item.id) || [];

    const {
        data: thumbnais,
    } = useQuery<GetThumbnailsResponse[], GetThumbnailsParams, Thumbnail[]>(
        {
            queryKey: ['thumbnails', itemsIds || []],
            queryFn: () => getItemThumbnails({ itemsId: itemsIds || [] }),
            enabled: itemsIds && itemsIds.length > 0,
            select: (thumbnailsData) => thumbnailsData.map(thumbnail => {
                const file = thumbnail.file;
                return {
                    itemId: thumbnail.itemId,
                    base64: file ? `data:image/jpeg;base64,${bufferToBase64(file)}` :'',
                };
            }),
        }
    );

    return { thumbnails: thumbnais};
};

export default useThumbnails;