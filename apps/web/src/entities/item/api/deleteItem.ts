import { DeleteItemDTO } from "@/shared/dtos/public/input/item";

import apiClient from "@/shared/api/client";

export const deleteItem = async ({ id }: DeleteItemDTO): Promise<void> => {
    return await apiClient.delete(`/api/items/${id}`);
};