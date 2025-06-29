
import axios from "axios";

import { GetThumbnailsParams, GetThumbnailsResponse } from "@/apps/web/services/items.service";

export const getThumbnailsApiRoute = async ({ itemsId }: GetThumbnailsParams): Promise<GetThumbnailsResponse[]> => {
    return (await axios.post(`/api/getThumbnails`, { itemsId })).data;
};