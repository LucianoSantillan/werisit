import axios from 'axios';
import { Pagination } from '@/shared/Pagination';

interface Item {
    name: string;
}

export interface GetItemsParams {
    page?: number;
}

export const getItemsPaginated = async ({ page = 1 }: GetItemsParams) : Promise<Pagination<Item[]>> =>  {
    let url = `/api/items?page=${page}`;

    const res = await axios.get(url);

    return res.data;
};