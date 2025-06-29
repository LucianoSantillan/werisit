import axios from 'axios';

import { DEPRECATEDPagination, SearchItemsParams } from '@/apps/web/services/items.service';
import { Item } from '@/domainOLD/item';


export const searchItemsApiRoute = async ({ page = 1, filterText }: SearchItemsParams): Promise<DEPRECATEDPagination<Item[]>> => {
    const res = await axios.post(`/api/searchItems?page=${page}&filterText=${filterText}`);
    return res.data;
};