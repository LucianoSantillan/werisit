import axios from "axios";

import { ImageFile } from "@/apps/web/services/items.service";

export interface GetImagesOfItemResponse {
    file: ImageFile;
    imageId: number;
}
export interface GetImagesOfItemParams {
    itemId: number;
}

export const getItemImagesApiRoute = async ({ itemId }: GetImagesOfItemParams): Promise<GetImagesOfItemResponse[]> => {
    return (await axios.get(`/api/getItemImages?itemId=${itemId}`)).data;
};