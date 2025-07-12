import { useRouter } from 'next/navigation';

import { buildUrlWithParams } from '@/apps/web/utils/url';

import { routes } from '../../../../routes';

export function useNavigationService() {
    const router = useRouter();

    const goToEditItem = (itemId: number) => {
        router.push(`${routes.EDIT_ITEM}/${itemId}`);
    };

    const goToHomeWithParams = (params: { boxId?: string; page?: string | number; filterText?: string }) => {
        const url = buildUrlWithParams(routes.HOME, params);
        router.push(url);
    };

    const goToHomeWithBox = (spaceId: number, page: string | number, filterText: string) => {
        router.push(`${routes.HOME}?boxId=${spaceId}&page=${page}&filterText=${filterText}`);
    };

    const goToHomeWithoutBox = (params: URLSearchParams) => {
        params.delete('boxId');
        router.push(`${routes.HOME}?${params.toString()}`);
    };

    return {
        goToEditItem,
        goToHomeWithParams,
        goToHomeWithBox,
        goToHomeWithoutBox,
    };
}