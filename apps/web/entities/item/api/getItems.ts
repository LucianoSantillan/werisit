import { GetItemsPaginatedDTO } from '@/shared/dtos/public/input/item';
import ItemDTO from '@/shared/dtos/public/output/item';
import { Pagination } from "@/shared/dtos/shared/pagination";

import apiClient from '@/shared/api/client';

export const getItemsPaginated = async ({ page = 1 }: GetItemsPaginatedDTO) : Promise<Pagination<ItemDTO[]>> =>  {
    const url = `/api/items?page=${page}`;

    const res = await apiClient.get(url);

    return res.data;
};