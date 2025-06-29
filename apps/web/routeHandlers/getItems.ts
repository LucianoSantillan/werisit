import axios from 'axios';

import { DEPRECATEDPagination } from '@/apps/web/services/items.service';
import { Item } from '@/domainOLD/item';


export interface GetItemsParams {
    boxId?: string;
    filterText?: string;
    page?: number;
}

export const getItemsApiHandler = async ({ boxId, filterText, page = 1 }: GetItemsParams) : Promise<DEPRECATEDPagination<Item[]>> =>  {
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