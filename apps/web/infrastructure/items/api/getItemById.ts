import axios from "axios";

export interface ItemDTO{
    name: string;
}
export const getItemById = async ({ id }: { id: string }): Promise<ItemDTO> => {
    const response = await axios.get(`/api/items/${id}`);
    return response.data as {name: string, isOutOfSpace: boolean};
};