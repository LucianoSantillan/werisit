export interface CreateItemDTO {
    name: string;
}

export interface DeleteItemDTO {
    id: string;
}

export interface EditItemDTO {
    id: string;
    name: string;
};

export interface GetItemByIdDTO   
{
    id: string;
}

export interface GetItemsPaginatedDTO {
    page: number;
}

