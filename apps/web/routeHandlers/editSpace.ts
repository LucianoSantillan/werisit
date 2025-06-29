import axios, { AxiosResponse } from "axios";

import { EditSpaceParams } from "@/apps/web/services/boxes.service";

const API_URL = process.env.NEXT_PUBLIC_API_URL

function createFormData(params: EditSpaceParams): FormData {
    const formData = new FormData();
    formData.append('name', params.name);
    params.wrapperSpaceId && formData.append('wrapperSpaceId', params.wrapperSpaceId?.toString());
    params.newImages.forEach((image, index) => {
        const keyName = `image${index}`
        formData.append(keyName, image);
    });

    params.imagesToDeleteIds.forEach((id, index) => {
        formData.append(`delete-image-${index}`, id.toString());
    });

    return formData;
}

export const editSpaceApiRoute = async (params: EditSpaceParams): Promise<AxiosResponse> => {
    const formData = createFormData(params);

    return await axios.patch(`/api/editSpace?id=${params.id}`, formData, {
        headers: {
            'Content-Type': 'multipart/form-data'
        },
        withCredentials: true
    });
};