import ItemDTO from "@/shared/types/dto/ItemDTO";
import axios from "axios";

export const getItemById = async ({ id }: { id: string }): Promise<ItemDTO> => {
    const response = await axios.get(`/api/items/${id}`);
    return response.data;
};