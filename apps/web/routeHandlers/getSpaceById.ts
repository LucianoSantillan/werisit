import axios from "axios";

import { Space } from "@/domainOLD/box";

export const getSpaceByIdApiRoute = async ({ id }: { id: string }): Promise<Space> => {
    const response = await axios.get(`/api/getSpaceById?id=${id}`);
    return response.data;
};