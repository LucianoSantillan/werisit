import axios from "axios";

import { ImageFile } from "@/apps/web/services/items.service";

export interface GetImagesOfSpaceResponse {
    file: ImageFile;
    imageId: number;
}
export interface GetImagesOfSpaceParams {
    spaceId: number;
}

export const getSpaceImagesApiRoute = async ({ spaceId }: GetImagesOfSpaceParams): Promise<GetImagesOfSpaceResponse[]> => {
    return (await axios.get(`/api/getSpaceImages?spaceId=${spaceId}`)).data;
};