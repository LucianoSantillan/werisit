export interface Item {
    id: number;
    name: string;
}

export interface Pagination<Content> {
    page: number;
    totalPages: number;
    data: Content;
}

export interface GetItemsParams {
    boxId?: string;
    filterText?: string;
    page?: number;
}