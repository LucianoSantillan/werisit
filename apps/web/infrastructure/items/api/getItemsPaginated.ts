import axios from 'axios';
import { Pagination } from '@/shared/Pagination';

export interface DEPRECATEDPagination<Content> {
    page: number;
    totalPages: number;
    data: Content;
}

interface Item {
    name: string;
    // Add other item properties as needed
}

export const getItemsPaginatedDEPRECATED = async ({ boxId, filterText, page = 1 }: GetItemsParams) : Promise<DEPRECATEDPagination<Item[]>> =>  {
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

export interface GetItemsParams {
    boxId?: string;
    filterText?: string;
    page?: number;
}

export const getItemsPaginated = async ({ boxId, filterText, page = 1 }: GetItemsParams) : Promise<Pagination<Item[]>> =>  {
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