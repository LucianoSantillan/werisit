import { DeleteItemDTO } from "@/shared/dtos/public/input/items";
import axios from "axios";

export const deleteItem = async ({ id }: DeleteItemDTO): Promise<void> => {
    return await axios.delete(`/api/items/${id}`);
};