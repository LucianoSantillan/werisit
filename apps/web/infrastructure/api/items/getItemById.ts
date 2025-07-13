import axios from "axios";
import ItemDTO from "@/infrastructure/dtos/output/ItemDTO";

export const getItemById = async ({ id }: { id: string }): Promise<ItemDTO> => {
    const response = await axios.get(`/api/items/${id}`);
    return response.data;
};