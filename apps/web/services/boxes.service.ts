import axios, { AxiosResponse } from "axios";

const API_URL = process.env.NEXT_PUBLIC_API_URL

export interface CreateSpaceParams {
    name: string;
    wrapperSpaceId: number | null;
}

export const createSpace = async (params: CreateSpaceParams): Promise<AxiosResponse> => {
    console.log("params ", params);
    return await axios.post(`${API_URL}/spaces`, params, {withCredentials: true});
};


export interface DeleteSpaceParams {
    id: number;
}

export const deleteSpace = async ({ id }: DeleteSpaceParams): Promise<AxiosResponse> => {
    return await axios.delete(`${API_URL}/spaces/${id}`, {withCredentials: true});
};

export interface EditSpaceParams {
    id: string;
    name: string;
    newImages: File[];
    imagesToDeleteIds: number[];
    wrapperSpaceId: number | null;
}
