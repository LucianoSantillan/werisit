
import axios from "axios";

import { GetThumbnailsParams, GetThumbnailsResponse } from "@/app/api/items.service";

export const getItemThumbnails = async ({ itemsId }: GetThumbnailsParams): Promise<GetThumbnailsResponse[]> => {
    if (!itemsId || itemsId.length === 0) {
        return [];
    }
    return (await axios.post(`/api/getThumbnails`, { itemsId })).data;
};