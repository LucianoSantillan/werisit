import axios, { AxiosResponse } from "axios";

import { EditItemParams } from "./dtos/EditItemModel";

const API_URL = process.env.NEXT_PUBLIC_API_URL

const createEditItemFormData = (params: EditItemParams): FormData => {
    const formData = new FormData();

    for (const key in params) {
        if (key !== 'newImages' && key !== 'imagesToDeleteIds') {
            const value = (params as any)[key];
            if (value !== undefined && value !== null && value.toString().trim() !== "") {
                formData.append(key, value.toString());
            }
        }
    }

    params.newImages.forEach((image, index) => {
        formData.append(`image${index}`, image);
    });

    params.imagesToDeleteIds.forEach((id, index) => {
        formData.append(`delete-image-${index}`, id.toString());
    });

    return formData;
};

export const editItemApiRoute = async (params: EditItemParams): Promise<AxiosResponse> => {
    console.log("editItemApiRoute", params);
    const formData = createEditItemFormData(params);

    console.log("FormData:", formData.get('color'));
    console.log("FormData edit item:", formData.get('tags'));
    return await axios.patch(`/api/editItem/${params.id}`, formData, {
        headers: {
            'Content-Type': 'multipart/form-data'
        },
        withCredentials: true
    });
};