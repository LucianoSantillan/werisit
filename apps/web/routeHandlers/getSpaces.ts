import axios from 'axios';
import queryString from 'query-string';

import { DEPRECATEDPagination } from '@/apps/web/services/items.service';
import { Space } from '@/domainOLD/box';

export interface GetItemsParams {
    filterText?: string;
    page?: number;
}

export const getSpaces = async ({ filterText, page }): Promise<DEPRECATEDPagination<Space[]>> => {
    const baseUrl = '/api/getSpaces';
    const queryParams = queryString.stringify({ page, filterText });
    const url =`${baseUrl}?${queryParams}`;
    const res = await axios.post(url);
    return res.data;
};