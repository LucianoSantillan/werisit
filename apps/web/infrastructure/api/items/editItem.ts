import { EditItemDTO } from "@/shared/dtos/public/input/items";
import ItemDTO from "@/shared/dtos/public/output/ItemDTO";
import axios from "axios";

export const editItem = async (params: EditItemDTO): Promise<ItemDTO> => {
    return await axios.patch(`/api/items/${params.id}`, params, {
        headers: {
            'Content-Type': 'application/json'
        },
    });
};