import axios from 'axios';

import { Space } from '@/domainOLD/box';

export interface CreateSpaceApiHandlerParams {
    name: string;
    images: File[]
    wrapperSpaceId?: number;
}

function createFormData(params: CreateSpaceApiHandlerParams): FormData {
    const formData = new FormData();
    formData.append('name', params.name);
    if(params.wrapperSpaceId ) formData.append('wrapperSpaceId', params.wrapperSpaceId.toString());
    params.images.forEach((image, index) => {
        formData.append(`image${index}`, image);
    });
    return formData;
}


export const createSpaceApiHandler = async (params: CreateSpaceApiHandlerParams): Promise<Space> => {
    const formData = createFormData(params);
    return await axios.post(`/api/createSpace`, formData, {
        headers: {
            'Content-Type': 'multipart/form-data'
        }
    });
};