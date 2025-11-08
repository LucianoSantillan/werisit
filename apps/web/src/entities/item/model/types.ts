export interface Item {
    id: string;
    name: string;
    description?: string; // Optional description for the item
    spaceId?: string; // Reference to the space this item belongs to (null if free item)
    image?: { url: string }; // Optional image for the item
    quantity?: number; // Quantity of the item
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