
import axios from "axios";

import { GetThumbnailsParams, GetThumbnailsResponse } from "@/apps/web/services/items.service";

export const getItemThumbnails = async ({ itemsId }: GetThumbnailsParams): Promise<GetThumbnailsResponse[]> => {
    if (!itemsId || itemsId.length === 0) {
        return [];
    }
    return (await axios.post(`/api/getThumbnails`, { itemsId })).data;
};