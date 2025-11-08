export interface CreateItemDTO {
    name: string;
    quantity?: number;
}

export interface DeleteItemDTO {
    id: string;
}

export interface EditItemDTO {
    id: string;
    name: string;
    quantity?: number;
};

export interface GetItemByIdDTO   
{
    id: string;
}

export interface GetItemsPaginatedDTO {
    page: number;
}

