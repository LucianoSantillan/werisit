import axios from 'axios';
import { Pagination } from '@/shared/Pagination';
import ItemDTO from '@/shared/types/dto/ItemDTO';

export interface GetItemsParams {
    page?: number;
}

export const getItemsPaginated = async ({ page = 1 }: GetItemsParams) : Promise<Pagination<ItemDTO[]>> =>  {
    let url = `/api/items?page=${page}`;

    const res = await axios.get(url);

    return res.data;
};