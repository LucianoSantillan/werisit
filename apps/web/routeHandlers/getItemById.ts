import axios from "axios";

export interface ItemDTO{
    name: string;
};
export const getItemByIdApiRoute = async ({ id }: { id: string }): Promise<ItemDTO> => {
    const response = await axios.get(`/api/getItemById/${id}`);
    return response.data as {name: string, isOutOfSpace: boolean};
};