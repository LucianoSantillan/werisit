import { useQuery } from '@tanstack/react-query';

import { getSpaceByIdApiRoute } from '@/apps/web/routeHandlers/getSpaceById'; // Adjust the import path as needed
import { Space } from '@/domainOLD/box'; // Adjust the import path as needed

export const useGetSpaceById = (spaceId: string) => {
    return useQuery<Space, Error>({
        queryKey: ['space', spaceId],
        queryFn: () => getSpaceByIdApiRoute({ id: spaceId }),
        enabled: !!spaceId,
});
};