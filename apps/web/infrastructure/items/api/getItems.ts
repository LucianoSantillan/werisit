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

export interface GetItemsParams {
    page?: number;
}

export const getItemsPaginated = async ({ page = 1 }: GetItemsParams) : Promise<Pagination<Item[]>> =>  {
    let url = `/api/items?page=${page}`;

    const res = await axios.post(url);

    return res.data;
};