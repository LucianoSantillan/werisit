import { useQuery } from '@tanstack/react-query';

import { getSpacesThumbnailsApiRoute } from '@/apps/web/routeHandlers/getSpacesThumbnails';
import { GetSpaceThumbnailResponse, GetSpaceThumbnailsParams, DEPRECATEDPagination } from '@/apps/web/services/items.service';
import { bufferToBase64 } from '@/apps/web/utils/files';
import { Space } from '@/domainOLD/box';
import { Thumbnail } from '@/domainOLD/thumbnail';

const useSpacesThumbnails = ({ data }: { data?: DEPRECATEDPagination<Space[]> }) => {
    const spacesIds = data?.data.map(space => space.id) || [];

    const {
        data: thumbnais,
    } = useQuery<GetSpaceThumbnailResponse[], GetSpaceThumbnailsParams, Thumbnail[]>(
        {
            queryKey: ['spacesThumbnails', spacesIds || []],
            queryFn: () => getSpacesThumbnailsApiRoute({ spacesIds: spacesIds || [] }),
            enabled: spacesIds && spacesIds.length > 0,
            select: (thumbnailsData) => thumbnailsData.map(thumbnail => {
                const file = thumbnail.file;
                return {
                    spaceId: thumbnail.spaceId,
                    base64: file ? `data:image/jpeg;base64,${bufferToBase64(file)}` : null,
                };
            }),
        }
    );

    return { thumbnails: thumbnais || [] };
};

export default useSpacesThumbnails;