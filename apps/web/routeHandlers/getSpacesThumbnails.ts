
import axios from "axios";

import { GetSpaceThumbnailResponse, GetSpaceThumbnailsParams } from "@/apps/web/services/items.service";

export const getSpacesThumbnailsApiRoute = async ({ spacesIds }: GetSpaceThumbnailsParams): Promise<GetSpaceThumbnailResponse[]> => {
    return (await axios.post(`/api/getSpacesThumbnails`, { spacesIds })).data;
};