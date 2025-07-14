import axios, { AxiosResponse } from "axios";

// Only id and name are needed for EditItemParams now
type EditItemParams = {
    id: string;
    name: string;
};

export const editItem = async (params: EditItemParams): Promise<AxiosResponse> => {
    return await axios.patch(`/api/items/${params.id}`, params, {
        headers: {
            'Content-Type': 'application/json'
        },
        // withCredentials: true
    });
};