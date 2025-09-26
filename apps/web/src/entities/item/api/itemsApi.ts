import axios from "axios";

import { Item, Pagination, GetItemsParams } from "../model/types";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export const getItems = async ({
    boxId,
    filterText,
    page = 1
}: GetItemsParams): Promise<Pagination<Item[]>> => {
    let url = `${API_URL}/items?page=${page}`;

    if (boxId) {
        url += `&boxId=${boxId}`;
    }

    if (filterText) {
        url += `&filterText=${encodeURIComponent(filterText)}`;
    }

    const res = await axios.get(url);
    return res.data as Pagination<Item[]>;
};