import axios from 'axios';
import { Pagination } from "@/shared/dtos/shared/pagination";
import ItemDTO from '@/shared/dtos/public/output/item';
import { GetItemsPaginatedDTO } from '@/shared/dtos/public/input/item';

export const getItemsPaginated = async ({ page = 1 }: GetItemsPaginatedDTO) : Promise<Pagination<ItemDTO[]>> =>  {
    let url = `/api/items?page=${page}`;

    const res = await axios.get(url);

    return res.data;
};