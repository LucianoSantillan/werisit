import axios, { AxiosResponse } from "axios";

import { Item } from "@/domainOLD/item";
import { EditItemParams } from "@/infrastructure/items/api/dtos/EditItemModel";

export interface DEPRECATEDPagination<Content> {
    page: number;
    totalPages: number;
    data: Content;
}

export interface GetItemsParams {
    boxId?: string;
    filterText?: string;
    page?: number;
}

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export const getItems = async ({ boxId, filterText, page = 1 }: GetItemsParams, authToken: string): Promise<DEPRECATEDPagination<Item[]>> => {
    let url = `${API_URL}/items?page=${page}`;

    if (boxId) {
        url += `&boxId=${boxId}`;
    }

    if (filterText) {
        url += `&filterText=${encodeURIComponent(filterText)}`;
    }

    const res = await axios.get(url, { headers: { myToken: authToken }, withCredentials: true });
    return res.data as DEPRECATEDPagination<Item[]>;
};

export const deleteItem = async ({ id }: { id: number }): Promise<AxiosResponse> => {
    return await axios.delete(`${API_URL}/items/${id}`, { withCredentials: true });
};

export interface CreateItemParams { name: string, images: File[], spaceId: number }

export const createItem = async ({ name, images, spaceId }: CreateItemParams): Promise<AxiosResponse> => {
    const formData = new FormData();
    formData.append('name', name);
    images.forEach((image, index) => {
        formData.append(`image${index}`, image);
    });
    formData.append('spaceId', spaceId.toString());

    return await axios.post(`${API_URL}/items`, formData, {
        headers: {
            'Content-Type': 'multipart/form-data'
        },
        withCredentials: true
    });
};

export const getItemById = async ({ id }: { id: string }): Promise<Item> => {
    const response = await axios.get(`${API_URL}/items/${id}`, { withCredentials: true });
    return response.data;
};

export const editItem = async ({ id, name, newImages, imagesToDeleteIds }: EditItemParams): Promise<AxiosResponse> => {
    const formData = new FormData();
    formData.append('name', name);
    newImages.forEach((image, index) => {
        const keyName = `image${index}`
        formData.append(keyName, image);
    });

    imagesToDeleteIds.forEach((id, index) => {
        formData.append(`delete-image-${index}`, id.toString());
    });

    return await axios.patch(`${API_URL}/items/${id}`, formData, {
        headers: {
            'Content-Type': 'multipart/form-data'
        },
        withCredentials: true
    });
};

export interface GetThumbnailsParams {
    itemsId: number[];
}

export interface GetSpaceThumbnailsParams {
    spacesIds: number[];
}

export interface ImageFile {
    type: string, data: number[]
}
export interface GetThumbnailsResponse {
    itemId: number;
    file: ImageFile;
}

export interface GetSpaceThumbnailResponse {
    spaceId: number;
    file: ImageFile;
}

export const getThumbnails = async ({ itemsId }: GetThumbnailsParams): Promise<GetThumbnailsResponse[]> => {
    return (await axios.post(`${API_URL}/items/images`, { itemsId }, { withCredentials: true })).data;
};

export interface GetImagesOfItemResponse {
    file: ImageFile;
    imageId: number;
}
export interface GetImagesOfItemParams {
    itemId: number;
}

export const getImagesOfItemParams = async ({ itemId }: GetImagesOfItemParams): Promise<GetImagesOfItemResponse[]> => {
    return (await axios.get(`${API_URL}/items/${itemId}/images`, { withCredentials: true })).data;
};

export interface SearchItemsParams {
    page: number;
    filterText: string;
}

// filter text param should be a string separated by commas
// example: "filter1,filter2,filter3"
export const searchItems = async ({ page = 1, filterText }: SearchItemsParams): Promise<DEPRECATEDPagination<Item[]>> => {
    return (await axios.post(`${API_URL}/items/search?page=${page}&filterText=${filterText}`, {}, { withCredentials: true })).data;
};
