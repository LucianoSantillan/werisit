import axios, { AxiosResponse } from "axios";

// Only id and name are needed for EditItemParams now
type EditItemParams = {
    id: string;
    name: string;
};

const createEditItemFormData = (params: EditItemParams): FormData => {
    const formData = new FormData();
    formData.append("id", params.id);
    formData.append("name", params.name);
    return formData;
};

export const editItemApiRoute = async (params: EditItemParams): Promise<AxiosResponse> => {
    const formData = createEditItemFormData(params);
    return await axios.patch(`/api/editItem/${params.id}`, formData, {
        headers: {
            'Content-Type': 'multipart/form-data'
        },
        withCredentials: true
    });
};