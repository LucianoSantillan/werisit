import axios from 'axios';
import { Pagination } from "@/shared/dtos/shared/pagination";
import ItemDTO from '@/shared/dtos/public/output/ItemDTO';
import { GetItemsPaginatedDTO } from '@/shared/dtos/public/input/items';

export const getItemsPaginated = async ({ page = 1 }: GetItemsPaginatedDTO) : Promise<Pagination<ItemDTO[]>> =>  {
    let url = `/api/items?page=${page}`;

    const res = await axios.get(url);

    return res.data;
};