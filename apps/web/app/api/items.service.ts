import axios from "axios";

interface Item {
    id: number;
    name: string;
}
export interface DEPRECATEDPagination<Content> {
    page: number;
    totalPages: number;
    data: Content;
}

export interface GetItemsParams {
    boxId?: string;
    filterText?: string;
    page?: number;
}

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export const getItems = async ({ boxId, filterText, page = 1 }: GetItemsParams
    // , authToken: string
): Promise<DEPRECATEDPagination<Item[]>> => {
    let url = `${API_URL}/items?page=${page}`;

    if (boxId) {
        url += `&boxId=${boxId}`;
    }

    if (filterText) {
        url += `&filterText=${encodeURIComponent(filterText)}`;
    }

    const res = await axios.get(url,
        //  { headers: { myToken: authToken }, 
        //  withCredentials: true }
    );
    return res.data as DEPRECATEDPagination<Item[]>;
};

