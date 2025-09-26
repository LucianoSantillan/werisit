export interface Item {
    id: number;
    name: string;
    spaceId?: number; // Reference to the space this item belongs to (null if free item)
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