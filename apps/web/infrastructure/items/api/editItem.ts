import axios, { AxiosResponse } from "axios";

// Only id and name are needed for EditItemParams now
type EditItemParams = {
    id: string;
    name: string;
};

export const editItemApiRoute = async (params: EditItemParams): Promise<AxiosResponse> => {
   console.log("Editing item with params:", params);
    return await axios.patch(`/api/editItem/${params.id}`, params, {
        headers: {
            'Content-Type': 'application/json'
        },
        // withCredentials: true
    });
};