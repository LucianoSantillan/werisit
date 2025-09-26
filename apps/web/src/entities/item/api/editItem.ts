import { EditItemDTO } from "@/shared/dtos/public/input/item";
import ItemDTO from "@/shared/dtos/public/output/item";

import apiClient from "@/shared/api/client";

export const editItem = async (params: EditItemDTO): Promise<ItemDTO> => {
    return await apiClient.patch(`/api/items/${params.id}`, params, {
        headers: {
            'Content-Type': 'application/json'
        },
    });
};