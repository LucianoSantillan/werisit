import axios from "axios";

import { Item } from "@/domainOLD/aggregates/Item";
import { DEPRECATEDItemFromAPI, DEPRECATEDmapItemFromAPIToItem } from "@/infrastructure/items/api/dtos/ItemFromAPI";

export const getItemByIdApiRoute = async ({ id }: { id: string }): Promise<Item> => {
    console.log("getItemByIdApiRoute called with id:", id);
    const response = await axios.get(`/api/getItemById/${id}`);
    const data = response.data as DEPRECATEDItemFromAPI;
    console.log("API response data:", data);
    const mapped = DEPRECATEDmapItemFromAPIToItem(data);
    console.log("mapped item:", mapped);
    return mapped;
};