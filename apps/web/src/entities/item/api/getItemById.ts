import { GetItemByIdDTO } from "@/shared/dtos/public/input/item";
import ItemDTO from "@/shared/dtos/public/output/item";

import apiClient from "@/shared/api/client";

export const getItemById = async ({ id }: GetItemByIdDTO): Promise<ItemDTO> => {
    const response = await apiClient.get(`/api/items/${id}`);
    return response.data;
};