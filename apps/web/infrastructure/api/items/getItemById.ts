import axios from "axios";
import ItemDTO from "@/shared/dtos/public/output/item";
import { GetItemByIdDTO } from "@/shared/dtos/public/input/item";

export const getItemById = async ({ id }: GetItemByIdDTO): Promise<ItemDTO> => {
    const response = await axios.get(`/api/items/${id}`);
    return response.data;
};