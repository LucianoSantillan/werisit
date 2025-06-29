// useBoxesQuery.tsx
import { useQuery } from '@tanstack/react-query';

import { getSpaces } from '@/apps/web/routeHandlers/getSpaces';
import { Space } from '@/domainOLD/box';
import { Pagination } from '@/shared/Pagination';


export const useSpacesQuery = ({ pageNumber = 1, filterText = "" }
) => {
    const { data: spaces, refetch, isLoading, error } = useQuery<Pagination<Space[]>, null>({
        queryKey: ["spaces", pageNumber, filterText],
        queryFn: () => getSpaces({ page: pageNumber, filterText }),
    });

    return { spaces, refetch, isLoading, error };
};