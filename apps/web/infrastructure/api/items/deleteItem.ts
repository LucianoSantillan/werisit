import axios, { AxiosResponse } from "axios";

export const deleteItem = async ({ id }: { id: number }): Promise<AxiosResponse> => {
    return await axios.delete(`/api/items/${id}`);
};