import axios from 'axios';
import { DEPRECATEDPagination } from '@/app/api/items.service';


export interface GetItemsParams {
    boxId?: string;
    filterText?: string;
    page?: number;
}

export const getItemsApiHandler = async ({ boxId, filterText, page = 1 }: GetItemsParams) : Promise<{name: string}> =>  {
    let url = `/api/getItems?page=${page}`;

    if (boxId) {
        url += `&boxId=${boxId}`;
    }

    if (filterText) {
        url += `&filterText=${encodeURIComponent(filterText)}`;
    }
    
    const res = await axios.post(url);

    return res.data;
};