import axios, { AxiosResponse } from "axios";

export const deleteItemApiRoute = async ({ id }: { id: number }): Promise<AxiosResponse> => {
    return await axios.delete(`/api/deleteItem?itemId=${id}`);
};